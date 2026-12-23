import { Filters, SubcategoryButtons } from "../filters";
import { faCampground, faCity, faHouseChimney, faHouseFloodWater, faMountainCity, faSun, faUmbrellaBeach, faWarehouse, faWaterLadder } from "@fortawesome/free-solid-svg-icons";
import { SUBCATEGORY_NAMES } from "../property/propertyOptions";


export const NavBarFilters = () => {
    const filtersData = [
        { icon: faUmbrellaBeach, text: SUBCATEGORY_NAMES.BEACH },
        { icon: faHouseFloodWater, text: SUBCATEGORY_NAMES.LAKE },
        { icon: faMountainCity, text: SUBCATEGORY_NAMES.MOUNTAIN },
        { icon: faWarehouse, text: SUBCATEGORY_NAMES.COUNTRYSIDE },
        { icon: faWaterLadder, text: SUBCATEGORY_NAMES.SWIMMING_POOL },
        { icon: faCity, text: SUBCATEGORY_NAMES.URBAN },
        { icon: faSun, text: SUBCATEGORY_NAMES.TROPICAL },
        { icon: faHouseChimney, text: SUBCATEGORY_NAMES.CABIN },
        { icon: faCampground, text: SUBCATEGORY_NAMES.CAMPING }
    ];

    return (
        <div className="box-border py-3 px-8 flex justify-between items-center gap-4 border-2 w-full">
            <div className="border border-gray-300 rounded-lg text-md px-5 py-2 w-fit flex gap-8 overflow-auto min-w-11/12 text-gray-600">                
                {filtersData.map((filter, index) => (                    
                    <SubcategoryButtons  key={index} icon={filter.icon} text={filter.text}/>
                ))}   
            </div>
            <Filters />
        </div>
    );
};

