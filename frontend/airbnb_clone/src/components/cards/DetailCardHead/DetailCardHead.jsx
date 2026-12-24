import { placeText } from "../../countries/countryNames";

export const DetailCardHead = ({ title, city, country }) => (
  <div className="text-start">
    <h1 className="text-2xl font-bold break-words">{title}</h1>
    <p className="mt-2 font-light text-gray-700">
      {placeText({ city, country })}
    </p>
  </div>
);
