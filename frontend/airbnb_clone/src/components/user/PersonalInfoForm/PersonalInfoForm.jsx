import { useEffect, useRef, useState } from "react";
import { Button, Dialog, DialogBody, DialogFooter, DialogHeader, Input, Typography } from "@material-tailwind/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPenToSquare } from "@fortawesome/free-solid-svg-icons";
import { ButtonLink } from "../../shared";
import { useAuth } from "../../../context/authContext";
import { updateUser } from "../../../services/apiRequests";

export const PersonalInfoForm = () => {
  const { user, isRestoring } = useAuth();

  if (!user) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        {isRestoring ? 'Cargando tu información…' : 'Iniciá sesión para ver tu información.'}
      </p>
    )
  }

  return <UserInfoForm key={user.id} user={user} />
}

/** Campo de solo lectura hasta tocar el lápiz. El foco pasa al campo, porque el botón usado puede desaparecer. */
const EditableField = ({ name, label, value, onChange, maxLength = "100" }) => {
  const [isEditing, setIsEditing] = useState(false);
  const input = useRef(null);
  const id = `personal-info-${name}`;

  const toggleEditing = (editing) => {
    setIsEditing(editing);
    input.current?.focus();
  };

  return (
    <div className="mb-4">
      <Typography as="label" htmlFor={id} variant="h5" className="mb-2">{label}</Typography>

      <Input
        id={id}
        name={name}
        inputRef={input}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        readOnly={!isEditing}
        icon={
          <button type="button" className="-m-1 p-1" aria-label={`Editar ${label}`} onClick={() => toggleEditing(true)}>
            <FontAwesomeIcon icon={faPenToSquare} />
          </button>
        }
      />

      {isEditing && (
        <Button className="mt-2" aria-label={`Guardar ${label}`} onClick={() => toggleEditing(false)}>
          Guardar
        </Button>
      )}
    </div>
  );
}

const UserInfoForm = ({ user }) => {
  const { id, firstname, lastname, country, contact, description } = user;
  const [openDialog, setOpenDialog] = useState(false);
  const handleOpenDialog = () => setOpenDialog(!openDialog);
  const [isFormSubmitted, setIsFormSubmitted] = useState(false);

  const [ formData, setFormData ] = useState({
    lastname: lastname || "",
    firstname: firstname || "",
    country: country || "",
    contact: contact || "",
    description: description || "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateUser(formData, id);
      console.log('Formulario enviado:', formData);
      handleOpenDialog();

      
      setIsFormSubmitted(true);
    } catch (error) {
      console.error('Error al actualizar el usuario:', error);
    }
  };
  
  useEffect(() => {
    setFormData({
      lastname: lastname || "",
      firstname: firstname || "",
      country: country || "",
      contact: contact || "",
      description: description || "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- comportamiento existente, ver Backlog
  }, [isFormSubmitted])
  

  // Manejador para cambiar el valor de un campo en el estado
  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <>
      <div className="container mx-auto mt-8 px-4">
          <form onSubmit={handleSubmit} className="max-w-md mx-auto bg-white rounded-lg shadow-none font-mono">
            <h2 className="text-2xl font-semibold mb-4">Información personal</h2>
            
            <EditableField name="firstname" label="Primer nombre" value={formData.firstname} onChange={handleChange} />
            <EditableField name="lastname" label="Segundo nombre" value={formData.lastname} onChange={handleChange} />
            <EditableField name="contact" label="Número de teléfono" value={formData.contact} onChange={handleChange} />
            <EditableField name="country" label="País" value={formData.country} onChange={handleChange} />
            <EditableField name="description" label="Descripción" maxLength="200" value={formData.description} onChange={handleChange} />

            <div className="flex justify-center mt-4">
                <Button type="submit">Guardar cambios</Button>

                <Dialog open={openDialog} handler={handleOpenDialog} aria-label="¡Campo actualizado!">
                  <DialogHeader>¡Campo actualizado!</DialogHeader>

                  <DialogBody>                              
                    <Typography variant="h6">Los datos fueron actualizados con éxito.</Typography>                            
                  </DialogBody>

                  <DialogFooter>
                    {/* <Button
                      variant="text"
                      color="red"
                      onClick={handleOpenDialog}
                      className="mr-1"
                    >
                      <span>Cerrar</span>
                    </Button> */}
                    <ButtonLink to="/" variant="green">Volver al inicio</ButtonLink>
                  </DialogFooter>
                </Dialog>
            </div>
          </form>
      </div>
    </>
  )
}
