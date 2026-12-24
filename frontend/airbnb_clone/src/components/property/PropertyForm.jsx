import { useState } from "react";
import { Button } from "@material-tailwind/react";
import { categories, services, subcategories } from "./propertyOptions";
import { countryOptions } from "../countries/countryNames";
import { useAuth } from "../../context/authContext";
import { useInvalidFocus } from "../../hooks/useInvalidFocus";
import { getErrorMessage } from "../../services/apiErrors";
import { FieldError } from "../shared";
import { PhotoOrder } from "./PhotoOrder";

const MAX_PHOTOS = 10;
const PHOTO_LIMITS = "en JPEG, PNG o WebP, de hasta 10 MB cada una";

// El margen deja al campo debajo del encabezado fijo cuando recibe el foco.
const fieldClass = "w-full scroll-mt-60 rounded-lg border bg-white px-3 py-2 font-normal";

const errorId = (name) => `property-${name}-error`;

/** El error va fuera de la etiqueta: si no, sería parte del nombre del campo. */
const Field = ({ label, name, error, children }) => (
  <div>
    <label className="flex flex-col gap-2 font-semibold">
      {label}
      {children}
    </label>
    <FieldError id={errorId(name)}>{error}</FieldError>
  </div>
);

/**
 * Formulario de una propiedad: lo usan el alta y la edición. `onSubmit` recibe los datos como los espera
 * `apiRequests` y tiene que lanzar si falla: el motivo sale de `errorMessages` y lo escrito se conserva.
 * Sin `currentImageIds` es un alta y hay que elegir al menos una foto. Las fotos van en el orden elegido; el segundo
 * dato de `onSubmit` son los ids de todas las que se ven, también las quitadas, para poder nombrarlas por su número.
 */
export const PropertyForm = ({ initialData, currentImageIds, submitLabel, submittingLabel, errorMessages, onSubmit }) => {
  const { logoutUser } = useAuth();
  const [formData, setFormData] = useState(initialData);
  const isNew = currentImageIds === undefined;
  // Guardadas ({ id }) y nuevas ({ id, file }), en el orden en que se ven. Las quitadas siguen, con `removed`.
  const [photos, setPhotos] = useState(() => (currentImageIds ?? []).map((id) => ({ id })));
  const keptPhotos = photos.filter(({ removed }) => !removed);
  const photoCount = keptPhotos.length;
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const form = useInvalidFocus(fieldErrors);

  const setField = (name, value) => setFormData((previous) => ({ ...previous, [name]: value }));
  const inputProps = (name) => ({
    name,
    required: true,
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? errorId(name) : undefined,
    className: `${fieldClass} ${fieldErrors[name] ? "border-red-700" : "border-gray-400"}`,
    value: formData[name],
    onChange: (event) => setField(name, event.target.value),
  });

  const fieldProps = (name) => ({ name, error: fieldErrors[name] });

  // Como en cualquier selector de archivos, elegir otra vez reemplaza lo elegido antes.
  const chooseFiles = (files) => setPhotos((previous) => [
    ...previous.filter(({ file }) => !file),
    ...Array.from(files, (file, index) => ({ id: `nueva-${index}`, file })),
  ]);

  const toggleService = (service) => setField("serviceTypes", formData.serviceTypes.includes(service)
    ? formData.serviceTypes.filter((value) => value !== service)
    : [...formData.serviceTypes, service]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setErrorMessage(null);
    if (photoCount === 0 || photoCount > MAX_PHOTOS) {
      setFieldErrors({ images: photoCount === 0 ? "elegí al menos una foto" : `admite hasta ${MAX_PHOTOS} fotos y hay ${photoCount}` });
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      await onSubmit({
        ...formData,
        active: String(formData.active),
        images: keptPhotos.filter(({ file }) => file),
        ...(!isNew && {
          keptImageIds: keptPhotos.filter(({ file }) => !file).map(({ id }) => id),
          newImagePositions: keptPhotos.flatMap(({ file }, position) => (file ? [position] : [])),
        }),
      }, photos.map(({ id }) => id));
    } catch (error) {
      if (error.status === 401) logoutUser();
      const errors = error.errors ?? {};
      setFieldErrors(errors);
      // Si la API nombró un campo de la pantalla, el motivo está al lado y no hace falta enumerar las reglas.
      const isMarked = Object.keys(errors).some((name) => name === "images" || name === "services" || name in formData);
      setErrorMessage(isMarked
        ? "Hay algún dato inválido. Revisá los campos marcados."
        : getErrorMessage(error, errorMessages));
      setSaving(false);
    }
  };

  const photosHelp = () => {
    if (isNew) return `Elegí de 1 a 10 fotos ${PHOTO_LIMITS}. La primera es la portada.`;
    return `Al guardar quedan ${photoCount} de hasta ${MAX_PHOTOS} fotos. Las que agregues, ${PHOTO_LIMITS}, van al final hasta que las muevas. La primera es la portada.`;
  };

  return (
    <form ref={form} onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Field label="Título" {...fieldProps("title")}>
        <input {...inputProps("title")} maxLength={100} />
      </Field>

      <Field label="Descripción" {...fieldProps("description")}>
        <textarea {...inputProps("description")} maxLength={255} rows={4} />
      </Field>

      <div className="flex flex-col gap-2">
        <PhotoOrder photos={photos} active={initialData.active} onChange={setPhotos} />
        <Field label={isNew ? "Fotos" : "Agregar fotos"} {...fieldProps("images")}>
          <input
            name="images"
            required={!photos.some(({ file, removed }) => !file && !removed)}
            type="file"
            multiple
            accept=".jpg, .jpeg, .png, .webp"
            aria-invalid={Boolean(fieldErrors.images)}
            aria-describedby={fieldErrors.images ? `${errorId("images")} photos-help` : "photos-help"}
            className="w-full scroll-mt-60 font-normal"
            onChange={(event) => chooseFiles(event.target.files)}
          />
        </Field>
        <p id="photos-help" className="text-sm text-gray-700">
          {photosHelp()}
        </p>
      </div>

      <Field label="Precio por noche (USD)" {...fieldProps("value")}>
        <input {...inputProps("value")} type="number" min="0.01" max="1000000" step="any" />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="País" {...fieldProps("country")}>
          <select {...inputProps("country")}>
            <option value="" disabled>Elegí un país</option>
            {countryOptions(initialData.country).map(({ name, value }) => <option key={value} value={value}>{name}</option>)}
          </select>
        </Field>
        <Field label="Ciudad" {...fieldProps("city")}>
          <input {...inputProps("city")} maxLength={255} />
        </Field>
        <Field label="Categoría" {...fieldProps("category")}>
          <select {...inputProps("category")}>
            <option value="" disabled>Elegí una categoría</option>
            {categories.map(({ name, value }) => <option key={value} value={value}>{name}</option>)}
          </select>
        </Field>
        <Field label="Subcategoría" {...fieldProps("subCategory")}>
          <select {...inputProps("subCategory")}>
            <option value="" disabled>Elegí una subcategoría</option>
            {subcategories.map(({ name, value }) => <option key={value} value={value}>{name}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <Field label="Baños" {...fieldProps("bathroom")}>
          <input {...inputProps("bathroom")} type="number" min="1" />
        </Field>
        <Field label="Camas" {...fieldProps("bed")}>
          <input {...inputProps("bed")} type="number" min="1" />
        </Field>
        <Field label="Dormitorios" {...fieldProps("bedroom")}>
          <input {...inputProps("bedroom")} type="number" min="1" />
        </Field>
      </div>

      <fieldset aria-describedby={fieldErrors.services ? errorId("services") : undefined}>
        <legend className="mb-2 font-semibold">Servicios disponibles</legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {services.map(({ name, value }) => (
            <label key={value} className="flex items-center gap-3 py-2">
              <input
                type="checkbox"
                aria-invalid={Boolean(fieldErrors.services)}
                className="h-5 w-5 shrink-0 scroll-mt-60"
                checked={formData.serviceTypes.includes(value)}
                onChange={() => toggleService(value)}
              />
              {name}
            </label>
          ))}
        </div>
        <FieldError id={errorId("services")}>{fieldErrors.services}</FieldError>
      </fieldset>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0"
          checked={formData.active}
          onChange={(event) => setField("active", event.target.checked)}
        />
        Publicada: la ven todos. Si la desmarcás, solo la ves vos.
      </label>

      {errorMessage && <p role="alert" className="text-center text-red-700">{errorMessage}</p>}

      {/* aria-disabled en lugar de disabled: el foco no se pierde mientras se espera la respuesta. */}
      <Button type="submit" aria-disabled={saving}>{saving ? submittingLabel : submitLabel}</Button>
    </form>
  );
};
