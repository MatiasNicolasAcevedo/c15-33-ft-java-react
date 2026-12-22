import { Heading, PropertieCard } from "../../cards";

export const PropertiesUser = ({ properties, onDelete }) => {
  return (
    <>
      <Heading
        title="Propiedades"
        subtitle="Lista de tus propiedades"
      />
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
            onDelete={() => onDelete(property)}
          />
        ))}
      </div>
    </>
  )
}
