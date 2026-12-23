import { deleteUser } from "../../../services/apiRequests";
import { ConfirmDeleteDialog } from "../../shared";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
  403: "No tenés permiso para eliminar usuarios.",
  404: "Este usuario ya no existe. Recargá la página para actualizar la lista.",
};

/** Pide confirmación para borrar `user`; está cerrado si es null. `onDeleted` se llama solo si la API confirmó. */
export const DeleteUserDialog = ({ user, onClose, onDeleted }) => (
  <ConfirmDeleteDialog
    item={user}
    question={`¿Eliminar a «${user?.username}»?`}
    warning={`Se borra la cuenta de ${user?.firstname} ${user?.lastname}, con todas sus propiedades y fotos, las reservas de esas propiedades y sus propios viajes. Esta acción no se puede deshacer.`}
    errorMessages={errorMessages}
    onDelete={deleteUser}
    onClose={onClose}
    onDeleted={onDeleted}
  />
);
