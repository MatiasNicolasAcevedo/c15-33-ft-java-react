import { useCallback, useEffect, useRef, useState } from "react";
import { ButtonLink, Container, EmptyState, LoadError, LoadingState } from "../../shared";
import { DeletePropertyDialog, PropertiesUser } from "../";
import { useAuth } from "../../../context/authContext";
import { focusNotice } from "../../../hooks/focusNotice";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { useTitle } from "../../../hooks/useTitle";
import { getErrorMessage } from "../../../services/apiErrors";
import { getPropertiesByUserId } from "../../../services/apiRequests";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
};

const OwnerProperties = ({ userId }) => {
  const load = useCallback(() => getPropertiesByUserId(userId), [userId]);
  const { loading, error, data, reload } = useLoad(load);
  const [region, retry] = useRetryFocus(reload);
  const [toDelete, setToDelete] = useState(null);
  const [deleted, setDeleted] = useState([]);
  const notice = useRef(null);

  // El botón que se usó para borrar ya no existe: sin esto el foco vuelve al principio de la página.
  const isLoaded = !loading && !error;
  useEffect(() => {
    if (isLoaded && deleted.length > 0) focusNotice(notice.current);
  }, [isLoaded, deleted]);

  const renderContent = () => {
    if (loading) return <LoadingState />;

    if (error) {
      return (
        <LoadError
          title={"No pudimos cargar tus propiedades"}
          message={getErrorMessage(error, errorMessages)}
          onRetry={retry}
        />
      );
    }

    const properties = data.filter(({ id }) => !deleted.some((property) => property.id === id));

    const handleDeleted = (property) => {
      setDeleted([...deleted, property]);
      setToDelete(null);
    };

    return (
      <>
        <p ref={notice} role="status" tabIndex={-1} className="scroll-mt-60 px-4 pt-4 text-center outline-none [overflow-wrap:anywhere]">
          {deleted.length > 0 && `Eliminaste «${deleted.at(-1).title}».`}
        </p>
        {properties.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16">
            <EmptyState
              title={"Propiedades"}
              subtitle={"No tenés ninguna propiedad publicada... ¡por ahora!"}
              showReset={false}
            />
            <ButtonLink to="/property-register">Publicar una propiedad</ButtonLink>
          </div>
        ) : (
          <Container>
            <PropertiesUser properties={properties} onDelete={setToDelete} />
          </Container>
        )}
        <DeletePropertyDialog property={toDelete} onClose={() => setToDelete(null)} onDeleted={handleDeleted} />
      </>
    );
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Tus propiedades" className="outline-none">
      {renderContent()}
    </section>
  );
}

export const PropertiesContainer = () => {
  useTitle("Tus propiedades");
  const { user, isRestoring } = useAuth();

  if (isRestoring) return <LoadingState />;

  if (!user) {
    return (
      <p role="status" className="mt-8 px-4 text-center">
        Iniciá sesión para ver tus propiedades.
      </p>
    );
  }

  return <OwnerProperties userId={user.id} />;
}
