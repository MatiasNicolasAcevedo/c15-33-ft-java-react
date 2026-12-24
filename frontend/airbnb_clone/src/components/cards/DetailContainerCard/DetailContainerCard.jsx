import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Container, EmptyState, LoadError, LoadingState } from "../../shared";
import { DetailCardHead, DetailCardInfo, DetailGallery } from "../";
import { ReservationCard } from "../../reservation";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { useTitle } from "../../../hooks/useTitle";
import { getErrorMessage } from "../../../services/apiErrors";
import { getProperty } from "../../../services/apiRequests";

/** Aviso al llegar desde el alta. Recibe el foco: el botón «Publicar» ya no existe. */
const CreatedNotice = ({ title, active }) => {
  const notice = useRef(null);
  useEffect(() => notice.current?.focus({ preventScroll: true }), []);

  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 rounded-lg bg-green-50 px-4 py-3">
      <p ref={notice} role="status" tabIndex={-1} className="text-green-900 outline-none [overflow-wrap:anywhere]">
        {active ? `Publicaste «${title}».` : `Guardamos «${title}» como inactiva: solo la ves vos.`}
      </p>
      <Link to="/properties" className="underline">Ver tus propiedades</Link>
    </div>
  );
};

export const DetailContainerCard = () => {

  const { id } = useParams();
  const load = useCallback(() => getProperty(id), [id]);
  const { loading, error, data: property, reload } = useLoad(load);
  useTitle(error?.status === 404 ? "Alojamiento no encontrado" : property?.title);

  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const [createdId] = useState(state?.justCreated && id);
  // El aviso del alta se muestra una vez: sin esto volvería a aparecer al recargar la página.
  useEffect(() => {
    if (state?.justCreated) navigate(pathname, { replace: true, state: null });
  }, [state, pathname, navigate]);

  const [region, retry] = useRetryFocus(reload);

  const renderContent = () => {
    if (loading) return <LoadingState />;

    if (error?.status === 404) {
      return (
        <div className="grid items-center justify-center h-screen px-4">
          <EmptyState
            title={"No encontramos este alojamiento"}
            subtitle={"Puede que ya no esté publicado o que el enlace esté incompleto."}
            showReset={true}
          />
        </div>
      );
    }

    if (error) {
      return (
        <LoadError
          title={"No pudimos cargar el alojamiento"}
          message={getErrorMessage(error)}
          onRetry={retry}
        />
      );
    }

    const { title, hostName, category, description, subCategory, value, active, imageIds, location, bedroom, bed, bathroom, services } = property;

    return (
      <Container>
        <div 
          className="
            max-w-screen-lg 
            mx-auto
          "
        >
          <div className="flex flex-col gap-6">
            {createdId === id && <CreatedNotice title={title} active={active} />}
            <DetailCardHead
              title={title}
              city={location.city}
              country={location.country}
            />
            <DetailGallery title={title} imageIds={imageIds} active={active} />
            <div 
              className="
                grid 
                grid-cols-1 
                md:grid-cols-7 
                md:gap-10 
                mt-6
              "
            >
              <DetailCardInfo
                hostName={hostName}
                bedroom={bedroom}
                bed={bed}
                bathroom={bathroom}
                description={description}

                category={category}
                subCategory={subCategory}
                active={active}
                services={services}
              />
              <div 
                className="
                  order-first 
                  mb-10 
                  md:order-last 
                  md:col-span-3
                "
              >
                <ReservationCard key={id} propertyId={property.id} value={value} maxGuests={bed} />
              </div>
            </div>
          </div>
        </div>
      </Container>
     );
  };

  return (
    <section ref={region} tabIndex={-1} aria-label="Alojamiento" className="outline-none">
      {renderContent()}
    </section>
  );
}
