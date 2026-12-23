import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Spinner } from "@material-tailwind/react";
import { Container, EmptyState, HostCardItem } from "..";
import { useTitle } from "../../hooks/useTitle";
import { getAllProperties } from "../../services/apiRequests";


// "6+" es seis o más; el resto de las opciones pide la cantidad exacta.
const matchesCount = (count, selected) => {
    if (selected === 'cualquiera') return true;
    return selected.endsWith('+') ? count >= parseInt(selected) : count === Number(selected);
};

// Un valor ausente o mal formado en la URL no filtra.
const parseServices = (text) => {
    try {
        return JSON.parse(text) ?? {};
    } catch {
        return {};
    }
};

const FilteredFilters = () => {
    useTitle('Alojamientos filtrados');
    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);

    // Un filtro ausente o vacío no filtra.
    const minValue = queryParams.get('minValue') || 0;
    const maxValue = queryParams.get('maxValue') || Infinity;
    // ''.split(',') da [''], que no coincide con ninguna categoría.
    const selectedTypes = queryParams.get('propType')?.split(',').filter(Boolean) ?? [];
    const selectedRooms = queryParams.get('selectedRooms') || 'cualquiera';
    const selectedBeds = queryParams.get('selectedBeds') || 'cualquiera';
    const selectedBaths = queryParams.get('selectedBaths') || 'cualquiera';
    const checkboxes = parseServices(queryParams.get('services'));

    useEffect(() => {         
             
        const propertiesFetch = async () => {
            try {           
                const properties = await getAllProperties();                
                const filteredProperties = properties.filter(property => {                
                    const priceRange = property.value >= Number(minValue) && property.value <= Number(maxValue);                    
                    const propertyTypeSelected = selectedTypes.length === 0 || selectedTypes.includes(property.category);                    
                    const roomsMatch = matchesCount(property.bedroom, selectedRooms);
                    const bedsMatch = matchesCount(property.bed, selectedBeds);
                    const bathsMatch = matchesCount(property.bathroom, selectedBaths);
                                   
                    const servicesMatch = Object.keys(checkboxes).every(key => {
                        const lowercaseKey = key.toLowerCase();
                        return !checkboxes[key] || property.services.some(service => service.toLowerCase() === lowercaseKey);
                    });                         
                   
                    return priceRange && propertyTypeSelected && roomsMatch && bedsMatch && bathsMatch &&servicesMatch;
                });  
                    setProperties(filteredProperties);
                    setLoading(false);               
    
            } catch (error) {
                console.error('Error al obtener propiedades:', error);
                setLoading(false);          
            }            
        }
        propertiesFetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- comportamiento existente, ver Backlog
    }, [location.search]);
   
   
    if (properties.length === 0) {
      return (
        <div className="grid items-center justify-center h-screen">
          {
            loading
          ? 
            (<Spinner className="h-12 w-12" />)
          :
            (
              <EmptyState
                title={"Alojamientos"}
                subtitle={"No hay ningún alojamiento publicado... ¡por ahora!"}
                showReset={true}
              />
            )
        }
        </div>
      );
    }
  
    return (
      <Container>
        <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-8">
            {loading ? 
                  (<div className="grid items-center justify-center h-screen">
                      <Spinner className="h-12 w-12" /></div>)
                : 
                  (properties.map((propertie) => (
                        <Link   key={propertie.id}
                                to={`/property-detail/${propertie.id}`}>
                            <HostCardItem
                            title={propertie.title}
                            description={propertie.description}
                            location={propertie.location}                        
                            value={propertie.value}
                            imageIds={propertie.imageIds}/>
                        </Link>
                    )
                    )
                  )
            }
          </div>
      </Container>
    )
};

export default FilteredFilters;