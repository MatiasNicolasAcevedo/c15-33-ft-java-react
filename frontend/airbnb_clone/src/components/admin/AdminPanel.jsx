import { faMagnifyingGlass, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Button, IconButton, Input } from "@material-tailwind/react";
import { countries } from "countries-list";
import { useEffect, useRef, useState } from "react";
import { DeleteUserDialog } from "./DeleteUserDialog";
import { UserPropertiesDialog } from "./UserPropertiesDialog";
import { countryLabel } from "../countries/countryNames";
import { LoadError, LoadingState, SelectField } from "../shared";
import { focusNotice } from "../../hooks/focusNotice";
import { useLoad } from "../../hooks/useLoad";
import { useRetryFocus } from "../../hooks/useRetryFocus";
import { useTitle } from "../../hooks/useTitle";
import { getErrorMessage } from "../../services/apiErrors";
import { getAllUsers } from "../../services/apiRequests";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
  403: "No tenés permiso para ver los usuarios.",
};

const roleNames = {
  USER: "Huésped",
  OWNER: "Propietario",
  ADMIN: "Administrador",
};

const ALL_ROLES = "all";

const roleOptions = [
  { name: "Todos", value: ALL_ROLES },
  ...Object.entries(roleNames).map(([value, name]) => ({ name, value })),
];

const columns = ["Usuario", "Tipo", "Contacto", "País", "Acciones"];

/** Algunas cuentas guardan el código del país («AR») en lugar del nombre. */
const countryName = (country) => country ? countryLabel(countries[country]?.name ?? country) : "Sin datos";

/** Celda de la tabla. En celular la fila es una tarjeta sin encabezado: cada dato lleva su etiqueta. */
const Cell = ({ label, children }) => (
  <td role="cell" className="flex gap-2 py-1 align-middle md:table-cell md:p-4">
    {label && <span className="w-20 shrink-0 text-gray-700 md:hidden">{label}</span>}
    {children}
  </td>
);

export const AdminPanel = () => {
  useTitle("Panel de administración");
  const { loading, error, data, reload } = useLoad(getAllUsers);
  const [region, retry] = useRetryFocus(reload);
  const [searchText, setSearchText] = useState("");
  const [role, setRole] = useState(ALL_ROLES);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleted, setDeleted] = useState([]);
  const userNotice = useRef(null);
  // `visit` cambia en cada apertura para que el listado se cargue de nuevo.
  const [propertyList, setPropertyList] = useState({ user: null, visit: 0, open: false });

  // El botón que abrió el diálogo ya no existe: sin esto el foco vuelve al principio de la página.
  useEffect(() => {
    if (deleted.length > 0) focusNotice(userNotice.current);
  }, [deleted]);

  const handleUserDeleted = (user) => {
    setDeleted([...deleted, user]);
    setUserToDelete(null);
  };

  const openPropertyList = (user) => setPropertyList(({ visit }) => ({ user, visit: visit + 1, open: true }));
  const closePropertyList = () => setPropertyList((previous) => ({ ...previous, open: false }));

  const renderUsers = () => {
    if (loading) return <LoadingState />;

    if (error) {
      return (
        <LoadError
          title={"No pudimos cargar los usuarios"}
          message={getErrorMessage(error, errorMessages)}
          onRetry={retry}
        />
      );
    }

    const users = data.filter(({ id }) => !deleted.some((user) => user.id === id));
    const search = searchText.trim().toLowerCase();
    const matches = users.filter((user) => (role === ALL_ROLES || user.role === role)
      && `${user.firstname} ${user.lastname} ${user.username}`.toLowerCase().includes(search));

    return (
      <>
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
          <div className="sm:w-72">
            <Input
              id="admin-search"
              label="Buscar por nombre o mail"
              labelProps={{ htmlFor: "admin-search" }}
              icon={<FontAwesomeIcon icon={faMagnifyingGlass} />}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>
          <div className="sm:w-56">
            <SelectField id="admin-role" label="Tipo de usuario" options={roleOptions} value={role} onChange={setRole} />
          </div>
        </div>
        <p ref={userNotice} role="status" tabIndex={-1} className="mt-4 scroll-mt-60 outline-none [overflow-wrap:anywhere]">
          {deleted.length > 0 && `Eliminaste a «${deleted.at(-1).username}».`}
        </p>
        <p role="status" className="mb-4 text-sm text-gray-700">
          {matches.length > 0
            ? `Usuarios: ${matches.length} de ${users.length}`
            : "Ningún usuario coincide con la búsqueda."}
        </p>
        {matches.length > 0 && (
          // Con display distinto al de una tabla los navegadores dejan de anunciarla: por eso los roles van a mano.
          <table role="table" aria-label="Usuarios" className="block w-full text-left md:table">
            <thead role="rowgroup" className="hidden md:table-header-group">
              <tr role="row" className="border-b border-gray-300">
                {columns.map((name) => (
                  <th key={name} role="columnheader" scope="col" className="p-4 font-semibold">{name}</th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup" className="flex flex-col gap-4 md:table-row-group">
              {matches.map((user) => (
                <tr
                  key={user.id}
                  role="row"
                  className="block rounded-lg border border-gray-300 p-4 md:table-row md:rounded-none md:border-0 md:border-b md:p-0"
                >
                  <Cell>
                    <div className="[overflow-wrap:anywhere]">
                      <p className="font-semibold">{user.firstname} {user.lastname}</p>
                      <p className="text-sm text-gray-700">{user.username}</p>
                    </div>
                  </Cell>
                  <Cell label="Tipo">{roleNames[user.role]}</Cell>
                  <Cell label="Contacto"><span className="[overflow-wrap:anywhere]">{user.contact || "Sin datos"}</span></Cell>
                  <Cell label="País">{countryName(user.country)}</Cell>
                  <Cell>
                    <div className="flex items-center gap-2">
                      {user.role === "OWNER" && (
                        <Button
                          size="sm"
                          variant="outlined"
                          aria-label={`Propiedades de ${user.username}`}
                          onClick={() => openPropertyList(user)}
                        >
                          Propiedades
                        </Button>
                      )}
                      {user.role !== "ADMIN" && (
                        <IconButton
                          variant="text"
                          aria-label={`Borrar usuario ${user.username}`}
                          onClick={() => setUserToDelete(user)}
                        >
                          <FontAwesomeIcon icon={faTrashCan} className="h-4 w-4" />
                        </IconButton>
                      )}
                    </div>
                  </Cell>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </>
    );
  };

  return (
    <section
      ref={region}
      tabIndex={-1}
      aria-label="Panel de administración"
      className="mx-auto max-w-6xl px-4 py-8 outline-none"
    >
      <h1 className="mb-6 text-2xl font-bold">Panel de administración</h1>
      {renderUsers()}
      {/* Diálogos únicos, fuera de las filas: con uno por fila se abrían todos y se confirmaba sobre la última. */}
      {propertyList.user && (
        <UserPropertiesDialog
          key={propertyList.visit}
          user={propertyList.user}
          open={propertyList.open}
          onClose={closePropertyList}
        />
      )}
      <DeleteUserDialog
        user={userToDelete}
        onClose={() => setUserToDelete(null)}
        onDeleted={handleUserDeleted}
      />
    </section>
  );
};
