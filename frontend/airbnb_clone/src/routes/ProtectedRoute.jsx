import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@material-tailwind/react";
import { AuthDialog } from "../components/forms/AuthDialog";
import { LoadingState } from "../components/shared";
import { useAuth } from "../context/authContext";
import { useTitle } from "../hooks/useTitle";

const onlyFor = {
  OWNER: "Esta página es solo para propietarios.",
  ADMIN: "Esta página es solo para administradores.",
};

const notForMessages = {
  ADMIN: "Las cuentas de administrador no tienen esta página.",
};

const LoginNotice = () => {
  useTitle("Iniciá sesión");
  const [openLogin, setOpenLogin] = useState(false);
  const [openSignUp, setOpenSignUp] = useState(false);

  return (
    <div className="mt-8 flex flex-col items-center gap-4 px-4 text-center">
      <p role="status">Iniciá sesión para ver esta página.</p>
      <Button onClick={() => setOpenLogin(true)}>Ingresar</Button>
      <AuthDialog
        openLogin={openLogin}
        openSignUp={openSignUp}
        handleOpenLogin={() => setOpenLogin((open) => !open)}
        handleOpenSignUp={() => setOpenSignUp((open) => !open)}
      />
    </div>
  );
}

const ForbiddenNotice = ({ message }) => {
  useTitle("Sin permiso");

  return (
    <div className="mt-8 flex flex-col items-center gap-4 px-4 text-center">
      <p role="status">{message}</p>
      <Link to="/" className="underline">Volver al inicio</Link>
    </div>
  );
}

/**
 * Muestra la pantalla solo con sesión iniciada y, si se indica, con ese rol o con cualquiera menos `notFor`. Es una ayuda de uso:
 * los permisos los aplica la API.
 */
export const ProtectedRoute = ({ role, notFor, children }) => {
  const { user, isRestoring } = useAuth();
  const { pathname } = useLocation();
  const [grantedPath, setGrantedPath] = useState(null);

  const allowed = Boolean(user) && (!role || user.role === role) && user.role !== notFor;
  if (allowed && grantedPath !== pathname) setGrantedPath(pathname);

  // Si la sesión vence con la pantalla abierta, sigue a la vista: desmontarla perdería lo escrito y el aviso de error.
  const isVisible = allowed || (!user && grantedPath === pathname);

  // Al ingresar desde el aviso, su diálogo se desmonta con él: el foco pasa a la pantalla.
  const screen = useRef(null);
  const askedLogin = useRef(false);
  const asksLogin = !isVisible && !isRestoring && !user;
  useEffect(() => {
    if (askedLogin.current && isVisible) screen.current.focus();
    askedLogin.current = asksLogin;
  }, [asksLogin, isVisible]);

  if (isVisible) return <div ref={screen} tabIndex={-1} className="outline-none">{children}</div>;
  if (isRestoring) return <LoadingState />;
  if (!user) return <LoginNotice />;
  return <ForbiddenNotice message={role ? onlyFor[role] : notForMessages[notFor]} />;
}
