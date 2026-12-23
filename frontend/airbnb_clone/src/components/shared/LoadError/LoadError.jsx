import { Button } from "@material-tailwind/react";
import { EmptyState } from "..";

export const LoadError = ({ title, message, onRetry }) => {
  return (
    <div className="grid items-center justify-center h-screen">
      <div role="alert" className="flex flex-col items-center px-4">
        <EmptyState title={title} subtitle={message} showReset={false} />
        <Button variant="outlined" onClick={onRetry}>Reintentar</Button>
      </div>
    </div>
  );
}
