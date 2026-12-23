import { useCallback, useState } from "react";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, Dialog, DialogBody, DialogFooter, DialogHeader, IconButton } from "@material-tailwind/react";
import { DeletePropertyDialog } from "../../owner";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { getErrorMessage } from "../../../services/apiErrors";
import { getPropertiesByUserId } from "../../../services/apiRequests";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
};

/** Propiedades de `user`, con la opción de borrarlas. Usá una `key` nueva en cada apertura para volver a cargarlas. */
export const UserPropertiesDialog = ({ user, open, onClose }) => {
  const load = useCallback(() => getPropertiesByUserId(user.id), [user.id]);
  const { loading, error, data, reload } = useLoad(load);
  const [region, retry] = useRetryFocus(reload);
  const [toDelete, setToDelete] = useState(null);
  const [deleted, setDeleted] = useState([]);

  const title = `Propiedades de ${user.firstname} ${user.lastname}`;
  const properties = data?.filter(({ id }) => !deleted.some((property) => property.id === id));

  const handleDeleted = (property) => {
    setDeleted([...deleted, property]);
    setToDelete(null);
  };

  return (
    <>
      <Dialog open={open && !toDelete} handler={onClose} aria-label={title}>
        <DialogHeader className="[overflow-wrap:anywhere]">{title}</DialogHeader>
        <DialogBody ref={region} tabIndex={-1} className="max-h-[60vh] overflow-y-auto outline-none">
          <p role="status" className="[overflow-wrap:anywhere]">
            {loading && "Cargando…"}
            {deleted.length > 0 && `Eliminaste «${deleted.at(-1).title}».`}
          </p>
          {error && (
            <div role="alert" className="flex flex-col items-start gap-4">
              <p>No pudimos cargar las propiedades. {getErrorMessage(error, errorMessages)}</p>
              <Button variant="outlined" onClick={retry}>Reintentar</Button>
            </div>
          )}
          {properties?.length === 0 && <p>No hay propiedades registradas</p>}
          {properties?.length > 0 && (
            <ul className="divide-y divide-gray-300">
              {properties.map((property) => (
                <li key={property.id} className="flex items-center gap-4 py-2">
                  <span className="flex-1 text-gray-900 [overflow-wrap:anywhere]">{property.title}</span>
                  <span className={property.active ? "text-green-800" : "text-gray-700"}>
                    {property.active ? "Activa" : "Inactiva"}
                  </span>
                  <IconButton
                    variant="text"
                    className="shrink-0"
                    aria-label={`Borrar propiedad ${property.title}`}
                    onClick={() => setToDelete(property)}
                  >
                    <FontAwesomeIcon icon={faTrashCan} className="h-4 w-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="text" onClick={onClose}>Cerrar</Button>
        </DialogFooter>
      </Dialog>
      <DeletePropertyDialog property={toDelete} onClose={() => setToDelete(null)} onDeleted={handleDeleted} />
    </>
  );
};
