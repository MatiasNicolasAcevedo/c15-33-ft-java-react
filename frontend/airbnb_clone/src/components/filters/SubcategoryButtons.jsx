import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { NavLink } from "react-router-dom";

/** Enlace a un ambiente. NavLink pone aria-current="page" en el que se está viendo. */
export const SubcategoryButtons = ({ icon, text }) => (
    <NavLink
        to={`/filtered-properties/${text}`}
        className={({ isActive }) =>
            `flex shrink-0 flex-col items-center border-b-4 p-2 hover:border-b-gray-900 hover:text-gray-900 ${isActive ? "border-b-gray-900 font-semibold text-gray-900" : "border-b-transparent"}`}
    >
        <FontAwesomeIcon icon={icon} className="h-6" />
        {text}
    </NavLink>
);
