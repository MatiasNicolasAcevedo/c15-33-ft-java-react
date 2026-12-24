import { PropertyPhoto } from "../PropertyPhoto";

export const HostCardItem = ({title, location, value, imageIds, active}) => {
  // Las propiedades viejas pueden no tener ciudad.
  const place = [location.city, location.country].filter(Boolean).join(', ');

  return (
    <div
      className="col-span-1 cursor-pointer group"
    >
      <div className="flex flex-col gap-2 w-full">
        <div 
          className="
            aspect-square 
            w-full 
            relative 
            overflow-hidden 
            rounded-xl
            bg-gray-200
          "
        >
          {imageIds.length > 0 && <PropertyPhoto
            id={imageIds[0]}
            active={active}
            alt={`Foto de ${title}`}
            className="
              object-cover 
              h-full 
              w-full 
              group-hover:scale-110 
              transition"
          />}
          
          <div className="
            absolute
            top-3
            right-3
          ">
          </div>
        </div>

        <div className="font-semibold xl:text-sm md:text-base sm:text-lg truncate">
          { title}
        </div>

        {/* <div className="font-light text-gray-700 xl:text-sm md:text-base sm:text-lg truncate">
          {description}
        </div> */}

        <div className="font-light text-gray-700 xl:text-sm md:text-base sm:text-lg truncate">
          {place}
        </div>

        {/* <div className="font-light text-gray-700 xl:text-sm md:text-base sm:text-lg truncate">
          {reservationDate}
        </div> */}
        
        <div className="font-semibold xl:text-sm md:text-base sm:text-lg truncate">
          ${value} por noche
        </div>
      </div>
    </div>
  );
}