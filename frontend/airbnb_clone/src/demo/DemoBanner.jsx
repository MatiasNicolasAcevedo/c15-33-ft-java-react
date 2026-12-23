import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { login } from "../services/apiRequests";
import { resetDemo } from "./demoApi";
import { DEMO_PASSWORD, demoUsers } from "./seed";

const ENTRIES = [
  { id: "demo-guest", label: "Huésped", path: "/" },
  { id: "demo-owner", label: "Anfitrión", path: "/properties" },
  { id: "demo-admin", label: "Admin", path: "/admin-panel" },
];

const buttonClass = "rounded-full border border-gray-900 px-3 py-1 font-semibold hover:bg-white aria-pressed:bg-gray-900 aria-pressed:text-white";

/** Aviso y entrada en un clic de la demo online. No existe en el build normal. */
export const DemoBanner = () => {
  const { user, startSession } = useAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  const enter = async ({ id, path }) => {
    setFailed(false);
    try {
      await login({ username: demoUsers.find((demoUser) => demoUser.id === id).username, password: DEMO_PASSWORD });
      await startSession();
      navigate(path);
    } catch {
      // Pasa si se borró esa cuenta desde el panel.
      setFailed(true);
    }
  };

  const reset = () => {
    resetDemo();
    window.location.assign(import.meta.env.BASE_URL);
  };

  return (
    <aside aria-label="Demo" className="flex flex-col gap-2 bg-amber-100 px-4 py-2 text-sm text-gray-900 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
      <p>
        <strong>Demo:</strong> datos simulados en tu navegador, sin relación con Airbnb. Nada de lo que escribas se envía.{" "}
        <a className="underline" href="https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react">Ver el código</a>
        {" · "}
        <button type="button" className="underline" onClick={reset}>Reiniciar datos</button>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span id="demo-enter">Entrar como</span>
        {ENTRIES.map((entry) => (
          <button key={entry.id} type="button" aria-describedby="demo-enter" aria-pressed={user?.id === entry.id}
            className={buttonClass} onClick={() => enter(entry)}>
            {entry.label}
          </button>
        ))}
      </div>
      {failed && <p role="alert">Esa cuenta ya no existe. Tocá «Reiniciar datos» para recuperarla.</p>}
    </aside>
  );
};
