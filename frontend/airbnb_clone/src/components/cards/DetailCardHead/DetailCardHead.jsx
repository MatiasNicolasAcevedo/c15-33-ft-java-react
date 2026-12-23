import { Heading } from "../";

export const DetailCardHead = ({image, title, country}) => {
  return ( 
    <>
      <Heading
        title={title}
        subtitle={country}
      />
      <div className="
        w-full
        h-[60vh]
        overflow-hidden
        rounded-xl
        bg-gray-200
        relative"
      >
        {image && <img
          className="h-full w-full object-cover object-center"
          src={image}
          alt={`Foto de ${title}`}
        />}
      </div>
    </>
  );
}
