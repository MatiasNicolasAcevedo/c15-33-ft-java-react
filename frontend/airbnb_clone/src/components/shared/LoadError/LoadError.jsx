import { Button } from "@material-tailwind/react";
import { EmptyState } from "..";

/** `compact`: debajo de un título, sin ocupar toda la pantalla. */
export const LoadError = ({ title, message, onRetry, compact = false }) => {
  return (
    <div className={`grid items-center justify-center ${compact ? "py-16" : "h-screen"}`}>
      <div role="alert" className="flex flex-col items-center px-4">
        <EmptyState title={title} subtitle={message} showReset={false} />
        <Button variant="outlined" onClick={onRetry}>Reintentar</Button>
      </div>
    </div>
  );
}
