import { Link } from "react-router-dom";
import { Button } from "@material-tailwind/react";
import { placeText } from "../../countries/countryNames";
import { PropertyPhoto } from "../../shared";
import { formatDate, formatStay } from "../../reservation/reservationDates";
import { formatPrice, guestsText, nightsText } from "../../reservation/reservationText";

/** Sin `onCancel` no se ofrece cancelar. */
export const TripCard = ({ trip, tag, onCancel }) => {
  const { propertyId, propertyTitle, propertyActive, city, country, imageId, checkIn, nights, guests, total } = trip;

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-gray-300 bg-white sm:flex-row">
      {imageId
        ? <PropertyPhoto id={imageId} active={propertyActive} alt="" className="h-44 w-full object-cover sm:h-auto sm:w-56" />
        : <div className="h-44 w-full bg-gray-200 sm:h-auto sm:w-56" />}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 p-4">
        {tag && <p className="rounded-full bg-gray-200 px-3 py-0.5 text-sm text-gray-900">{tag}</p>}
        <h3 className="max-w-full text-lg font-semibold [overflow-wrap:anywhere]">
          {propertyActive
            ? <Link to={`/property-detail/${propertyId}`} className="underline">{propertyTitle}</Link>
            : propertyTitle}
        </h3>
        {!propertyActive && <p className="text-sm text-gray-700">Ya no está publicado</p>}
        <p className="text-gray-700">{placeText({ city, country })}</p>
        <p>{formatStay(trip)}</p>
        <p>{nightsText(nights)} · {guestsText(guests)} · Total: {formatPrice(total)}</p>
        {onCancel && (
          <Button
            variant="outlined"
            size="sm"
            className="mt-2"
            aria-label={`Cancelar viaje: ${propertyTitle}, ${formatDate(checkIn)}`}
            onClick={() => onCancel(trip)}
          >
            Cancelar viaje
          </Button>
        )}
      </div>
    </li>
  );
}
