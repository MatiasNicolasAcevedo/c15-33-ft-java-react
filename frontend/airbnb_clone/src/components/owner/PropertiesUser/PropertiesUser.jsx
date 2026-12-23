import { PropertieCard } from "../../cards";
import { ButtonLink } from "../../shared";

export const PropertiesUser = ({ properties, onDelete }) => {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
        <h1 className="text-2xl font-bold">Propiedades</h1>
        <ButtonLink to="/property-register">Publicar una propiedad</ButtonLink>
      </div>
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
          gap-8"
      >
        {properties.map((property) => (
          <PropertieCard
            key={property.id}
            id={property.id}
            title={property.title}
            location={property.location}
            value={property.value}
            imageIds={property.imageIds}
            active={property.active}
            onDelete={() => onDelete(property)}
          />
        ))}
      </div>
    </>
  )
}
