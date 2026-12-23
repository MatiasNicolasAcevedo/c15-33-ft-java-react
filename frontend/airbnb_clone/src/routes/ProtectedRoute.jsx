import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@material-tailwind/react";
import Forms from "../components/forms/Forms";
import { LoadingState } from "../components/shared";
import { useAuth } from "../context/authContext";

const onlyFor = {
  OWNER: "Esta página es solo para propietarios.",
  ADMIN: "Esta página es solo para administradores.",
};

const LoginNotice = () => {
  const [openLogin, setOpenLogin] = useState(false);
  const [openSignUp, setOpenSignUp] = useState(false);

  return (
    <div className="mt-8 flex flex-col items-center gap-4 px-4 text-center">
      <p role="status">Iniciá sesión para ver esta página.</p>
      <Button onClick={() => setOpenLogin(true)}>Ingresar</Button>
      <Forms
        openLogin={openLogin}
        openSignUp={openSignUp}
        handleOpenLogin={() => setOpenLogin((open) => !open)}
        handleOpenSignUp={() => setOpenSignUp((open) => !open)}
      />
    </div>
  );
}

const ForbiddenNotice = ({ role }) => (
  <div className="mt-8 flex flex-col items-center gap-4 px-4 text-center">
    <p role="status">{onlyFor[role]}</p>
    <Link to="/" className="underline">Volver al inicio</Link>
  </div>
);

/**
 * Muestra la pantalla solo con sesión iniciada y, si se indica, con ese rol. Es una ayuda de uso:
 * los permisos los aplica la API.
 */
export const ProtectedRoute = ({ role, children }) => {
  const { user, isRestoring } = useAuth();
  const { pathname } = useLocation();
  const [grantedPath, setGrantedPath] = useState(null);

  const allowed = Boolean(user) && (!role || user.role === role);
  if (allowed && grantedPath !== pathname) setGrantedPath(pathname);

  // Si la sesión vence con la pantalla abierta, sigue a la vista: desmontarla perdería lo escrito y el aviso de error.
  if (allowed || (!user && grantedPath === pathname)) return children;
  if (isRestoring) return <LoadingState />;
  if (!user) return <LoginNotice />;
  return <ForbiddenNotice role={role} />;
}
