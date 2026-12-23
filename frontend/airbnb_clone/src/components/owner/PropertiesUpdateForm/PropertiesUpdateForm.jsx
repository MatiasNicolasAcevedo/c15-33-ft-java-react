import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@material-tailwind/react";
import { countries } from "countries-list";
import { EmptyState, LoadError, LoadingState } from "../../shared";
import { categories, services, subcategories } from "../../property/propertyOptions";
import { useAuth } from "../../../context/authContext";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { useTitle } from "../../../hooks/useTitle";
import { ApiError, getErrorMessage } from "../../../services/apiErrors";
import { getPropertiesByUserId, updateProperty } from "../../../services/apiRequests";
import { API_URL } from "../../../services/config";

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

const countryNames = Object.values(countries).map(({ name }) => name).sort();

const fieldClass = "w-full rounded-lg border border-gray-400 bg-white px-3 py-2 font-normal";

const Field = ({ label, children }) => (
  <label className="flex flex-col gap-2 font-semibold">
    {label}
    {children}
  </label>
);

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

const EditForm = ({ property, onSaving, onSaved }) => {
  const { logoutUser } = useAuth();
  const [formData, setFormData] = useState(() => toFormData(property));
  const [photos, setPhotos] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const setField = (name, value) => setFormData((previous) => ({ ...previous, [name]: value }));
  const inputProps = (name) => ({
    name,
    required: true,
    className: fieldClass,
    value: formData[name],
    onChange: (event) => setField(name, event.target.value),
  });

  const toggleService = (service) => setField("serviceTypes", formData.serviceTypes.includes(service)
    ? formData.serviceTypes.filter((value) => value !== service)
    : [...formData.serviceTypes, service]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrorMessage(null);
    onSaving();
    try {
      await updateProperty(property.id, {
        ...formData,
        active: String(formData.active),
        images: photos.map((file) => ({ file })),
      });
      onSaved();
    } catch (error) {
      if (error.status === 401) logoutUser();
      setErrorMessage(getErrorMessage(error, saveErrors));
      setSaving(false);
    }
  };

  // El país guardado puede no estar en la lista: hay que mostrarlo para no cambiarlo sin querer.
  const countryOptions = !property.location?.country || countryNames.includes(property.location.country)
    ? countryNames
    : [property.location.country, ...countryNames];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Field label="Título">
        <input {...inputProps("title")} maxLength={100} />
      </Field>

      <Field label="Descripción">
        <textarea {...inputProps("description")} maxLength={255} rows={4} />
      </Field>

      <div className="flex flex-col gap-2">
        {property.imageIds.length > 0 && (
          <ul aria-label="Fotos actuales" className="flex flex-wrap gap-2">
            {property.imageIds.map((id, index) => (
              <li key={id}>
                <img src={`${API_URL}/img/${id}`} alt={`Foto actual ${index + 1}`} className="h-24 w-24 rounded-lg object-cover" />
              </li>
            ))}
          </ul>
        )}
        <Field label="Cambiar fotos">
          <input
            name="images"
            type="file"
            multiple
            accept=".jpg, .jpeg, .png, .webp"
            aria-describedby="photos-help"
            className="w-full font-normal"
            onChange={(event) => setPhotos(Array.from(event.target.files))}
          />
        </Field>
        <p id="photos-help" className="text-sm text-gray-700">
          {photos.length > 0
            ? "Al guardar, las fotos elegidas reemplazan a todas las actuales."
            : "Si no elegís ninguna, quedan las actuales. Hasta 10 fotos en JPEG, PNG o WebP, de hasta 10 MB cada una."}
        </p>
      </div>

      <Field label="Precio por noche (USD)">
        <input {...inputProps("value")} type="number" min="0.01" max="1000000" step="any" />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="País">
          <select {...inputProps("country")}>
            <option value="" disabled>Elegí un país</option>
            {countryOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </Field>
        <Field label="Ciudad">
          <input {...inputProps("city")} maxLength={255} />
        </Field>
        <Field label="Categoría">
          <select {...inputProps("category")}>
            <option value="" disabled>Elegí una categoría</option>
            {categories.map(({ name, value }) => <option key={value} value={value}>{name}</option>)}
          </select>
        </Field>
        <Field label="Subcategoría">
          <select {...inputProps("subCategory")}>
            <option value="" disabled>Elegí una subcategoría</option>
            {subcategories.map(({ name, value }) => <option key={value} value={value}>{name}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <Field label="Baños">
          <input {...inputProps("bathroom")} type="number" min="1" />
        </Field>
        <Field label="Camas">
          <input {...inputProps("bed")} type="number" min="1" />
        </Field>
        <Field label="Dormitorios">
          <input {...inputProps("bedroom")} type="number" min="1" />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 font-semibold">Servicios disponibles</legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {services.map(({ text, value }) => (
            <label key={value} className="flex items-center gap-3 py-2">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={formData.serviceTypes.includes(value)}
                onChange={() => toggleService(value)}
              />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={formData.active}
          onChange={(event) => setField("active", event.target.checked)}
        />
        Publicada: la ven todos. Si la desmarcás, solo la ves vos.
      </label>

      {errorMessage && <p role="alert" className="text-center text-red-700">{errorMessage}</p>}

      {/* aria-disabled en lugar de disabled: el foco no se pierde mientras se espera la respuesta. */}
      <Button type="submit" aria-disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</Button>
    </form>
  );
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
  const notice = useRef(null);

  // Al guardar se vuelve a pedir la propiedad y el botón desaparece: el foco pasa al aviso.
  useEffect(() => {
    if (saved) notice.current?.focus();
  }, [saved]);

  const handleSaved = () => {
    setSaved(true);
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
      {property && <EditForm property={property} onSaving={() => setSaved(false)} onSaved={handleSaved} />}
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
