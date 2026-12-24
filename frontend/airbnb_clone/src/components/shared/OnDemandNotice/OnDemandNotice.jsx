import { Button } from "@material-tailwind/react";
import { LoadingBar } from "../LoadingBar";

/** Cómo va la descarga de `useOnDemand`. Si falló, quien lo pidió reintenta con el mismo botón. */
export const OnDemandNotice = ({ isLoading, failed, onDismiss }) => {
  if (isLoading) return <LoadingBar />;
  if (!failed) return null;

  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-lg flex-wrap items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white p-4 text-center text-gray-900 shadow-lg">
      <p>No pudimos abrir esta parte de la página. Probá otra vez; si sigue igual, recargá la página.</p>
      <Button size="sm" variant="outlined" onClick={() => window.location.reload()}>Recargar</Button>
      <Button size="sm" variant="text" onClick={onDismiss}>Cerrar</Button>
    </div>
  );
};
