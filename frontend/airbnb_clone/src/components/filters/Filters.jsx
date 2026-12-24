import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faFilter, faHotel, faHouse, faWarehouse } from "@fortawesome/free-solid-svg-icons";
import {
    Button,
    Dialog,
    DialogHeader,
    DialogBody,
    DialogFooter,    
    Input,
    Radio,
    Checkbox,
  } from "@material-tailwind/react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CATEGORY_NAMES, SERVICE_NAMES } from "../property/propertyOptions";

const categoryIcons = {
    APARTMENT: faBuilding,
    HOUSE: faHouse,
    GUEST_HOUSE: faWarehouse,
    HOTEL: faHotel,
};

// Tope de las barras de precio. En los campos se puede escribir más.
const SLIDER_MAX = 1000;

const cleanPrice = (text) => text.replace(/[^\d.,]/g, '').replace(/^0+(?=\d)/, '');

/** «99,90» y «99.90» son 99.9; «1.500», 1500: solo una o dos cifras finales son centavos. Sin cifras, ''. */
const parsePrice = (text) => {
    const [, whole, cents = ''] = text.match(/^(.*?)(?:[.,](\d{1,2}))?$/);
    const digits = whole.replace(/\D/g, '');
    return digits || cents ? Number(`${digits || 0}.${cents || 0}`) : '';
};

export const Filters = () => {    
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();    
    
    const handleOpen = () => {
        setOpen(!open)        
    };

    const clearFilters = () => {
        setMinValue('0'), 
        setMaxValue(''),
        setSelectedTypes([]),
        setSelectedRooms('cualquiera'),
        setSelectedBeds('cualquiera'),
        setSelectedBaths('cualquiera'),
        handleClearCheckboxes()
    }    

    // Precios, como texto: así se pueden borrar y escribir de a una cifra. Un máximo vacío es sin tope.
    const [minValue, setMinValue] = useState('0');
    const [maxValue, setMaxValue] = useState('');

    const handleMinChange = (event) => setMinValue(cleanPrice(event.target.value));
    const handleMaxChange = (event) => setMaxValue(cleanPrice(event.target.value));
    const handleMaxSlide = ({ target }) => setMaxValue(Number(target.value) === SLIDER_MAX ? '' : target.value);
    
    //Property Types Buttons
    const [selectedTypes, setSelectedTypes] = useState([]);

    const handleTypeSelection = (type) => {
        const updatedSelection = [...selectedTypes]; 
        
        if (updatedSelection.includes(type)) {
        updatedSelection.splice(updatedSelection.indexOf(type), 1); 
        } else {
        updatedSelection.push(type); 
        }
        setSelectedTypes(updatedSelection); 
    };

    const isButtonSelected = (type) => {
        return selectedTypes.includes(type);
    };

    const getButtonClassName = (type) => {
        return `flex flex-col gap-4 items-center justify-center w-32 h-24 
        ${isButtonSelected(type) ? 'bg-red-300' : ''}`;
    };

    //Radio Buttons
    const [selectedRooms, setSelectedRooms] = useState('cualquiera');
    const [selectedBeds, setSelectedBeds] = useState('cualquiera');
    const [selectedBaths, setSelectedBaths] = useState('cualquiera'); 

    const handleRoomSelection = (value) => {
        setSelectedRooms(value);
    };

    const handleBedSelection = (value) => {
        setSelectedBeds(value);
    };

    const handleBathSelection = (value) => {
        setSelectedBaths(value);
    }; 

    //Checkbox
    const [checkboxes, setCheckboxes] = useState(
        Object.fromEntries(Object.keys(SERVICE_NAMES).map((key) => [key, false]))
    );
    
    const handleCheckboxChange = (e) => {
        const checkboxId = e.target.id;
        setCheckboxes({
          ...checkboxes,
          [checkboxId]: !checkboxes[checkboxId],
        });
    };

    const handleClearCheckboxes = () => {
        const clearedCheckboxes = Object.fromEntries(
          Object.keys(checkboxes).map((key) => [key, false])
        );
        setCheckboxes(clearedCheckboxes);
    };
    
      
    // En la home no hay filtros: al volver ahí («Quitar filtros», el logo) se olvida lo elegido.
    const { pathname } = useLocation();
    const [lastPathname, setLastPathname] = useState(pathname);
    if (pathname !== lastPathname) {
        setLastPathname(pathname);
        if (pathname === '/') clearFilters();
    }

    //Filters Submit Button
    const handleFilters = () => {            
        
        const searchParams = new URLSearchParams();  
          
        // Si quedaron al revés, se dan vuelta.
        const from = parsePrice(minValue) || 0;
        const to = parsePrice(maxValue);
        const isReversed = to !== '' && to < from;
        const [min, max] = isReversed ? [to, from] : [from, to];
        setMinValue(String(min));
        setMaxValue(String(max));
        searchParams.set('minValue', min);
        if (max !== '') searchParams.set('maxValue', max);
        searchParams.set('propType', selectedTypes);
        searchParams.set('selectedRooms', selectedRooms);
        searchParams.set('selectedBeds', selectedBeds);
        searchParams.set('selectedBaths', selectedBaths);
        searchParams.set('services', JSON.stringify(checkboxes)); 
          
        navigate(`/filtered-filters?${searchParams.toString()}`);
        handleOpen();
    };
  

    return (
        <>
            <Button onClick={handleOpen} variant="outlined"  className="shrink-0 px-4 md:w-32 h-16 text-xs sm:text-sm flex flex-col md:flex-row items-center justify-center gap-2">
                <FontAwesomeIcon icon={faFilter}/>
                Filtrar
            </Button>
            <Dialog open={open} handler={handleOpen} size="lg" aria-label="Filtros">
                <DialogHeader className="pl-10">Filtros</DialogHeader>
                <DialogBody className="text-black max-h-96 overflow-y-auto px-3 md:px-10">
                    <section className="flex flex-col gap-4">
                        <h2 className="text-lg font-bold">Rango Precios (Por Noche)</h2>
                        <div className="pb-1 px-6">
                            <label htmlFor="minRange" className="text-sm">Valor Mínimo</label>                        
                            <input type="range"  id="minRange" min={0} max={SLIDER_MAX} value={parsePrice(minValue) || 0} onChange={handleMinChange} className="appearance-none bg-red-300 h-2 w-full rounded-md outline-none"/>
                            <label htmlFor="maxRange" className="text-sm">Valor Máximo{maxValue === '' && ' (sin tope)'}</label>
                            <input type="range"  id="maxRange" min={0} max={SLIDER_MAX} value={parsePrice(maxValue) === '' ? SLIDER_MAX : parsePrice(maxValue)} onChange={handleMaxSlide} className="appearance-none bg-red-300 h-2 w-full rounded-md outline-none"/>
                        </div>                        
                        <div className="flex flex-col gap-2 md:flex-row md:gap-4 px-4">
                            <Input id="minPrice" labelProps={{ htmlFor: "minPrice" }} label="$ Mínimo" inputMode="decimal" maxLength={14} value={minValue} onChange={handleMinChange}/>
                            _
                            <Input id="maxPrice" labelProps={{ htmlFor: "maxPrice" }} label="$ Máximo" inputMode="decimal" maxLength={14} value={maxValue} onChange={handleMaxChange}/>
                        </div>                       
                    </section>
                    <section className="mt-10">
                        <h2 className="text-lg font-bold pb-2">Tipo de Propiedad</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 justify-items-center">
                            {Object.entries(CATEGORY_NAMES).map(([type, name]) => (
                                <Button key={type} variant="outlined" aria-pressed={isButtonSelected(type)} className={getButtonClassName(type)} onClick={() => handleTypeSelection(type)}>
                                    <FontAwesomeIcon icon={categoryIcons[type]} size="xl"/>{name}
                                </Button>
                            ))}
                        </div>
                    </section>
                    <section className="mt-10">
                        <h2 className="text-lg font-bold pb-2">Habitaciones y Camas</h2>
                        <div className="px-4 md:px-8">
                            <h3>Dormitorios</h3>
                            <div role="radiogroup" aria-label="Dormitorios" className="flex flex-wrap gap-2 md:gap-4">
                                <Radio name="rooms" label="Cualquiera" ripple={true} checked={selectedRooms === 'cualquiera'} onChange={() => handleRoomSelection('cualquiera')}/>
                                <Radio name="rooms" label="1" ripple={true} checked={selectedRooms === '1'} onChange={() => handleRoomSelection('1')}/>
                                <Radio name="rooms" label="2" ripple={true} checked={selectedRooms === '2'} onChange={() => handleRoomSelection('2')}/>
                                <Radio name="rooms" label="3" ripple={true} checked={selectedRooms === '3'} onChange={() => handleRoomSelection('3')}/>
                                <Radio name="rooms" label="4" ripple={true} checked={selectedRooms === '4'} onChange={() => handleRoomSelection('4')}/>
                                <Radio name="rooms" label="5" ripple={true} checked={selectedRooms === '5'} onChange={() => handleRoomSelection('5')}/>
                                <Radio name="rooms" label="6+" ripple={true} checked={selectedRooms === '6+'} onChange={() => handleRoomSelection('6+')}/> 
                            </div>                          
                        </div>
                        <div className="px-4 md:px-8">
                            <h3>Camas</h3>
                            <div role="radiogroup" aria-label="Camas" className="flex flex-wrap gap-2 md:gap-4">
                                <Radio name="beds" label="Cualquiera" ripple={true} checked={selectedBeds === 'cualquiera'} onChange={() => handleBedSelection('cualquiera')} />
                                <Radio name="beds" label="1" ripple={true} checked={selectedBeds === '1'} onChange={() => handleBedSelection('1')} />
                                <Radio name="beds" label="2" ripple={true} checked={selectedBeds === '2'} onChange={() => handleBedSelection('2')}/>
                                <Radio name="beds" label="3" ripple={true} checked={selectedBeds === '3'} onChange={() => handleBedSelection('3')}/>
                                <Radio name="beds" label="4" ripple={true} checked={selectedBeds === '4'} onChange={() => handleBedSelection('4')}/>
                                <Radio name="beds" label="5" ripple={true} checked={selectedBeds === '5'} onChange={() => handleBedSelection('5')}/>
                                <Radio name="beds" label="6+" ripple={true} checked={selectedBeds === '6+'} onChange={() => handleBedSelection('6+')}/>
                            </div>  
                        </div>
                        <div className="px-4 md:px-8">
                            <h3>Baños</h3>
                            <div role="radiogroup" aria-label="Baños" className="flex flex-wrap gap-2 md:gap-4">
                                <Radio name="baths" label="Cualquiera" ripple={true} checked={selectedBaths === 'cualquiera'} onChange={() => handleBathSelection('cualquiera')}/>
                                <Radio name="baths" label="1" ripple={true} checked={selectedBaths === '1'} onChange={() => handleBathSelection('1')}/>
                                <Radio name="baths" label="2" ripple={true} checked={selectedBaths === '2'} onChange={() => handleBathSelection('2')}/>
                                <Radio name="baths" label="3" ripple={true} checked={selectedBaths === '3'} onChange={() => handleBathSelection('3')}/>
                                <Radio name="baths" label="4" ripple={true} checked={selectedBaths === '4'} onChange={() => handleBathSelection('4')}/>
                                <Radio name="baths" label="5" ripple={true} checked={selectedBaths === '5'} onChange={() => handleBathSelection('5')}/>
                                <Radio name="baths" label="6+" ripple={true} checked={selectedBaths === '6+'} onChange={() => handleBathSelection('6+')}/>
                            </div>                            
                        </div>                        
                    </section>
                    <section className="mt-10">
                        <h2 className="text-lg font-bold pb-2">Servicios</h2> 
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
                            {Object.entries(SERVICE_NAMES).map(([key, name]) => (
                                <Checkbox key={key} id={key} label={name} ripple={true} checked={checkboxes[key]} onChange={handleCheckboxChange}/>
                            ))}
                        </div>                                       
                    </section>
                </DialogBody>
                <DialogFooter className="flex justify-between">
                    <Button variant="text" color="blue-gray" onClick={clearFilters}>
                        <span>Borrar Filtros</span>
                    </Button>
                    <div>
                        <Button variant="text" color="red" onClick={handleOpen} className="mr-1"
                        >
                            <span>Cerrar</span>
                        </Button>
                        <Button color="red" onClick={handleFilters}>
                            <span>Filtrar</span>
                        </Button>
                    </div>
                </DialogFooter>
            </Dialog>
        </>
    )
};

