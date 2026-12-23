import { useLocation } from "react-router-dom";
import { useTitle } from "../../hooks/useTitle";
import { countryLabel, isSameCountry } from "../countries/countryNames";
import { SearchResults } from "./SearchResults";

const FilteredSearch = () => {
    const queryParams = new URLSearchParams(useLocation().search);

    const destination = countryLabel(queryParams.get('destination') ?? '');
    const adults = parseInt(queryParams.get('adults'), 10) || 1;
    const children = parseInt(queryParams.get('children'), 10) || 0;
    const rooms = parseInt(queryParams.get('rooms'), 10) || 1;
    const guests = adults + children;
    useTitle(destination ? `Alojamientos en ${destination}` : 'Alojamientos');

    const matches = ({ location, bedroom, bed }) =>
        (!destination || isSameCountry(location.country, destination)) && bedroom >= rooms && bed >= guests;

    const criteria = [
        `${guests} ${guests === 1 ? 'huésped' : 'huéspedes'}`,
        `${rooms} ${rooms === 1 ? 'dormitorio' : 'dormitorios'} o más`,
    ];

    return <SearchResults title={destination || 'Todos los países'} criteria={criteria} matches={matches} />;
};

export default FilteredSearch;
