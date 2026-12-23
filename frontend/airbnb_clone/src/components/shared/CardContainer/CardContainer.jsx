import { Container, EmptyState, LoadError, LoadingState, PropertyGrid } from "..";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { getErrorMessage } from "../../../services/apiErrors";
import { getAllProperties } from "../../../services/apiRequests";

export const CardContainer = () => {
  const { loading, error, data: properties, reload } = useLoad(getAllProperties);
  const [region, retry] = useRetryFocus(reload);

  const renderContent = () => {
    if (loading) return <LoadingState />;

    if (error) {
      return (
        <LoadError
          title={"No pudimos cargar los alojamientos"}
          message={getErrorMessage(error)}
          onRetry={retry}
        />
      );
    }

    if (properties.length === 0) {
      return (
        <div className="grid items-center justify-center h-screen">
          <EmptyState
            title={"Alojamientos"}
            subtitle={"No hay ningún alojamiento publicado... ¡por ahora!"}
            showReset={true}
          />
        </div>
      );
    }

    return (
      <Container>
        <PropertyGrid properties={properties} />
      </Container>
    );
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Alojamientos" className="outline-none">
      {renderContent()}
    </section>
  );
}
