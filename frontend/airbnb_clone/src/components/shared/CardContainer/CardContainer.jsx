import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Spinner } from "@material-tailwind/react";
import { Container, EmptyState, HostCardItem } from "..";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { getAllProperties } from "../../../services/apiRequests";

export const CardContainer = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError(false);

    const data = await getAllProperties();

    // getAllProperties no lanza: si la API falla, devuelve undefined.
    if (Array.isArray(data)) {
      setProperties(data);
    } else {
      setError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const [region, retry] = useRetryFocus(loadProperties);

  const renderContent = () => {
    if (loading) {
      return (
        <div className="grid items-center justify-center h-screen">
          <div role="status" className="flex flex-col items-center gap-2">
            <Spinner className="h-12 w-12" />
            <p>Cargando…</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="grid items-center justify-center h-screen">
          <div role="alert" className="flex flex-col items-center px-4">
            <EmptyState
              title={"No pudimos cargar los alojamientos"}
              subtitle={"Puede ser algo pasajero. Probá de nuevo en un momento."}
              showReset={false}
            />
            <Button variant="outlined" onClick={retry}>Reintentar</Button>
          </div>
        </div>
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
        <div 
            className="
              pt-6
              grid 
              grid-cols-1 
              sm:grid-cols-2 
              md:grid-cols-3 
              lg:grid-cols-4
              xl:grid-cols-5
              2xl:grid-cols-6
              gap-8
            "
          >
            {properties.map((propertie) => (
              <Link
                key={propertie.id}
                to={`/property-detail/${propertie.id}`}
              >
                <HostCardItem
                  title={propertie.title}
                  description={propertie.description}
                  location={propertie.location}                        
                  value={propertie.value}
                  imageIds={propertie.imageIds}
                />
              </Link>
            ))}
          </div>
      </Container>
    )
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Alojamientos" className="outline-none">
      {renderContent()}
    </section>
  );
}
