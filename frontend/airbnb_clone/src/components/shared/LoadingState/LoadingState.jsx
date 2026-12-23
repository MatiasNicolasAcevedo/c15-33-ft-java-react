import { Spinner } from "@material-tailwind/react";

export const LoadingState = () => {
  return (
    <div className="grid items-center justify-center h-screen">
      <div role="status" className="flex flex-col items-center gap-2">
        <Spinner className="h-12 w-12" />
        <p>Cargando…</p>
      </div>
    </div>
  );
}
