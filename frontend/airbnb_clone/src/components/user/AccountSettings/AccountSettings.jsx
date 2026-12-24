import { Link } from "react-router-dom";
import { UserCardDashboard } from "../../cards";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { 
  faAddressCard,
  faHotel,
  faSuitcaseRolling,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../../../context/authContext";
import { useTitle } from "../../../hooks/useTitle";

const tripsSection = {
  id: 2,
  title: "Mis viajes",
  description: "Mirá los alojamientos que reservaste o cancelá un viaje.",
  path: "/trips",
  icon: <FontAwesomeIcon icon={faSuitcaseRolling} />,
};

const ownerSections = [
    {
      id: 1,
      title: "Información personal",
      description: "Consultá y editá tus datos personales.",
      path: "/personal-info",
      icon: <FontAwesomeIcon icon={faAddressCard} />,
    },
    tripsSection,
    {
      id: 3,
      title: "Información de las propiedades",
      description: "Proporciona los detalles de tus propiedades para que los viajeros las encuentren.",
      path: "/properties",
      icon: <FontAwesomeIcon icon={faHotel} />,
    },
];

  const userSections = [
    {
        id: 1,
      title: "Información personal",
      description: "Consultá y editá tus datos personales.",
      path: "/personal-info",
      icon: <FontAwesomeIcon icon={faAddressCard} />,
    },
    tripsSection,
];

// Un ADMIN no puede reservar.
const adminSections = userSections.filter((section) => section !== tripsSection);

const sectionsByRole = { USER: userSections, OWNER: ownerSections, ADMIN: adminSections };

const roleNames = {
  USER: "Huésped",
  OWNER: "Propietario",
  ADMIN: "Administrador",
};

export const AccountSettings = () => {
  useTitle("Cuenta");
  const { user, isRestoring } = useAuth();

  if (!user) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        {isRestoring ? 'Cargando tu cuenta…' : 'Iniciá sesión para ver tu cuenta.'}
      </p>
    )
  }

  const { username, firstname, role } = user;

  return (  
    <div
      className="
        mt-2
        max-w-[2520px]
        mx-auto
        xl:px-40 
        md:px-20
        sm:px-2
        px-4
        pb-4"
    >
        <div className="container mt-5 font-mono">
          <div className="text-2xl">Cuenta:{" "}
            {
              <span>{roleNames[role]}</span>
            }
          </div>
          <span className="text-lg">
            { firstname }, {username}
          </span>
        </div>
        <div 
          className="
          pt-6
          grid 
          grid-cols-1 
          sm:grid-cols-1
          md:grid-cols-2
          xl:grid-cols-3
          gap-8
          "
        >
          {sectionsByRole[role].map((section) => (
            <Link
              key={section.id}
              to={section.path}
            >
              <UserCardDashboard section={section} />
            </Link>
          ))}
        </div>
    </div>
  )
}
