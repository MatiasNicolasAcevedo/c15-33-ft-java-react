import { useOnDemand } from "../../../hooks/useOnDemand";
import { OnDemandNotice } from "../OnDemandNotice";

/**
 * Diálogo que se descarga la primera vez que se abre y después queda montado, así conserva lo elegido y su animación al cerrarse.
 * `load` importa su archivo; `onCancel` lo da por cerrado: ver `useOnDemand`. El resto de las props son las del diálogo.
 */
export const OnDemandDialog = ({ load, open, onCancel, ...props }) => {
  const { Component: Dialog, isLoading, failed, dismiss } = useOnDemand(load, open, onCancel);
  if (Dialog) return <Dialog open={open} {...props} />;
  return <OnDemandNotice isLoading={isLoading} failed={failed} onDismiss={dismiss} />;
};
