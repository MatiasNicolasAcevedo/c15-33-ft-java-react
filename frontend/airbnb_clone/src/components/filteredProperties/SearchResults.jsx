import { useLocation } from "react-router-dom";
import { ButtonLink, Container, EmptyState, LoadError, LoadingState, PropertyGrid } from "../shared";
import { useLoad } from "../../hooks/useLoad";
import { useRetryFocus } from "../../hooks/useRetryFocus";
import { getErrorMessage } from "../../services/apiErrors";
import { getAllProperties } from "../../services/apiRequests";

const Results = ({ title, criteria, matches }) => {
  const { loading, error, data, reload } = useLoad(getAllProperties);
  const [region, retry] = useRetryFocus(reload);
  const properties = data?.filter(matches);

  const renderContent = () => {
    if (loading) return <LoadingState compact />;

    if (error) {
      return (
        <LoadError
          title={"No pudimos cargar los alojamientos"}
          message={getErrorMessage(error)}
          onRetry={retry}
          compact
        />
      );
    }

    if (properties.length === 0) {
      return (
        <div className="flex justify-center py-16">
          <EmptyState
            title={"Ningún alojamiento coincide con tu búsqueda"}
            subtitle={"Probá con otra opción o quitá los filtros para ver todos."}
            showReset={false}
          />
        </div>
      );
    }

    return <PropertyGrid properties={properties} />;
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Resultados" className="outline-none">
      <Container>
        <div className="pt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold break-words">
              {title}
              {properties && ` · ${properties.length} ${properties.length === 1 ? "alojamiento" : "alojamientos"}`}
            </h1>
            {criteria.length > 0 && (
              <ul aria-label="Filtros aplicados" className="mt-2 flex flex-wrap gap-2 text-sm text-gray-700">
                {criteria.map((text) => (
                  <li key={text} className="rounded-full border border-gray-300 px-3 py-1">{text}</li>
                ))}
              </ul>
            )}
          </div>
          <ButtonLink to="/">Quitar filtros</ButtonLink>
        </div>
        {renderContent()}
      </Container>
    </section>
  );
};

/**
 * Pantalla de resultados de las tres rutas /filtered-*.
 * `title`: qué se buscó · `criteria`: el resto de los filtros, en texto · `matches`: si una propiedad cumple.
 * La `key` vuelve a cargar en cada búsqueda, sin mostrar un instante la anterior con el título nuevo.
 */
export const SearchResults = (props) => <Results key={useLocation().key} {...props} />;
