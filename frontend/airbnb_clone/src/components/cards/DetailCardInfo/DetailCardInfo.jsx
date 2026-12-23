import { DetailCardCategory, DetailServices } from "../";

const count = (amount, singular, plural) => `${amount} ${amount === 1 ? singular : plural}`;

export const DetailCardInfo = ({
  description,
  hostName,
  bed,
  bedroom,
  bathroom,
  category,
  subCategory,
  active,
  services
}) => (
  <div className="col-span-4 flex flex-col gap-8">
    <div className="flex flex-col gap-2">
      <p className="text-xl font-semibold">Anfitrión: {hostName}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 font-light text-gray-700">
        <li>{count(bedroom, "dormitorio", "dormitorios")}</li>
        <li>{count(bed, "cama", "camas")}</li>
        <li>{count(bathroom, "baño", "baños")}</li>
      </ul>
    </div>

    <hr />
    <DetailCardCategory category={category} subCategory={subCategory} active={active} />
    <hr />
    <p className="text-lg font-light text-gray-700 break-words">{description}</p>
    <hr />
    <DetailServices services={services} />
  </div>
);
