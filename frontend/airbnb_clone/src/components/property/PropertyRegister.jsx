import { Button, Checkbox, Dialog, DialogBody, DialogFooter, DialogHeader, Input, Textarea, Typography } from "@material-tailwind/react";
import { useState } from "react";
import { CountriesSelect } from '../countries/CountryList'
import { submitProperty } from "../../services/apiRequests.jsx";
import { getErrorMessage } from "../../services/apiErrors";
import { useAuth } from "../../context/authContext";
import { ButtonLink, SelectField } from "../shared";

const SUBMIT_ERRORS = {
    400: "Falta completar algún dato o hay uno inválido. Revisá título, descripción, fotos, precio, país, categoría, subcategoría, baños, camas y dormitorios.",
    401: "Tu sesión venció. Iniciá sesión de nuevo y volvé a enviar el formulario.",
    403: "Para publicar una propiedad necesitás una cuenta de propietario.",
    413: "Las fotos pesan demasiado. Probá con menos fotos o con archivos más livianos.",
};

const categories = [
    {
        name: "Departamento",
        value: "apartment"
    },
    {
        name: "Casa",
        value: "house"
    },
    {
        name: "Casa Huéspedes",
        value: "guest_house"
    },
    {
        name: "Hotel",
        value: "hotel"
    }
];

const subcategories = [
    {
        name: "Playa",
        value: "beach"
    },
    {
        name: "Lago",
        value: "lake"
    },
    {
        name: "Montaña",
        value: "mountain"
    },
    {
        name: "Campo",
        value: "countryside"
    },
    {
        name: "Pileta",
        value: "swimming_pool"
    },
    {
        name: "Urbana",
        value: "urban"
    },
    {
        name: "Tropical",
        value: "tropical"
    },
    {
        name: "Cabaña",
        value: "cabin"
    },
    {
        name: "Camping",
        value: "camping"
    }
];

const quantity = ["1", "2", "3", "4", "5", "6+"];

const services = [
    {text: "Wi-Fi", value: "wifi" },
    {text: "Cocina", value: "kitchen" },
    {text: "Lavarropas", value: "washing_machine" },
    {text: "Aire Acondicionado", value: "air_conditioner" },
    {text: "Calefacción", value: "heating" },
    {text: "Pileta", value: "swimming_pool" },
    {text: "Estacionamiento", value: "parking_lot" },
    {text: "Cuna", value: "cradle" },
    {text: "Parilla", value: "grill" },
    {text: "Desayuno", value: "breakfast" },
    {text: "Se puede fumar", value: "smoking_allowed" },
    {text: "Permite mascotas", value: "pets_allowed" },
    {text: "Cancelación anticipada", value: "early_cancellation"}
];


const quantityOptions = quantity.map((name) => ({ name, value: name.charAt(0) }));

/** Etiqueta con el aspecto de los títulos de sección, asociada a su campo. */
const FieldLabel = ({ id, children }) => (
    <Typography as="label" variant="h5" htmlFor={id}>
        {children}
    </Typography>
);

export const PropertyRegister = () => {
    const [openDialog, setOpenDialog] = useState(false);
    const handleOpenDialog = () => setOpenDialog(!openDialog);


    const [propertyData, setPropertyData] = useState({
        title: null,
        description: null,
        images: [],
        value: null,
        country: null,
        city: "ciudad",
        category: null,
        subCategory: null,
        bathroom: null,
        bed: null,
        bedroom: null,
        serviceTypes: [],
        active: 'true',
    })


    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setPropertyData((prevData) => ({
          ...prevData,
          [name]: value,
        }));
    };

    const handleSelectChange = (name, value) => {
        setPropertyData((prevData) => ({
            ...prevData,
            [name]: value,
        }));
    };

    const handleCheckboxChange = (value) => {
        setPropertyData((prevData) => {
          let updatedServices;
          
          if (prevData.serviceTypes.includes(value)) {
            updatedServices = prevData.serviceTypes.filter((service) => service !== value);
          } else {
            updatedServices = [...prevData.serviceTypes, value];
          }
      
          return {
            ...prevData,
            serviceTypes: updatedServices,
          };
        });
    };


    const handleFileChange = (event) => {
        const fileList = event.target.files;
        const imageArray = Array.from(fileList).map((file) => ({
          file,
          previewURL: URL.createObjectURL(file),
        }));
    
        setPropertyData((prevData) => ({
          ...prevData,
          // Reemplaza la selección anterior: el selector de archivos muestra solo la última.
          images: imageArray,
        }));
    };


    const { logoutUser } = useAuth();
    const [isSending, setIsSending] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const sendPropertyInfo = async () => {
        if (isSending) return
        setIsSending(true)
        setErrorMessage('')
        try {
            await submitProperty(propertyData)
            setOpenDialog(true)
        } catch (error) {
            if (error.status === 401) logoutUser()
            setErrorMessage(getErrorMessage(error, SUBMIT_ERRORS))
        } finally {
            setIsSending(false)
        }
    }


    return (
        <div className="flex flex-col items-center mb-8 px-4 sm:px-14">
            <Typography variant="h3" className="text-center my-8">
                Información de la propiedad
            </Typography>
            <div className="flex md:w-5/12 w-full flex-col justify-center gap-6">
    
                <div className="flex flex-col gap-2">
                    <FieldLabel id="property-title">Título</FieldLabel>
                    <Typography id="property-title-help" color="gray" variant="small">
                        Escribí un título llamativo. Por este nombre será llamada tu propiedad.
                    </Typography>
                    <Input id="property-title" aria-describedby="property-title-help" name="title" maxLength="100" onChange={handleInputChange} />
                </div>
    
                <div className="flex flex-col gap-2">
                    <FieldLabel id="property-description">Descripción</FieldLabel>
                    <Typography id="property-description-help" color="gray" variant="small">
                        Describí lo mejor posible tu propiedad para atraer más clientes.
                    </Typography>
                    <Textarea id="property-description" aria-describedby="property-description-help" name="description" size="md" maxLength="255" onChange={handleInputChange}/>
                </div>
    
                <div className="flex flex-col gap-2">
                    <FieldLabel id="property-images">Fotos</FieldLabel>
                    <Typography id="property-images-help" color="gray" variant="small">
                        Subí de 1 a 10 fotos de tu propiedad, en JPEG, PNG o WebP y de hasta 10 MB cada una.
                    </Typography>
                    <input
                        id="property-images" aria-describedby="property-images-help" name="images"
                        type="file"
                        multiple
                        accept=".jpg, .jpeg, .png, .webp"
                        onChange={handleFileChange}
                    />
                </div>
    
                <div className="flex flex-col gap-2">
                    <FieldLabel id="property-value">Precio</FieldLabel>
                    <Typography id="property-value-help" color="gray" variant="small">
                        Por noche en USD, mayor a 0 y hasta 1.000.000.
                    </Typography>
                    <div className="md:w-4/12 w-full">
                        <Input id="property-value" aria-describedby="property-value-help" name="value" type="number" onChange={handleInputChange}/>
                    </div>
                </div>
    
                <div className="flex flex-col gap-2 md:w-7/12 w-full">
                    <Typography variant="h5">
                        País
                    </Typography>
                    <Typography color="gray" variant="small">
                        Elegí el país donde está ubicada la propiedad
                    </Typography>
                    <CountriesSelect id="property-country" value={propertyData.country} onChange={(value) => handleSelectChange("country", value)}/>
                </div>
    
                <div className="flex flex-col gap-2 md:w-7/12 w-full">
                    <Typography variant="h5">
                        Categoría
                    </Typography>
                    <Typography color="gray" variant="small">
                        Seleccioná el tipo de alojamiento
                    </Typography>
                    <SelectField
                        id="property-category"
                        label="Categoría"
                        options={categories}
                        value={propertyData.category}
                        onChange={(value) => handleSelectChange("category", value)}
                    />
                    <SelectField
                        id="property-subCategory"
                        label="Subcategoría"
                        options={subcategories}
                        value={propertyData.subCategory}
                        onChange={(value) => handleSelectChange("subCategory", value)}
                    />
                </div>
    
                <div className="flex flex-col gap-2 md:w-7/12 w-full">
                    <Typography variant="h5">
                        Detalles
                    </Typography>
                    <Typography color="gray" variant="small">
                        Cantidad de baños (incluyendo toilette)
                    </Typography>
                    <SelectField
                        id="property-bathroom"
                        label="Baños"
                        options={quantityOptions}
                        value={propertyData.bathroom}
                        onChange={(value) => handleSelectChange("bathroom", value)}
                    />
                    <Typography color="gray" variant="small">
                        Cantidad de camas
                    </Typography>
                    <SelectField
                        id="property-bed"
                        label="Camas"
                        options={quantityOptions}
                        value={propertyData.bed}
                        onChange={(value) => handleSelectChange("bed", value)}
                    />
                    <Typography color="gray" variant="small">
                        Cantidad de dormitorios
                    </Typography>
                    <SelectField
                        id="property-bedroom"
                        label="Dormitorios"
                        options={quantityOptions}
                        value={propertyData.bedroom}
                        onChange={(value) => handleSelectChange("bedroom", value)}
                    />
                </div>
    
                <Typography id="property-services" variant="h4">
                    Servicios disponibles
                </Typography>
                <div role="group" aria-labelledby="property-services" className="flex flex-wrap">
                    {services.map((service, index) => (
                        <Checkbox
                        name={service.value}
                        key={index}
                        label={service.text} 
                        onChange={() => handleCheckboxChange(service.value)}
                        />
                    ))}
                </div>
                   
    
                {errorMessage && <Typography role="alert" variant="small" color="red" className="text-center">
                    {errorMessage}
                </Typography>}

                <div className="flex justify-center">
                    <Button className="mt-4" onClick={sendPropertyInfo} aria-disabled={isSending}>Enviar Formulario</Button>
                    <Dialog open={openDialog} handler={handleOpenDialog} aria-label="¡Propiedad Registrada!">
                            <DialogHeader>¡Propiedad Registrada!</DialogHeader>
                            <DialogBody>                              
                              <Typography variant="h6">Los datos fueron cargados con éxito.</Typography>                            
                            </DialogBody>
                            <DialogFooter>
                              <Button
                                variant="text"
                                color="red"
                                onClick={handleOpenDialog}
                                className="mr-1"
                              >
                                <span>Cerrar</span>
                              </Button>
                              <ButtonLink to="/" variant="green">Volver a Inicio</ButtonLink>
                            </DialogFooter>
                    </Dialog>
                </div>
            </div>
        </div>
    );
    
};
