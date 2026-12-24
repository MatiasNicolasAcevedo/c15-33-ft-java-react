import { useLocation } from "react-router-dom";
import { useTitle } from "../../hooks/useTitle";
import { CATEGORY_NAMES, SERVICE_NAMES } from "../property/propertyOptions";
import { SearchResults } from "./SearchResults";

// "6+" es seis o más; el resto de las opciones pide la cantidad exacta.
const matchesCount = (count, selected) => {
    if (selected === 'cualquiera') return true;
    return selected.endsWith('+') ? count >= parseInt(selected) : count === Number(selected);
};

const countText = (selected, singular, plural) =>
    selected !== 'cualquiera' && `${selected} ${selected === '1' ? singular : plural}`;

// Un valor ausente o mal formado en la URL no filtra.
const parseServices = (text) => {
    try {
        const services = JSON.parse(text);
        return services instanceof Object && !Array.isArray(services) ? services : {};
    } catch {
        return {};
    }
};

const parsePrice = (text, noLimit) => (/^\d+(\.\d+)?$/.test(text) ? Number(text) : noLimit);

const FilteredFilters = () => {
    useTitle('Alojamientos filtrados');
    const queryParams = new URLSearchParams(useLocation().search);

    const minValue = parsePrice(queryParams.get('minValue'), 0);
    const maxValue = parsePrice(queryParams.get('maxValue'), Infinity);
    // ''.split(',') da [''], que no coincide con ninguna categoría.
    const types = queryParams.get('propType')?.split(',').filter(Boolean) ?? [];
    const rooms = queryParams.get('selectedRooms') || 'cualquiera';
    const beds = queryParams.get('selectedBeds') || 'cualquiera';
    const baths = queryParams.get('selectedBaths') || 'cualquiera';
    const checkboxes = parseServices(queryParams.get('services'));
    const services = Object.keys(checkboxes).filter((key) => checkboxes[key]).map((key) => key.toUpperCase());

    const matches = (property) =>
        property.value >= minValue && property.value <= maxValue
        && (types.length === 0 || types.includes(property.category))
        && matchesCount(property.bedroom, rooms)
        && matchesCount(property.bed, beds)
        && matchesCount(property.bathroom, baths)
        && services.every((service) => property.services.includes(service));

    const criteria = [
        minValue !== 0 && `Desde $${minValue}`,
        maxValue !== Infinity && `Hasta $${maxValue}`,
        countText(rooms, 'dormitorio', 'dormitorios'),
        countText(beds, 'cama', 'camas'),
        countText(baths, 'baño', 'baños'),
        ...services.map((service) => SERVICE_NAMES[service] ?? service),
    ].filter(Boolean);

    return (
        <SearchResults
            title={types.map((type) => CATEGORY_NAMES[type] ?? type).join(', ') || 'Todos los tipos'}
            criteria={criteria}
            matches={matches}
        />
    );
};

export default FilteredFilters;
