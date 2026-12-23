import { useNavigate } from "react-router-dom";
import { PropertyForm } from "./PropertyForm";
import { useTitle } from "../../hooks/useTitle";
import { submitProperty } from "../../services/apiRequests";

const submitErrors = {
  400: "Hay algún dato inválido. Revisá los textos (no pueden quedar en blanco), el precio (hasta 1.000.000) y las fotos (de 1 a 10, en JPEG, PNG o WebP, de hasta 10 MB cada una).",
  401: "Tu sesión venció. Iniciá sesión de nuevo y volvé a publicar: lo que escribiste sigue en el formulario.",
  403: "Para publicar una propiedad necesitás una cuenta de propietario.",
  413: "Las fotos pesan demasiado. Probá con menos fotos o con archivos más livianos.",
};

const emptyProperty = {
  title: "",
  description: "",
  value: "",
  country: "",
  city: "",
  category: "",
  subCategory: "",
  bathroom: "",
  bed: "",
  bedroom: "",
  serviceTypes: [],
  active: true,
};

export const PropertyRegister = () => {
  useTitle("Publicar una propiedad");
  const navigate = useNavigate();

  const handleSubmit = async (formData) => {
    await submitProperty(formData);
    // La API no devuelve el id de la propiedad nueva: se muestra en la lista, con un aviso.
    navigate("/properties", { state: { published: { title: formData.title, active: formData.active === "true" } } });
  };

  return (
    <section aria-label="Publicar una propiedad" className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">Publicar una propiedad</h1>
      <p className="mb-6 text-gray-700">Completá todos los datos. Después los podés editar desde «Propiedades».</p>
      <PropertyForm
        initialData={emptyProperty}
        submitLabel="Publicar"
        submittingLabel="Publicando…"
        errorMessages={submitErrors}
        onSubmit={handleSubmit}
      />
    </section>
  );
};
