import { useEffect, useState } from "react";
import { Button, Input } from "@material-tailwind/react";
import { countries } from "countries-list";
import { useAuth } from "../../../context/authContext";
import { useTitle } from "../../../hooks/useTitle";
import { getErrorMessage } from "../../../services/apiErrors";
import { updateProfile } from "../../../services/apiRequests";
import { CountriesSelect } from "../../countries/CountryList";

const saveErrors = {
  400: "Hay algún dato inválido. Revisalo y volvé a guardar.",
  401: "Tu sesión venció. Iniciá sesión de nuevo y volvé a guardar: tus cambios siguen en el formulario.",
  403: "No tenés permiso para editar este perfil.",
  404: "Esta cuenta ya no existe.",
};

/** Los campos, en el orden en que se ven. */
const fieldNames = ["firstname", "lastname", "country", "contact", "description"];
const requiredFields = ["firstname", "lastname", "country"];

const fieldId = (name) => `personal-info-${name}`;
const errorId = (name) => `${fieldId(name)}-error`;

/** Los usuarios de los scripts tienen el código del país ("AR") y no su nombre, que es lo que usa la lista. */
const toFormData = ({ firstname, lastname, country, contact, description }) => ({
  firstname: firstname ?? "",
  lastname: lastname ?? "",
  country: countries[country]?.name ?? country ?? "",
  contact: contact ?? "",
  description: description ?? "",
});

const withoutOuterSpaces = (formData) =>
  Object.fromEntries(Object.entries(formData).map(([name, value]) => [name, value.trim()]));

const findMissing = (formData) =>
  Object.fromEntries(requiredFields.filter((name) => !formData[name]).map((name) => [name, "es obligatorio"]));

const FieldError = ({ name, children }) => children
  ? <p id={errorId(name)} className="mt-1 text-sm text-red-700 first-letter:uppercase">{children}</p>
  : null;

/** Con el aspecto de SelectField: el Textarea de Material Tailwind no asocia su etiqueta al campo. */
const DescriptionField = (props) => (
  <div className="relative">
    <textarea
      rows={5}
      maxLength={1000}
      className={`block w-full rounded-md border bg-white px-3 py-3 font-sans text-sm text-blue-gray-700 outline-none focus:border-2 ${props["aria-invalid"] ? "border-red-500" : "border-blue-gray-200 focus:border-indigo-500"}`}
      {...props}
    />
    <label
      htmlFor={props.id}
      className={`absolute -top-2 left-2 bg-white px-1 text-[11px] leading-4 ${props["aria-invalid"] ? "text-red-500" : "text-blue-gray-500"}`}
    >
      Sobre vos (opcional)
    </label>
  </div>
);

const ProfileForm = ({ profile }) => {
  const { logoutUser, updateSessionUser } = useAuth();
  const [formData, setFormData] = useState(() => toFormData(profile));
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Con errores nuevos, el foco pasa al primer campo que hay que corregir.
  useEffect(() => {
    const firstInvalid = fieldNames.find((name) => fieldErrors[name]);
    if (firstInvalid) document.getElementById(fieldId(firstInvalid))?.focus();
  }, [fieldErrors]);

  const setField = (name, value) => {
    setFormData((previous) => ({ ...previous, [name]: value }));
    setSaved(false);
  };
  const fieldProps = (name) => ({
    id: fieldId(name),
    name,
    value: formData[name],
    error: Boolean(fieldErrors[name]),
    "aria-required": requiredFields.includes(name),
  });
  const textProps = (name, label) => ({
    ...fieldProps(name),
    label,
    labelProps: { htmlFor: fieldId(name) },
    color: "indigo",
    "aria-invalid": Boolean(fieldErrors[name]),
    "aria-describedby": fieldErrors[name] ? errorId(name) : undefined,
    onChange: (event) => setField(name, event.target.value),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const data = withoutOuterSpaces(formData);
    const missing = findMissing(data);
    setFormData(data);
    setSaved(false);
    setErrorMessage(null);
    setFieldErrors(missing);
    if (Object.keys(missing).length > 0) return;

    setSaving(true);
    try {
      updateSessionUser(await updateProfile(profile.id, {
        ...data,
        contact: data.contact || null,
        description: data.description || null,
      }));
      setSaved(true);
    } catch (error) {
      if (error.status === 401) logoutUser();
      setFieldErrors(error.errors ?? {});
      setErrorMessage(getErrorMessage(error, saveErrors));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div>
        <Input {...textProps("firstname", "Nombre")} size="lg" maxLength={255} autoComplete="given-name" />
        <FieldError name="firstname">{fieldErrors.firstname}</FieldError>
      </div>
      <div>
        <Input {...textProps("lastname", "Apellido")} size="lg" maxLength={255} autoComplete="family-name" />
        <FieldError name="lastname">{fieldErrors.lastname}</FieldError>
      </div>
      <div>
        <CountriesSelect
          {...fieldProps("country")}
          describedBy={fieldErrors.country ? errorId("country") : undefined}
          onChange={(value) => setField("country", value)}
        />
        <FieldError name="country">{fieldErrors.country}</FieldError>
      </div>
      <div>
        <Input {...textProps("contact", "Teléfono (opcional)")} size="lg" type="tel" maxLength={30} autoComplete="tel" />
        <FieldError name="contact">{fieldErrors.contact}</FieldError>
      </div>
      <div>
        <DescriptionField
          id={fieldId("description")}
          name="description"
          value={formData.description}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? errorId("description") : undefined}
          onChange={(event) => setField("description", event.target.value)}
        />
        <FieldError name="description">{fieldErrors.description}</FieldError>
      </div>

      {errorMessage && <p role="alert" className="text-center text-red-700">{errorMessage}</p>}
      <p role="status" className="text-center text-green-800">{saved && "Guardamos los cambios."}</p>

      {/* aria-disabled en lugar de disabled: el foco no se pierde mientras se espera la respuesta. */}
      <Button type="submit" aria-disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</Button>
    </form>
  );
};

export const PersonalInfoForm = () => {
  useTitle("Información personal");
  const { user, isRestoring } = useAuth();
  // Si la sesión vence al guardar, el formulario sigue abierto para no perder lo escrito.
  const [profile, setProfile] = useState(null);
  if (user && user !== profile) setProfile(user);

  if (!profile) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        {isRestoring ? "Cargando tu información…" : "Iniciá sesión para ver tu información."}
      </p>
    );
  }

  return (
    <section aria-label="Información personal" className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-bold">Información personal</h1>
      <p className="mb-6 mt-2 text-gray-700">Tu mail, {profile.username}, no se puede cambiar.</p>
      <ProfileForm key={profile.id} profile={profile} />
    </section>
  );
};
