import { useCallback } from "react";
import { useParams } from "react-router-dom";
import { Container, EmptyState, LoadError, LoadingState } from "../../shared";
import { DetailCardHead, DetailCardInfo, DetailCardReservation } from "../";
import { useLoad } from "../../../hooks/useLoad";
import { useRetryFocus } from "../../../hooks/useRetryFocus";
import { getErrorMessage } from "../../../services/apiErrors";
import { getProperty } from "../../../services/apiRequests";
import { API_URL } from "../../../services/config";

export const DetailContainerCard = () => {

  const { id } = useParams();
  const load = useCallback(() => getProperty(id), [id]);
  const { loading, error, data: property, reload } = useLoad(load);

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

    const { title, hostName, category, description, subCategory, value, active, imageIds, location, bedroom, bed, bathroom } = property;

    let totalPrice = value;

    return (
      <Container>
        <div 
          className="
            max-w-screen-lg 
            mx-auto
          "
        >
          <div className="flex flex-col gap-6">
            <DetailCardHead
              title={title}
              country={location.country}
              image={imageIds.length > 0 ? `${API_URL}/img/${imageIds[0]}` : undefined}
            />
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
              />
              <div 
                className="
                  order-first 
                  mb-10 
                  md:order-last 
                  md:col-span-3
                "
              >
                <DetailCardReservation
                  id={id}
                  value={value}
                  totalPrice={totalPrice}
                />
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
