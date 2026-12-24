import { useCallback, useEffect, useRef, useState } from "react";
import { AuthDialog } from "../../forms/AuthDialog";
import { ButtonLink } from "../../shared";
import { useAuth } from "../../../context/authContext";
import { focusNotice } from "../../../hooks/focusNotice";
import { useLoad } from "../../../hooks/useLoad";
import { getPropertiesByUserId } from "../../../services/apiRequests";
import { formatStay } from "../reservationDates";
import { formatPrice, guestsText, nightsText } from "../reservationText";
import { ReservationForm } from "./ReservationForm";

const Confirmation = ({ reservation }) => {
  const message = useRef(null);

  // El botón «Reservar» ya no existe: sin esto el foco vuelve al principio de la página.
  // scroll-mt-60 deja lugar para el encabezado fijo, que en celular ocupa 210 px.
  useEffect(() => {
    focusNotice(message.current);
  }, []);

  return (
    <div className="flex flex-col items-start gap-3">
      <p ref={message} role="status" tabIndex={-1} className="scroll-mt-60 text-lg font-semibold outline-none">
        ¡Listo! Tu reserva está confirmada.
      </p>
      <p>
        Del {formatStay(reservation)} · {nightsText(reservation.nights)} · {guestsText(reservation.guests)}
      </p>
      <p>Total: {formatPrice(reservation.total)}. Es una demo: no se cobró nada.</p>
      <ButtonLink to="/trips">Ver mis viajes</ButtonLink>
    </div>
  );
}

/** Precio y reserva de una propiedad. Los permisos los aplica la API: acá solo se evita ofrecer lo que va a rechazar. */
export const ReservationCard = ({ propertyId, value, maxGuests }) => {
  const { user, isRestoring, isAdmin, isOwner } = useAuth();
  // Se piden en lugar de usar user.propertyIds, que no incluye lo publicado después de iniciar sesión.
  const ownerId = isOwner ? user.id : null;
  const loadOwn = useCallback(async () => (ownerId ? getPropertiesByUserId(ownerId) : []), [ownerId]);
  const { loading, data: ownProperties = [] } = useLoad(loadOwn);

  const [reservation, setReservation] = useState(null);
  const [openLogin, setOpenLogin] = useState(false);
  const [openSignUp, setOpenSignUp] = useState(false);

  // Al ingresar puede aparecer un aviso en lugar del botón que abrió el diálogo: el foco pasa a la tarjeta.
  const card = useRef(null);
  const isDialogOpen = openLogin || openSignUp;
  const wasDialogOpen = useRef(false);
  useEffect(() => {
    if (wasDialogOpen.current && !isDialogOpen && user) card.current.focus();
    wasDialogOpen.current = isDialogOpen;
  }, [isDialogOpen, user]);

  const renderContent = () => {
    if (reservation) return <Confirmation reservation={reservation} />;
    if (isAdmin) return <p>Las cuentas de administrador no pueden reservar.</p>;
    if (ownProperties.some(({ id }) => id === propertyId)) {
      return <p>Este alojamiento es tuyo: no podés reservarlo.</p>;
    }
    return (
      <ReservationForm
        propertyId={propertyId}
        value={value}
        maxGuests={maxGuests}
        busy={isRestoring || loading}
        onLogin={() => setOpenLogin(true)}
        onReserved={setReservation}
      />
    );
  };

  return (
    <section
      ref={card}
      tabIndex={-1}
      aria-labelledby="reservation-title"
      className="flex scroll-mt-60 flex-col gap-4 rounded-xl border border-gray-300 bg-white p-4 shadow-md outline-none"
    >
      <h2 id="reservation-title" className="sr-only">Reserva</h2>
      <p className="flex items-center gap-1">
        <span className="text-2xl font-semibold">{formatPrice(value)}</span>
        <span className="font-light text-gray-700">la noche</span>
      </p>
      {renderContent()}
      <AuthDialog
        openLogin={openLogin}
        openSignUp={openSignUp}
        handleOpenLogin={() => setOpenLogin((open) => !open)}
        handleOpenSignUp={() => setOpenSignUp((open) => !open)}
      />
    </section>
  );
}
