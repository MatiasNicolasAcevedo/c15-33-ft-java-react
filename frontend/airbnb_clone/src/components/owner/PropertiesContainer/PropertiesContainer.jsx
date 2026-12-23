import { useCallback } from "react";
import { Container, EmptyState, LoadError, LoadingState } from "../../shared";
import { PropertiesUser } from "../";
import { useAuth } from "../../../context/authContext";
import { useLoad } from "../../../hooks/useLoad";
import { getErrorMessage } from "../../../services/apiErrors";
import { getPropertiesByUserId } from "../../../services/apiRequests";

const errorMessages = {
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
};

const OwnerProperties = ({ userId }) => {
  const load = useCallback(() => getPropertiesByUserId(userId), [userId]);
  const { loading, error, data: properties, reload } = useLoad(load);

  if (loading) return <LoadingState />;

  if (error) {
    return (
      <LoadError
        title={"No pudimos cargar tus propiedades"}
        message={getErrorMessage(error, errorMessages)}
        onRetry={reload}
      />
    );
  }

  if (properties.length === 0) {
    return (
      <div className="grid items-center justify-center h-screen">
        <EmptyState
          title={"Propiedades"}
          subtitle={"No tenés ninguna propiedad publicada... ¡por ahora!"}
          showReset={true}
        />
      </div>
    );
  }

  return (
    <Container>
      <PropertiesUser properties={properties} />
    </Container>
  );
}

export const PropertiesContainer = () => {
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
