import { Link } from "react-router-dom";

/** Ícono y nombre de Clonair, con enlace al inicio. El dibujo es el mismo de la pestaña: public/favicon.svg. */
export const Logo = () => (
  <Link to="/" aria-label="Clonair, ir al inicio" className="flex shrink-0 items-center gap-2 text-gray-900">
    <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="32" height="32" />
    <span className="text-xl font-bold tracking-tight">Clonair</span>
  </Link>
);
