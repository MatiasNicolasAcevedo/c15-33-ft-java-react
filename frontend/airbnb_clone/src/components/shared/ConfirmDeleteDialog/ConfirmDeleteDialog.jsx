import { useState } from "react";
import { Button, Dialog, DialogBody, DialogFooter, DialogHeader } from "@material-tailwind/react";
import { getErrorMessage } from "../../../services/apiErrors";

/**
 * Pide confirmación para borrar `item`; está cerrado si es null. Usá uno solo por pantalla, no uno por fila.
 * Los textos de los botones son los de borrar si no se indican otros.
 * `onDelete` recibe el id y tiene que lanzar si falla; `onDeleted` se llama solo si la API confirmó.
 */
export const ConfirmDeleteDialog = ({
  item,
  question,
  warning,
  errorMessages,
  confirmText = "Eliminar",
  confirmingText = "Eliminando…",
  dismissText = "Cancelar",
  onDelete,
  onClose,
  onDeleted,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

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
      await onDelete(item.id);
      onDeleted(item);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, errorMessages));
    } finally {
      setDeleting(false);
    }
  };

  // aria-disabled en lugar de disabled: el foco no se pierde mientras se espera la respuesta.
  return (
    <Dialog open={item !== null} handler={close} size="sm" aria-label={question}>
      <DialogHeader className="break-words [overflow-wrap:anywhere]">{question}</DialogHeader>
      <DialogBody>
        <p className="[overflow-wrap:anywhere]">{warning}</p>
        {errorMessage && <p role="alert" className="mt-4 font-normal text-red-700">{errorMessage}</p>}
      </DialogBody>
      <DialogFooter className="gap-2">
        <Button variant="text" onClick={close} aria-disabled={deleting}>{dismissText}</Button>
        <Button color="red" onClick={confirm} aria-disabled={deleting}>
          {deleting ? confirmingText : confirmText}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
