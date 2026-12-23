import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@material-tailwind/react";
import { SelectField } from "../../shared";
import { useAuth } from "../../../context/authContext";
import { useLoad } from "../../../hooks/useLoad";
import { getErrorMessage } from "../../../services/apiErrors";
import { createReservation, getReservedDates } from "../../../services/apiRequests";
import { addDays, countNights, formatStay, lastCheckIn, lastCheckOut, today, validateStay } from "../reservationDates";
import { formatPrice, guestsText, nightsText } from "../reservationText";
import { DateField } from "./DateField";

const errorMessages = {
  400: "Revisá las fechas y la cantidad de huéspedes.",
  401: "Tu sesión venció. Iniciá sesión de nuevo y volvé a reservar: lo que elegiste sigue acá.",
  403: "Tu cuenta no puede reservar este alojamiento.",
  404: "Este alojamiento ya no está publicado.",
  409: "Alguien reservó esas fechas recién. Elegí otras.",
};

/** `busy`: todavía no se sabe si esta cuenta puede reservar. `onLogin` pide iniciar sesión sin desmontar el formulario. */
export const ReservationForm = ({ propertyId, value, maxGuests, busy, onLogin, onReserved }) => {
  const { user, logoutUser } = useAuth();
  const loadReserved = useCallback(() => getReservedDates(propertyId), [propertyId]);
  const { error: reservedError, data: reserved = [], reload: reloadReserved } = useLoad(loadReserved);

  const [stay, setStay] = useState({ checkIn: "", checkOut: "" });
  const [guests, setGuests] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  // Campos que rechazó la API; se borran al cambiar lo elegido.
  const [rejected, setRejected] = useState({});
  const checkInField = useRef(null);
  const checkOutField = useRef(null);

  const isComplete = Boolean(stay.checkIn && stay.checkOut);
  const errors = { ...rejected, ...validateStay(stay, reserved) };
  if (submitted && !stay.checkIn) errors.checkIn = "Elegí la fecha de llegada.";
  if (submitted && !stay.checkOut) errors.checkOut = "Elegí la fecha de salida.";
  const nights = isComplete && !errors.checkIn && !errors.checkOut ? countNights(stay) : 0;

  useEffect(() => {
    if (rejected.checkIn) checkInField.current.focus();
    else if (rejected.checkOut) checkOutField.current.focus();
  }, [rejected]);

  const forgetErrors = () => {
    setErrorMessage(null);
    setRejected({});
  };

  const change = (field) => (date) => {
    forgetErrors();
    setStay((current) => ({ ...current, [field]: date }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (sending || busy) return;
    setSubmitted(true);
    setErrorMessage(null);
    if (nights === 0) {
      const field = !stay.checkIn || errors.checkIn ? checkInField : checkOutField;
      field.current.focus();
      return;
    }
    if (!user) {
      onLogin();
      return;
    }

    setSending(true);
    try {
      onReserved(await createReservation({ propertyId, ...stay, guests }));
    } catch (error) {
      setErrorMessage(getErrorMessage(error, errorMessages));
      setRejected(error.errors ?? {});
      setSending(false);
      if (error.status === 401) logoutUser();
      if (error.status === 409) reloadReserved();
    }
  };

  // aria-disabled en lugar de disabled: el foco no se pierde mientras se espera la respuesta.
  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
        <DateField
          id="check-in"
          label="Llegada"
          value={stay.checkIn}
          onChange={change("checkIn")}
          min={today()}
          max={lastCheckIn()}
          error={errors.checkIn}
          inputRef={checkInField}
        />
        <DateField
          id="check-out"
          label="Salida"
          value={stay.checkOut}
          onChange={change("checkOut")}
          min={addDays(stay.checkIn || today(), 1)}
          max={stay.checkIn ? lastCheckOut(stay.checkIn) : undefined}
          error={errors.checkOut}
          inputRef={checkOutField}
        />
      </div>

      {reserved.length > 0 && (
        <div className="text-sm text-gray-700">
          <h3 id="reserved-dates" className="font-medium">Fechas ocupadas</h3>
          <ul aria-labelledby="reserved-dates" className="mt-1 list-inside list-disc">
            {reserved.map((dates) => <li key={dates.checkIn}>{formatStay(dates)}</li>)}
          </ul>
          <p className="mt-1">Podés llegar el mismo día en que se va otra persona.</p>
        </div>
      )}
      {reservedError && (
        <p className="text-sm text-gray-700">
          No pudimos cargar las fechas ocupadas. Si las que elegís no están libres, te avisamos al reservar.
        </p>
      )}

      <div>
        <SelectField
          id="guests"
          label="Huéspedes"
          value={guests}
          onChange={(amount) => {
            forgetErrors();
            setGuests(Number(amount));
          }}
          error={Boolean(errors.guests)}
          describedBy={errors.guests ? "guests-error" : undefined}
          options={Array.from({ length: maxGuests }, (_, index) => ({ value: index + 1, name: guestsText(index + 1) }))}
        />
        {errors.guests && <p id="guests-error" className="mt-1 text-sm text-red-700 first-letter:uppercase">{errors.guests}</p>}
      </div>

      <div aria-live="polite">
        {nights > 0 && (
          <dl className="grid grid-cols-[1fr_auto] gap-y-2">
            <dt className="text-gray-700">{formatPrice(value)} × {nightsText(nights)}</dt>
            <dd className="text-right">{formatPrice(value * nights)}</dd>
            <dt className="border-t pt-2 font-semibold">Total</dt>
            <dd className="border-t pt-2 text-right font-semibold">{formatPrice(value * nights)}</dd>
          </dl>
        )}
      </div>

      {errorMessage && <p role="alert" className="text-red-700">{errorMessage}</p>}
      <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-gray-900">
        <strong>Demo:</strong> no se cobra nada ni se piden datos de pago.
      </p>
      <Button type="submit" color="indigo" fullWidth aria-disabled={sending || busy}>
        {sending ? "Reservando…" : "Reservar"}
      </Button>
    </form>
  );
}
