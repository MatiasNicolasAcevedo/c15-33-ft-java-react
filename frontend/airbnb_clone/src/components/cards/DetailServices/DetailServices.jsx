import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBaby,
  faCalendarXmark,
  faFireBurner,
  faKitchenSet,
  faMugSaucer,
  faPaw,
  faSmoking,
  faSnowflake,
  faSoap,
  faSquareParking,
  faTemperatureHigh,
  faWaterLadder,
  faWifi,
} from "@fortawesome/free-solid-svg-icons";
import { SERVICE_NAMES } from "../../property/propertyOptions";

const serviceIcons = {
  WIFI: faWifi,
  KITCHEN: faKitchenSet,
  WASHING_MACHINE: faSoap,
  AIR_CONDITIONER: faSnowflake,
  HEATING: faTemperatureHigh,
  SWIMMING_POOL: faWaterLadder,
  PARKING_LOT: faSquareParking,
  CRADLE: faBaby,
  GRILL: faFireBurner,
  BREAKFAST: faMugSaucer,
  SMOKING_ALLOWED: faSmoking,
  PETS_ALLOWED: faPaw,
  EARLY_CANCELLATION: faCalendarXmark,
};

export const DetailServices = ({ services }) => (
  <section aria-labelledby="detail-services">
    <h2 id="detail-services" className="mb-4 text-xl font-semibold">Servicios</h2>
    {services.length === 0
      ? <p className="font-light text-gray-700">El anfitrión no indicó servicios.</p>
      : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {services.map((service) => (
            <li key={service} className="flex items-center gap-4 text-gray-700">
              <FontAwesomeIcon icon={serviceIcons[service]} fixedWidth size="lg" />
              {SERVICE_NAMES[service]}
            </li>
          ))}
        </ul>
      )}
  </section>
);
