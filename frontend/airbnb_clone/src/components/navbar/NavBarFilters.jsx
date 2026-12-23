import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Filters, SubcategoryButtons } from "../filters";
import { faCampground, faChevronLeft, faChevronRight, faCity, faHouseChimney, faHouseFloodWater, faMountainCity, faSun, faUmbrellaBeach, faWarehouse, faWaterLadder } from "@fortawesome/free-solid-svg-icons";
import { SUBCATEGORY_NAMES } from "../property/propertyOptions";

const subcategories = [
    { icon: faUmbrellaBeach, text: SUBCATEGORY_NAMES.BEACH },
    { icon: faHouseFloodWater, text: SUBCATEGORY_NAMES.LAKE },
    { icon: faMountainCity, text: SUBCATEGORY_NAMES.MOUNTAIN },
    { icon: faWarehouse, text: SUBCATEGORY_NAMES.COUNTRYSIDE },
    { icon: faWaterLadder, text: SUBCATEGORY_NAMES.SWIMMING_POOL },
    { icon: faCity, text: SUBCATEGORY_NAMES.URBAN },
    { icon: faSun, text: SUBCATEGORY_NAMES.TROPICAL },
    { icon: faHouseChimney, text: SUBCATEGORY_NAMES.CABIN },
    { icon: faCampground, text: SUBCATEGORY_NAMES.CAMPING },
];

/** Flecha sobre el borde que tiene más ambientes. Con el teclado no hace falta: Tab ya desplaza la barra. */
const ScrollArrow = ({ side, onClick }) => (
    <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClick}
        className={`absolute inset-y-0 flex w-12 items-center from-white via-white/90 to-transparent text-gray-900 ${side === "left" ? "left-0 justify-start rounded-l-lg bg-gradient-to-r pl-2" : "right-0 justify-end rounded-r-lg bg-gradient-to-l pr-2"}`}
    >
        <FontAwesomeIcon icon={side === "left" ? faChevronLeft : faChevronRight} />
    </button>
);

export const NavBarFilters = () => {
    const { pathname } = useLocation();
    const bar = useRef(null);
    const [hidden, setHidden] = useState({ left: false, right: false });

    const updateHidden = () => {
        // Al cambiar de pantalla, el aviso de tamaño puede llegar cuando la barra ya no está.
        if (!bar.current) return;
        const { scrollLeft, clientWidth, scrollWidth } = bar.current;
        setHidden({ left: scrollLeft > 1, right: scrollLeft + clientWidth < scrollWidth - 1 });
    };

    useEffect(() => {
        const observer = new ResizeObserver(updateHidden);
        observer.observe(bar.current);
        return () => observer.disconnect();
    }, []);

    // En celular, el ambiente elegido puede quedar fuera de la vista al abrir su enlace.
    useEffect(() => {
        const active = bar.current.querySelector("[aria-current]");
        if (active) bar.current.scrollLeft = active.offsetLeft - (bar.current.clientWidth - active.offsetWidth) / 2;
    }, [pathname]);

    const scroll = (direction) =>
        bar.current.scrollBy({ left: direction * bar.current.clientWidth * 0.7, behavior: "smooth" });

    return (
        <div className="box-border py-3 px-4 sm:px-8 flex items-center gap-3 sm:gap-4 border-2 w-full">
            <nav aria-label="Ambientes" className="relative min-w-0 flex-1 rounded-lg border border-gray-300 text-gray-600">
                <div ref={bar} onScroll={updateHidden} className="relative flex justify-between gap-4 overflow-x-auto px-3 py-2 sm:gap-8 sm:px-5">
                    {subcategories.map(({ icon, text }) => (
                        <SubcategoryButtons key={text} icon={icon} text={text} />
                    ))}
                </div>
                {hidden.left && <ScrollArrow side="left" onClick={() => scroll(-1)} />}
                {hidden.right && <ScrollArrow side="right" onClick={() => scroll(1)} />}
            </nav>
            <Filters />
        </div>
    );
};
