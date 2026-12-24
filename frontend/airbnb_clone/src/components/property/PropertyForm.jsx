import { useState } from "react";
import { Button } from "@material-tailwind/react";
import { countries } from "countries-list";
import { categories, services, subcategories } from "./propertyOptions";
import { FieldError } from "../shared/FieldError";
import { useAuth } from "../../context/authContext";
import { useInvalidFocus } from "../../hooks/useInvalidFocus";
import { getErrorMessage } from "../../services/apiErrors";
import { getImageUrl } from "../../services/config";

const MAX_PHOTOS = 10;
const PHOTO_LIMITS = "en JPEG, PNG o WebP, de hasta 10 MB cada una";

const countryNames = Object.values(countries).map(({ name }) => name).sort();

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

/** Fotos guardadas. Quitar una no la borra hasta guardar: el botón queda para arrepentirse y no pierde el foco. */
const CurrentPhotos = ({ ids, removedIds, onToggle }) => (
  <ul aria-label="Fotos actuales" className="flex flex-wrap gap-3">
    {ids.map((id, index) => {
      const removed = removedIds.includes(id);
      return (
        <li key={id} className="flex w-24 flex-col gap-1">
          <img
            src={getImageUrl(id)}
            alt={`Foto actual ${index + 1}${removed ? ", se quita al guardar" : ""}`}
            className={`h-24 w-24 rounded-lg object-cover ${removed ? "opacity-30 grayscale" : ""}`}
          />
          <button
            type="button"
            aria-label={`${removed ? "Conservar" : "Quitar"} foto ${index + 1}`}
            className="min-h-[2rem] text-sm underline"
            onClick={() => onToggle(id)}
          >
            {removed ? "Conservar" : "Quitar"}
          </button>
        </li>
      );
    })}
  </ul>
);

/**
 * Formulario de una propiedad: lo usan el alta y la edición. `onSubmit` recibe los datos como los espera
 * `apiRequests` y tiene que lanzar si falla: el motivo sale de `errorMessages` y lo escrito se conserva.
 * Sin `currentImageIds` es un alta y hay que elegir al menos una foto.
 */
export const PropertyForm = ({ initialData, currentImageIds, submitLabel, submittingLabel, errorMessages, onSubmit }) => {
  const { logoutUser } = useAuth();
  const [formData, setFormData] = useState(initialData);
  const isNew = currentImageIds === undefined;
  const [photos, setPhotos] = useState([]);
  const [removedIds, setRemovedIds] = useState([]);
  const keptImageIds = currentImageIds?.filter((id) => !removedIds.includes(id)) ?? [];
  const photoCount = keptImageIds.length + photos.length;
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

  const togglePhoto = (id) => setRemovedIds((previous) => previous.includes(id)
    ? previous.filter((other) => other !== id)
    : [...previous, id]);

  const toggleService = (service) => setField("serviceTypes", formData.serviceTypes.includes(service)
    ? formData.serviceTypes.filter((value) => value !== service)
    : [...formData.serviceTypes, service]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setErrorMessage(null);
    if (photoCount > MAX_PHOTOS) {
      setFieldErrors({ images: `admite hasta ${MAX_PHOTOS} fotos y hay ${photoCount}` });
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      await onSubmit({
        ...formData,
        active: String(formData.active),
        images: photos.map((file) => ({ file })),
        ...(!isNew && { keptImageIds }),
      });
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

  // El país guardado puede no estar en la lista: hay que mostrarlo para no cambiarlo sin querer.
  const countryOptions = !initialData.country || countryNames.includes(initialData.country)
    ? countryNames
    : [initialData.country, ...countryNames];

  const photosHelp = () => {
    if (isNew) return `Elegí de 1 a 10 fotos ${PHOTO_LIMITS}. La primera es la portada.`;
    return `Al guardar quedan ${photoCount} de hasta ${MAX_PHOTOS} fotos: las actuales que no quites y, al final, las que agregues, ${PHOTO_LIMITS}. La primera es la portada.`;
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
        {currentImageIds?.length > 0 && (
          <CurrentPhotos ids={currentImageIds} removedIds={removedIds} onToggle={togglePhoto} />
        )}
        <Field label={isNew ? "Fotos" : "Agregar fotos"} {...fieldProps("images")}>
          <input
            name="images"
            required={keptImageIds.length === 0}
            type="file"
            multiple
            accept=".jpg, .jpeg, .png, .webp"
            aria-invalid={Boolean(fieldErrors.images)}
            aria-describedby={fieldErrors.images ? `${errorId("images")} photos-help` : "photos-help"}
            className="w-full scroll-mt-60 font-normal"
            onChange={(event) => setPhotos(Array.from(event.target.files))}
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
            {countryOptions.map((name) => <option key={name} value={name}>{name}</option>)}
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
                className="h-5 w-5 shrink-0"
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
