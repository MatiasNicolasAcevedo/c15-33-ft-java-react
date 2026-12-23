import { Spinner } from "@material-tailwind/react";

/** `compact`: debajo de un título, sin ocupar toda la pantalla. */
export const LoadingState = ({ compact = false }) => {
  return (
    <div className={`grid items-center justify-center ${compact ? "py-16" : "h-screen"}`}>
      <div role="status" className="flex flex-col items-center gap-2">
        <Spinner className="h-12 w-12" />
        <p>Cargando…</p>
      </div>
    </div>
  );
}
