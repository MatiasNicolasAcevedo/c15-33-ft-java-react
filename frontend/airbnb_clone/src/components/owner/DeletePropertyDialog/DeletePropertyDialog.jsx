import { deleteProperty } from "../../../services/apiRequests";
import { ConfirmDeleteDialog } from "../../shared";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
  403: "No tenés permiso para eliminar esta propiedad.",
  404: "Esta propiedad ya no existe. Recargá la página para actualizar la lista.",
};

/** Pide confirmación para borrar `property`; está cerrado si es null. `onDeleted` se llama solo si la API confirmó. */
export const DeletePropertyDialog = ({ property, onClose, onDeleted }) => (
  <ConfirmDeleteDialog
    item={property}
    question={`¿Eliminar «${property?.title}»?`}
    warning="Se borran también sus fotos y sus reservas, incluidas las futuras. Esta acción no se puede deshacer."
    errorMessages={errorMessages}
    onDelete={deleteProperty}
    onClose={onClose}
    onDeleted={onDeleted}
  />
);
