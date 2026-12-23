import { Input, Typography } from "@material-tailwind/react";
import { useAuth } from "../../../context/authContext";
import { useTitle } from "../../../hooks/useTitle";

export const PersonalInfoForm = () => {
  useTitle("Información personal");
  const { user, isRestoring } = useAuth();

  if (!user) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        {isRestoring ? 'Cargando tu información…' : 'Iniciá sesión para ver tu información.'}
      </p>
    )
  }

  return <UserInfo user={user} />
}

const ReadOnlyField = ({ name, label, value }) => {
  const id = `personal-info-${name}`;

  return (
    <div className="mb-4">
      <Typography as="label" htmlFor={id} variant="h5" className="mb-2">{label}</Typography>
      <Input id={id} name={name} value={value || ""} readOnly />
    </div>
  );
}

/** Solo lectura hasta que la API permita editar el perfil (PUT /user/{id}, ver Backlog). */
const UserInfo = ({ user }) => {
  const { firstname, lastname, country, contact, description } = user;

  return (
    <div className="container mx-auto mt-8 px-4">
      <div className="max-w-md mx-auto font-mono">
        <h2 className="text-2xl font-semibold mb-2">Información personal</h2>
        <p className="mb-4">Por ahora no se puede editar desde acá.</p>

        <ReadOnlyField name="firstname" label="Primer nombre" value={firstname} />
        <ReadOnlyField name="lastname" label="Segundo nombre" value={lastname} />
        <ReadOnlyField name="contact" label="Número de teléfono" value={contact} />
        <ReadOnlyField name="country" label="País" value={country} />
        <ReadOnlyField name="description" label="Descripción" value={description} />
      </div>
    </div>
  )
}
