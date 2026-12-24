import { Button } from "@material-tailwind/react";
import { EmptyState, LoadingState } from "../components/shared";
import { useLoad } from "../hooks/useLoad";
import { useRetryFocus } from "../hooks/useRetryFocus";
import { useTitle } from "../hooks/useTitle";

const FailedNotice = ({ onRetry }) => {
  useTitle("No pudimos abrir la pantalla");

  return (
    <div role="alert" className="flex flex-col items-center px-4 py-16">
      <EmptyState
        title="No pudimos abrir esta pantalla"
        subtitle="Revisá tu conexión y reintentá. Si sigue igual, recargá la página."
        showReset={false}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={onRetry}>Reintentar</Button>
        <Button variant="outlined" onClick={() => window.location.reload()}>Recargar</Button>
      </div>
    </div>
  );
};

/** Pantalla cuyo código no llegó al navegar: lo pide otra vez cada vez que se abre, y con «Reintentar». */
export const LateScreen = ({ load }) => {
  const { loading, data: Screen, reload } = useLoad(load);
  const [region, retry] = useRetryFocus(reload);

  return (
    <div ref={region} tabIndex={-1} className="outline-none">
      {loading && <LoadingState />}
      {!loading && (Screen ? <Screen /> : <FailedNotice onRetry={retry} />)}
    </div>
  );
};
