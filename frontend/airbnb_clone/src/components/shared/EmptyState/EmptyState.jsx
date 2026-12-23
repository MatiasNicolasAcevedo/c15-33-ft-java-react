import { Heading } from "../../cards";
import { ButtonLink } from "../ButtonLink";

export const EmptyState = ({
    title = "Reservas",
    subtitle = "No tenes ningún viaje reservado... ¡por ahora!",
    showReset = true
  }) => {
  return (
    <div 
      className="
        mt-6
        flex 
        flex-col 
        gap-2 
        justify-center 
        items-center 
      "
    >
      <Heading
        center
        title={title}
        subtitle={subtitle}
      />
      <div className="w-48 mt-4">
        {showReset && (
            <div className="flex justify-center mt-4">
                <ButtonLink to="/">Empieza a buscar</ButtonLink>
            </div>
        )}
      </div>
    </div>
  )
}
