import { useCallback, useEffect, useRef, useState } from "react";
import { Container, EmptyState, LoadError, LoadingState } from "../../shared";
import { useAuth } from "../../../context/authContext";
import { focusNotice } from "../../../hooks/focusNotice";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { useTitle } from "../../../hooks/useTitle";
import { getErrorMessage } from "../../../services/apiErrors";
import { getMyReservations } from "../../../services/apiRequests";
import { today } from "../../reservation/reservationDates";
import { CancelTripDialog } from "./CancelTripDialog";
import { TripCard } from "./TripCard";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
};

const Section = ({ title, trips, renderTrip, emptyText }) => {
  if (trips.length === 0 && !emptyText) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {trips.length === 0
        ? <p className="text-gray-700">{emptyText}</p>
        : <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">{trips.map(renderTrip)}</ul>}
    </section>
  );
}

const TripList = () => {
  const { loading, error, data, reload } = useLoad(getMyReservations);
  const [region, retry] = useRetryFocus(reload);
  const [toCancel, setToCancel] = useState(null);
  const [cancelled, setCancelled] = useState([]);
  const notice = useRef(null);

  // El botón que abrió el diálogo ya no existe: sin esto el foco vuelve al principio de la página.
  useEffect(() => {
    if (cancelled.length > 0) focusNotice(notice.current);
  }, [cancelled]);

  const handleCancelled = useCallback((trip) => {
    setCancelled((trips) => [...trips, trip]);
    setToCancel(null);
  }, []);

  const renderContent = () => {
    if (loading) return <LoadingState />;

    if (error) {
      return (
        <LoadError
          title={"No pudimos cargar tus viajes"}
          message={getErrorMessage(error, errorMessages)}
          onRetry={retry}
        />
      );
    }

    if (data.length === 0) {
      return (
        <div className="grid items-center justify-center h-screen px-4">
          <EmptyState title={"Mis viajes"} subtitle={"Todavía no reservaste ningún alojamiento."} />
        </div>
      );
    }

    const isCancelled = ({ id, status }) => status === "CANCELLED" || cancelled.some((trip) => trip.id === id);
    const confirmed = data.filter((trip) => !isCancelled(trip));
    const upcoming = confirmed.filter(({ checkOut }) => checkOut >= today());
    const past = confirmed.filter(({ checkOut }) => checkOut < today()).reverse();

    return (
      <Container>
        <div className="mx-auto flex max-w-screen-lg flex-col gap-8 py-6">
          <div>
            <h1 className="text-2xl font-bold">Mis viajes</h1>
            <p className="mt-2 text-gray-700">Es una demo: ninguna reserva se cobra.</p>
            <p ref={notice} role="status" tabIndex={-1} className="mt-2 scroll-mt-60 outline-none [overflow-wrap:anywhere]">
              {cancelled.length > 0 && `Cancelaste el viaje a «${cancelled.at(-1).propertyTitle}».`}
            </p>
          </div>
          <Section
            title="Próximos"
            trips={upcoming}
            emptyText="No tenés viajes próximos."
            renderTrip={(trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                tag={trip.cancellable ? null : "En curso"}
                onCancel={trip.cancellable ? setToCancel : undefined}
              />
            )}
          />
          <Section title="Pasados" trips={past} renderTrip={(trip) => <TripCard key={trip.id} trip={trip} />} />
          <Section
            title="Cancelados"
            trips={data.filter(isCancelled)}
            renderTrip={(trip) => <TripCard key={trip.id} trip={trip} tag="Cancelado" />}
          />
        </div>
        <CancelTripDialog trip={toCancel} onClose={() => setToCancel(null)} onCancelled={handleCancelled} />
      </Container>
    );
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Mis viajes" className="outline-none">
      {renderContent()}
    </section>
  );
}

export const Trips = () => {
  useTitle("Mis viajes");
  const { user, isRestoring } = useAuth();

  if (isRestoring) return <LoadingState />;

  if (!user) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        Iniciá sesión para ver tus viajes.
      </p>
    );
  }

  return <TripList key={user.id} />;
}
