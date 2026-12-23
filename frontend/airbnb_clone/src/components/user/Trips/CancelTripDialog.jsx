import { cancelReservation } from "../../../services/apiRequests";
import { ConfirmDeleteDialog } from "../../shared";
import { formatStay } from "../../reservation/reservationDates";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
  403: "No tenés permiso para cancelar este viaje.",
  404: "Este viaje ya no existe. Recargá la página para actualizar la lista.",
  409: "El viaje ya empezó y no se puede cancelar.",
};

/** Pide confirmación para cancelar `trip`; está cerrado si es null. `onCancelled` se llama solo si la API confirmó. */
export const CancelTripDialog = ({ trip, onClose, onCancelled }) => (
  <ConfirmDeleteDialog
    item={trip}
    question="¿Cancelar este viaje?"
    warning={trip && `«${trip.propertyTitle}», del ${formatStay(trip)}. Las fechas quedan libres para otras personas.`}
    errorMessages={errorMessages}
    confirmText="Sí, cancelar"
    confirmingText="Cancelando…"
    dismissText="Volver"
    onDelete={cancelReservation}
    onClose={onClose}
    onDeleted={onCancelled}
  />
);
