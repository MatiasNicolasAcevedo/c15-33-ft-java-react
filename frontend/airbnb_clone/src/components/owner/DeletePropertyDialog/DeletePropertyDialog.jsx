import { useState } from "react";
import { Button, Dialog, DialogBody, DialogFooter, DialogHeader } from "@material-tailwind/react";
import { getErrorMessage } from "../../../services/apiErrors";
import { deleteProperty } from "../../../services/apiRequests";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
  403: "No tenés permiso para eliminar esta propiedad.",
  404: "Esta propiedad ya no existe. Recargá la página para actualizar la lista.",
};

/** Pide confirmación para borrar `property`; está cerrado si es null. `onDeleted` se llama solo si la API confirmó. */
export const DeletePropertyDialog = ({ property, onClose, onDeleted }) => {
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const question = `¿Eliminar «${property?.title}»?`;

  const close = () => {
    if (deleting) return;
    setErrorMessage(null);
    onClose();
  };

  const confirm = async () => {
    if (deleting) return;
    setDeleting(true);
    setErrorMessage(null);
    try {
      await deleteProperty(property.id);
      onDeleted(property);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, errorMessages));
    } finally {
      setDeleting(false);
    }
  };

  // aria-disabled en lugar de disabled: el foco no se pierde mientras se espera la respuesta.
  return (
    <Dialog open={property !== null} handler={close} size="sm" aria-label={question}>
      <DialogHeader className="break-words [overflow-wrap:anywhere]">{question}</DialogHeader>
      <DialogBody>
        <p>Se borran también sus fotos. Esta acción no se puede deshacer.</p>
        {errorMessage && <p role="alert" className="mt-4 font-normal text-red-700">{errorMessage}</p>}
      </DialogBody>
      <DialogFooter className="gap-2">
        <Button variant="text" onClick={close} aria-disabled={deleting}>Cancelar</Button>
        <Button color="red" onClick={confirm} aria-disabled={deleting}>
          {deleting ? "Eliminando…" : "Eliminar"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
