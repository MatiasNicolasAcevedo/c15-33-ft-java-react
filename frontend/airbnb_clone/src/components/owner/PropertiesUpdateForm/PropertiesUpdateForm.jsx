import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { EmptyState, LoadError, LoadingState } from "../../shared";
import { PropertyForm } from "../../property/PropertyForm";
import { useAuth } from "../../../context/authContext";
import { focusNotice } from "../../../hooks/focusNotice";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { useTitle } from "../../../hooks/useTitle";
import { ApiError, getErrorMessage } from "../../../services/apiErrors";
import { getPropertiesByUserId, updateProperty } from "../../../services/apiRequests";

const loadErrors = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
};

const saveErrors = {
  400: "Hay algún dato inválido. Revisá los textos, el precio (hasta 1.000.000) y las fotos (hasta 10, en JPEG, PNG o WebP, de hasta 10 MB cada una).",
  401: "Tu sesión venció. Iniciá sesión de nuevo y volvé a guardar: tus cambios siguen en el formulario.",
  403: "No tenés permiso para editar esta propiedad.",
  404: "Esta propiedad ya no existe.",
  413: "Las fotos pesan demasiado. Probá con menos fotos o con archivos más livianos.",
};

/** Datos de la API con la forma que edita el formulario. */
const toFormData = (property) => ({
  title: property.title ?? "",
  description: property.description ?? "",
  value: String(property.value),
  country: property.location?.country ?? "",
  city: property.location?.city ?? "",
  category: property.category?.toLowerCase() ?? "",
  subCategory: property.subCategory?.toLowerCase() ?? "",
  bathroom: String(property.bathroom),
  bed: String(property.bed),
  bedroom: String(property.bedroom),
  serviceTypes: property.services.map((service) => service.toLowerCase()),
  active: property.active,
});

/** La API no dice cuál de las fotos que se querían conservar ya no está: se compara con las que quedan. */
const lostPhotosMessage = (shownIds, keptIds, currentIds) => {
  const lost = keptIds.filter((id) => !currentIds.includes(id)).map((id) => shownIds.indexOf(id) + 1);
  if (lost.length === 0) return null;
  if (lost.length === 1) return `la foto ${lost[0]} ya no está guardada: quitala y volvé a guardar`;
  return `las fotos ${lost.slice(0, -1).join(", ")} y ${lost.at(-1)} ya no están guardadas: quitalas y volvé a guardar`;
};

const PropertyEditor = ({ ownerId, propertyId }) => {
  // Se busca entre las propias: el detalle público no dice de quién es la propiedad.
  const load = useCallback(async () => {
    const property = (await getPropertiesByUserId(ownerId)).find(({ id }) => id === propertyId);
    if (!property) throw new ApiError(404);
    return property;
  }, [ownerId, propertyId]);
  const { loading, error, data: property, reload } = useLoad(load);
  const [region, retry] = useRetryFocus(reload);
  const [saved, setSaved] = useState(false);
  const [saveCount, setSaveCount] = useState(0);
  const notice = useRef(null);

  // Al guardar se vuelve a pedir la propiedad y el botón desaparece: el foco pasa al aviso.
  useEffect(() => {
    if (saved) focusNotice(notice.current);
  }, [saved]);

  const handleSubmit = async (formData, shownIds) => {
    setSaved(false);
    try {
      await updateProperty(propertyId, formData);
    } catch (error) {
      if (!error.errors?.images) throw error;
      const current = await load().catch(() => null);
      const images = current && lostPhotosMessage(shownIds, formData.keptImageIds, current.imageIds);
      throw images ? new ApiError(error.status, { ...error.errors, images }) : error;
    }
    setSaved(true);
    setSaveCount((count) => count + 1);
    reload();
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Editar propiedad" className="mx-auto max-w-2xl px-4 py-8 outline-none">
      <h1 className="mb-6 text-2xl font-bold">Editar propiedad</h1>
      <p ref={notice} role="status" tabIndex={-1} className="scroll-mt-32 text-green-800 outline-none">
        {saved && "Guardamos los cambios."}
      </p>
      <p className="mb-6 mt-2 flex gap-6 underline">
        <Link to="/properties">Volver a Propiedades</Link>
        {property && <Link to={`/property-detail/${propertyId}`}>Ver cómo quedó</Link>}
      </p>

      {loading && <LoadingState />}
      {error?.status === 404 && (
        <EmptyState
          title={"No encontramos esta propiedad entre las tuyas"}
          subtitle={"Puede que la hayas eliminado o que el enlace esté incompleto."}
          showReset={false}
        />
      )}
      {error && error.status !== 404 && (
        <LoadError
          title={"No pudimos cargar la propiedad"}
          message={getErrorMessage(error, loadErrors)}
          onRetry={retry}
        />
      )}
      {property && (
        // La clave lo arma de nuevo al guardar: si los datos llegan muy rápido, «Cargando…» no llega a dibujarse y seguiría el anterior.
        <PropertyForm
          key={saveCount}
          initialData={toFormData(property)}
          currentImageIds={property.imageIds}
          submitLabel="Guardar cambios"
          submittingLabel="Guardando…"
          errorMessages={saveErrors}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  );
};

export const PropertiesUpdateForm = () => {
  useTitle("Editar propiedad");
  const { id } = useParams();
  const { user, isRestoring } = useAuth();
  // Si la sesión vence al guardar, el formulario sigue abierto para no perder lo escrito.
  const [ownerId, setOwnerId] = useState(null);
  if (user && user.id !== ownerId) setOwnerId(user.id);

  if (isRestoring) return <LoadingState />;

  if (!ownerId) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        Iniciá sesión para editar tu propiedad.
      </p>
    );
  }

  return <PropertyEditor key={`${ownerId}/${id}`} ownerId={ownerId} propertyId={id} />;
};
