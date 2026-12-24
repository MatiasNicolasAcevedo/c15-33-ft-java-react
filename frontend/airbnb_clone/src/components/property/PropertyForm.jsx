import { useState } from "react";
import { Button } from "@material-tailwind/react";
import { countries } from "countries-list";
import { categories, services, subcategories } from "./propertyOptions";
import { useAuth } from "../../context/authContext";
import { getErrorMessage } from "../../services/apiErrors";
import { PropertyPhoto } from "../shared";

const PHOTO_LIMITS = "en JPEG, PNG o WebP, de hasta 10 MB cada una";

const countryNames = Object.values(countries).map(({ name }) => name).sort();

const fieldClass = "w-full rounded-lg border border-gray-400 bg-white px-3 py-2 font-normal";

const Field = ({ label, children }) => (
  <label className="flex flex-col gap-2 font-semibold">
    {label}
    {children}
  </label>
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
    try {
      await onSubmit({
        ...formData,
        active: String(formData.active),
        images: photos.map((file) => ({ file })),
      });
    } catch (error) {
      if (error.status === 401) logoutUser();
      setErrorMessage(getErrorMessage(error, errorMessages));
      setSaving(false);
    }
  };

  // El país guardado puede no estar en la lista: hay que mostrarlo para no cambiarlo sin querer.
  const countryOptions = !initialData.country || countryNames.includes(initialData.country)
    ? countryNames
    : [initialData.country, ...countryNames];

  const photosHelp = () => {
    if (isNew) return `Elegí de 1 a 10 fotos ${PHOTO_LIMITS}. La primera es la portada.`;
    return photos.length > 0
      ? "Al guardar, las fotos elegidas reemplazan a todas las actuales."
      : `Si no elegís ninguna, quedan las actuales. Hasta 10 fotos ${PHOTO_LIMITS}.`;
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Field label="Título">
        <input {...inputProps("title")} maxLength={100} />
      </Field>

      <Field label="Descripción">
        <textarea {...inputProps("description")} maxLength={255} rows={4} />
      </Field>

      <div className="flex flex-col gap-2">
        {currentImageIds?.length > 0 && (
          <ul aria-label="Fotos actuales" className="flex flex-wrap gap-2">
            {currentImageIds.map((id, index) => (
              <li key={id}>
                <PropertyPhoto id={id} active={initialData.active} alt={`Foto actual ${index + 1}`} className="h-24 w-24 rounded-lg object-cover" />
              </li>
            ))}
          </ul>
        )}
        <Field label={isNew ? "Fotos" : "Cambiar fotos"}>
          <input
            name="images"
            required={isNew}
            type="file"
            multiple
            accept=".jpg, .jpeg, .png, .webp"
            aria-describedby="photos-help"
            className="w-full font-normal"
            onChange={(event) => setPhotos(Array.from(event.target.files))}
          />
        </Field>
        <p id="photos-help" className="text-sm text-gray-700">
          {photosHelp()}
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
