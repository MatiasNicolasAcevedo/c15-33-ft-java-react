import { Link } from "react-router-dom";

const variants = {
  outlined: "border border-gray-900 text-gray-900 hover:opacity-75",
  red: "bg-red-500 text-white shadow-md hover:shadow-lg",
  green: "bg-green-500 text-white shadow-md hover:shadow-lg",
};

/** Enlace con el aspecto de Button: un <button> dentro de un <a> no es válido y duplica las paradas del teclado. */
export const ButtonLink = ({ variant = "outlined", children, ...props }) => (
  <Link
    {...props}
    className={`inline-block rounded-lg px-6 py-3 text-center align-middle font-sans text-xs font-bold uppercase transition-all focus-visible:ring focus-visible:ring-gray-500 ${variants[variant]}`}
  >
    {children}
  </Link>
);
