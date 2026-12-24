import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Root from "../components/root/Root";
import { ErrorPage } from "../components/errorPage/ErrorPage";
import { CardContainer, LoadingState } from "../components/shared";
import { useLateScrollRestoration } from "../hooks/useLateScrollRestoration";
import { LateScreen } from "./LateScreen";
import { ProtectedRoute } from "./ProtectedRoute";
import { forgetTypedPosition } from "./scrollPosition";

/**
 * Pantalla que se descarga recién al abrirla. `load` importa su archivo, nunca un index.js, que sumaría otras pantallas.
 * `access`: las props de ProtectedRoute; sin él, la pantalla es pública. La matriz completa está en docs/ARCHITECTURE.md.
 */
const screen = (path, load, access) => ({
    path,
    // Solo al abrir la app en esta dirección: el encabezado se ve mientras llega la pantalla.
    hydrateFallbackElement: <LoadingState/>,
    lazy: async () => {
        // El router guarda para siempre el resultado de `lazy`: si la descarga falla, queda una pantalla que la vuelve a pedir.
        const content = await load().then((Screen) => <Screen/>, () => <LateScreen load={load}/>);
        return { element: access ? <ProtectedRoute {...access}>{content}</ProtectedRoute> : content };
    },
});

const onlyOwner = { role: "OWNER" };
const anySession = {};

// eslint-disable-next-line react-refresh/only-export-components -- cada test abre su dirección con un router nuevo
export const createAppRouter = () => createBrowserRouter([
    {
        path: "/",
        element: <Root/>,
        errorElement: <ErrorPage/>,
        children: [
            // La portada va en la carga inicial: es por donde entra la mayoría.
            { path: "/", element: <CardContainer/> },
            screen("/filtered-properties/:text", () => import("../components/filteredProperties/FilteredSubcategory").then((file) => file.default)),
            screen("/filtered-search", () => import("../components/filteredProperties/FilteredSearch").then((file) => file.default)),
            screen("/filtered-filters", () => import("../components/filteredProperties/FilteredFilters").then((file) => file.default)),
            screen("/property-detail/:id", () => import("../components/cards/DetailContainerCard/DetailContainerCard").then((file) => file.DetailContainerCard)),
            screen("/property-register", () => import("../components/property/PropertyRegister").then((file) => file.PropertyRegister), onlyOwner),
            screen("/properties", () => import("../components/owner/PropertiesContainer/PropertiesContainer").then((file) => file.PropertiesContainer), onlyOwner),
            screen("/properties-form/:id", () => import("../components/owner/PropertiesUpdateForm/PropertiesUpdateForm").then((file) => file.PropertiesUpdateForm), onlyOwner),
            screen("/admin-panel", () => import("../components/admin/AdminPanel").then((file) => file.AdminPanel), { role: "ADMIN" }),
            screen("/account-settings", () => import("../components/user/AccountSettings/AccountSettings").then((file) => file.AccountSettings), anySession),
            screen("/personal-info", () => import("../components/user/PersonalInfoForm/PersonalInfoForm").then((file) => file.PersonalInfoForm), anySession),
            screen("/trips", () => import("../components/user/Trips/Trips").then((file) => file.Trips), { notFor: "ADMIN" }),
        ],
    },
], { basename: import.meta.env.BASE_URL });

forgetTypedPosition();
const appRouter = createAppRouter();

export const Router = ({ router = appRouter }) => {
    useLateScrollRestoration(router);
    return <RouterProvider router={router} />;
};
