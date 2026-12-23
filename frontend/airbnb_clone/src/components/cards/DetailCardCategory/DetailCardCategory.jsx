import { CATEGORY_NAMES, SUBCATEGORY_NAMES } from "../../property/propertyOptions";

export const DetailCardCategory = ({ category, subCategory, active }) => (
  <div className="flex flex-wrap items-center gap-2 text-gray-700">
    <span className="rounded-full bg-gray-100 px-4 py-1">{CATEGORY_NAMES[category]}</span>
    {/* La API permite propiedades sin ambiente. */}
    {subCategory && <span className="rounded-full bg-gray-100 px-4 py-1">{SUBCATEGORY_NAMES[subCategory]}</span>}
    {!active && <span className="rounded-full bg-red-50 px-4 py-1 font-semibold text-red-900">No disponible</span>}
  </div>
);
