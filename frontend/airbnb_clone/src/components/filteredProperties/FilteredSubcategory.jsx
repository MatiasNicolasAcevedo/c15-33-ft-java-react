import { useParams } from "react-router-dom";
import { useTitle } from "../../hooks/useTitle";
import { SUBCATEGORY_NAMES } from "../property/propertyOptions";
import { SearchResults } from "./SearchResults";

const FilteredSubcategory = () => {
    const { text } = useParams();
    useTitle(`Alojamientos: ${text}`);

    // Un ambiente desconocido no coincide con ninguna propiedad.
    const matches = (property) => SUBCATEGORY_NAMES[property.subCategory] === text;

    return <SearchResults title={text} criteria={[]} matches={matches} />;
};

export default FilteredSubcategory;
