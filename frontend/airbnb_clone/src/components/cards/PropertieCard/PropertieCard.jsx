import { Button } from "@material-tailwind/react";
import { Link } from "react-router-dom";
import { HostCardItem } from "../../shared";

export const PropertieCard = ({ id, title, location, value, imageIds, handleCancel }) => {
  return (
    <div className="flex flex-col gap-4 w-full">
      <Link to={`/property-detail/${id}`}>
        <HostCardItem title={title} location={location} value={value} imageIds={imageIds} />
      </Link>

      {/* Sin handleCancel no se ofrece borrar: lo conecta T-029. */}
      {handleCancel && (
        <Button onClick={() => handleCancel(id)} color="pink" variant="gradient" type="button">Eliminar</Button>
      )}
    </div>
  )
}
