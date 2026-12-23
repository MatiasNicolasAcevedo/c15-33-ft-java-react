import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Root from "../components/root/Root";
import { ErrorPage } from "../components/errorPage/ErrorPage";
import { CardContainer } from "../components/shared";
import { PropertyRegister } from "../components/property/PropertyRegister";
import { DetailContainerCard } from "../components/cards";
import { AccountSettings, PersonalInfoForm, Trips } from "../components/user";
import { AdminPanel } from "../components/admin/AdminPanel";
import { PropertiesContainer } from "../components";
import { PropertiesUpdateForm } from "../components/owner";
import FilteredSubcategory from "../components/filteredProperties/FilteredSubcategory";
import FilteredSearch from "../components/filteredProperties/FilteredSearch";
import FilteredFilters from "../components/filteredProperties/FilteredFilters";
import { useLateScrollRestoration } from "../hooks/useLateScrollRestoration";
import { ProtectedRoute } from "./ProtectedRoute";

// Una pantalla sin ProtectedRoute es pública. La matriz completa está en docs/ARCHITECTURE.md.
const router = createBrowserRouter([
    {
        path: "/",
        element: <Root/>,
        errorElement: <ErrorPage/>,
        children: [
            {
                path: "/",
                element: <CardContainer/>,
            },
            {
                path: "/filtered-properties/:text",
                element: <FilteredSubcategory/>,
            },
            {
                path: "/filtered-search",
                element: <FilteredSearch/>,
            },
            {
                path: "/filtered-filters",
                element: <FilteredFilters/>,
            },
            {
                path: "/property-register",
                element: <ProtectedRoute role="OWNER"><PropertyRegister/></ProtectedRoute>
            },
            {
                path: "/property-detail/:id",
                element: <DetailContainerCard />
            },
            {
                path: "/account-settings",
                element: <ProtectedRoute><AccountSettings /></ProtectedRoute>
            },
            {
                path: "/admin-panel",
                element: <ProtectedRoute role="ADMIN"><AdminPanel/></ProtectedRoute>
            },
            {
                path: "/personal-info",
                element: <ProtectedRoute><PersonalInfoForm /></ProtectedRoute>
            },
            {
                path: "/trips",
                element: <ProtectedRoute notFor="ADMIN"><Trips /></ProtectedRoute>
            },
            {
                path: "/properties",
                element: <ProtectedRoute role="OWNER"><PropertiesContainer /></ProtectedRoute>
            },
            {
                path: "/properties-form/:id",
                element: <ProtectedRoute role="OWNER"><PropertiesUpdateForm /></ProtectedRoute>
            }
        ],
    },
], { basename: import.meta.env.BASE_URL });

export const Router = () => {
    useLateScrollRestoration(router);
    return <RouterProvider router={router} />;
};
