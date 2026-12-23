import { Button } from "@material-tailwind/react";
import { Link } from "react-router-dom";
import { HostCardItem } from "../../shared";

export const PropertieCard = ({ id, title, location, value, imageIds, onDelete }) => {
  return (
    <div className="flex flex-col gap-4 w-full">
      <Link to={`/property-detail/${id}`}>
        <HostCardItem title={title} location={location} value={value} imageIds={imageIds} />
      </Link>

      <Link
        to={`/properties-form/${id}`}
        aria-label={`Editar ${title}`}
        className="rounded-lg border border-gray-900 py-3 text-center text-xs font-bold uppercase text-gray-900 hover:opacity-75"
      >
        Editar
      </Link>

      <Button onClick={onDelete} color="pink" variant="gradient" type="button" aria-label={`Eliminar ${title}`}>
        Eliminar
      </Button>
    </div>
  )
}
