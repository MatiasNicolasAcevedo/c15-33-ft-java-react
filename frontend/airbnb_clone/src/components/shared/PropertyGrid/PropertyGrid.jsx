import { Link } from "react-router-dom";
import { HostCardItem } from "../HostCardItem";

/** Tarjetas del catálogo, cada una con su enlace al detalle. */
export const PropertyGrid = ({ properties }) => (
  <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-8">
    {properties.map(({ id, title, description, location, value, imageIds }) => (
      <Link key={id} to={`/property-detail/${id}`}>
        <HostCardItem
          title={title}
          description={description}
          location={location}
          value={value}
          imageIds={imageIds}
        />
      </Link>
    ))}
  </div>
);
