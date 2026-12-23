/** Textos en español de cada valor que devuelve la API. Única copia: la usan el detalle, los formularios y los filtros. */
export const CATEGORY_NAMES = {
    APARTMENT: "Departamento",
    HOUSE: "Casa",
    GUEST_HOUSE: "Casa de huéspedes",
    HOTEL: "Hotel",
};

export const SUBCATEGORY_NAMES = {
    BEACH: "Playa",
    LAKE: "Lago",
    MOUNTAIN: "Montaña",
    COUNTRYSIDE: "Campo",
    SWIMMING_POOL: "Pileta",
    URBAN: "Urbana",
    TROPICAL: "Tropical",
    CABIN: "Cabaña",
    CAMPING: "Camping",
};

export const SERVICE_NAMES = {
    WIFI: "Wi-Fi",
    KITCHEN: "Cocina",
    WASHING_MACHINE: "Lavarropas",
    AIR_CONDITIONER: "Aire acondicionado",
    HEATING: "Calefacción",
    SWIMMING_POOL: "Pileta",
    PARKING_LOT: "Estacionamiento",
    CRADLE: "Cuna",
    GRILL: "Parrilla",
    BREAKFAST: "Desayuno",
    SMOKING_ALLOWED: "Se puede fumar",
    PETS_ALLOWED: "Permite mascotas",
    EARLY_CANCELLATION: "Cancelación anticipada",
};

/** Opciones de los formularios. `value` va en minúsculas, como lo mandan a la API. */
const toOptions = (names) => Object.entries(names).map(([key, name]) => ({ name, value: key.toLowerCase() }));

export const categories = toOptions(CATEGORY_NAMES);
export const subcategories = toOptions(SUBCATEGORY_NAMES);
export const services = toOptions(SERVICE_NAMES);
