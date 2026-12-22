import { useEffect, useRef, useState } from 'react'
import {
    Button,
    Dialog,
    Card,
    CardBody,
    CardFooter,
    Typography,
    Input,
    Checkbox,
    Switch,
  } from '@material-tailwind/react'

import { login, register } from "../../services/apiRequests.jsx"
import { getErrorMessage } from '../../services/apiErrors'

import passwordIcon from '../../assets/password_icon.svg'
import { CountriesSelect } from '../countries/CountryList'
import { useAuth } from '../../context/authContext.jsx'

const LOGIN_ERRORS = {
    400: 'Revisá los datos: el mail o la contraseña no son válidos.',
    401: 'El mail o la contraseña no son correctos.',
}

const REGISTER_ERRORS = {
    400: 'Revisá los datos: falta alguno o no es válido.',
    409: 'Ya existe una cuenta con ese mail. Iniciá sesión o usá otro.',
}

const Forms = ({openLogin, handleOpenLogin, openSignUp, handleOpenSignUp}) => {

    const {startSession} = useAuth()

    const [isSending, setIsSending] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')

    const switchRef = useRef()
    const [registerButtonPressed, setRegisterButtonPressed] = useState(false)

    const [countryValue, setCountryValue] = useState('')
    
    const [dataMissing, setDataMissing] = useState(false)
    const [invalidEmail, setInvalidEmail] = useState(false)
    const [invalidPassword, setInvalidPassword] = useState(false)
    const [invalidContact, setInvalidContact] = useState(false)
    const [showContactInput, setShowContactInput] = useState(false)
    const [showPassword, setShowPassword] = useState(true);
    const handleShowPassword = () => setShowPassword((cur) => !cur);
    
    const initialUserData = {
        username: '',
        password: '',
        firstname: '',
        lastname: '',
        country:'',
        role:'',
        contact: '',
    }
    const [userData, setUserData] = useState(initialUserData);

    const initialInputArray = (() => {
        const initialState = {};
        for (const key in initialUserData) {
            initialState[key] = false; 
        }
        return initialState;
    })();

    const [inputArray, setInputArray] = useState(initialInputArray);



    const handleInputChange = (event) => {
        const { name, value } = event.target;
        setUserData({
            ...userData,
            [name] : value
        })

        setInputArray({
            ...inputArray,
            [name]: value.trim() === '',
        });
        
        if(!dataMissing){
            return
        }

        for (const key in userData) {
            if (userData[key]==='' && key!=="role") {
                setDataMissing(true)
                return
            } else{
                setDataMissing(false)
            }
        }
    };


    useEffect(() => {
        
        
        setUserData({
            ...userData,
            ['country'] : countryValue
        })

        setInputArray({
            ...inputArray,
            ['country'] : countryValue === ''
        })

        if(!dataMissing){
            return
        }

        for (const key in userData) {
            if (userData[key]==='' && key!=="role") {
                setDataMissing(true)
                return
            } else{
                setDataMissing(false)
            }
        }



    // eslint-disable-next-line react-hooks/exhaustive-deps -- comportamiento existente, ver Backlog
    }, [countryValue])



    const handleLogInButton = (userData) => {
        if(userData.username !== '' && userData.password !== ''){
            sendLogin(userData)
        } else{
            showEmptyInput()
            setDataMissing(true)
        }
    }


    const handleRegisterButton = () => {



        if (!validateEmailFormat(userData.username)) {
            setInputArray(prevState => ({
                ...prevState,
                username: true,
            }));
            setInvalidEmail(true);
        } else {
            setInvalidEmail(false);
        }

        if(!validatePasswordFormat(userData.password)){
            setInputArray(prevState => ({
                ...prevState,
                password: true,
            }));
            setInvalidPassword(true);
        } else{
            setInvalidPassword(false);
        }

        if(!validateNumberFormat(userData.contact)){
            setInputArray(prevState => ({
                ...prevState,
                contact: true,
            }));
            setInvalidContact(true);
        } else {
            setInvalidContact(false)
        }

        for (const key in userData) {
            if(userData[key]==='' && key!=="role"){
                if(!switchRef.current.checked && key==="contact"){
                    setInvalidContact(false)
                    setUserData(prevState => ({
                        ...prevState,
                        contact: '',
                    }));
                    setDataMissing(false)
                } else {
                    showEmptyInput()
                    setDataMissing(true)
                    return

                }
            }
        }
        
        setRegisterButtonPressed(true)
        setUserData(prevData => ({
          ...prevData,
          role: switchRef.current.checked ? 'OWNER' : 'USER',
        }));

    }


    const handleSwitch = () => {
        if(!switchRef.current.checked){
            setInvalidContact(false)
        }
        setShowContactInput(prev => !prev)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps -- comportamiento existente, ver Backlog
    useEffect(() => {
        if (registerButtonPressed && !dataMissing && !invalidEmail && !invalidPassword && !invalidContact) {
      
            sendRegister(userData);
        }
        setRegisterButtonPressed(false)
    }), [registerButtonPressed]



    const resetData= () => {
        setInputArray(initialInputArray)
        setUserData(initialUserData)
        setDataMissing(false)
        setInvalidEmail(false)
        setInvalidPassword(false)
        setInvalidContact(false)
        setShowContactInput(false)
        setErrorMessage('')
    }

    const showEmptyInput = () => {
        const properties = Object.keys(inputArray);

        properties.forEach(property => {
            if (userData[property] === '') {
              setInputArray(prevState => ({
                ...prevState,
                [property]: true,
              }));
            }
            
        });
            
    }


    useEffect(() => {
    
        if(document.getElementsByClassName("password-icon")[0]){
        
          const icon = document.getElementsByClassName("password-icon")[0]
          
          icon.addEventListener("click", function(event){
            event.preventDefault()
            handleShowPassword()
          })
        }

        if(!openLogin && !openSignUp){
            resetData()
        }

        
    // eslint-disable-next-line react-hooks/exhaustive-deps -- comportamiento existente, ver Backlog
    }, [openLogin, openSignUp]);


    const validatePasswordFormat = (password) => {
        
        if (password.length < 8) {
            return false;
        }

        if (!/[A-Z]/.test(password)) {
            return false;
        }

        if (!/\d/.test(password)) {
            return false;
        }


        return true;
    }

    const validateEmailFormat = (email) => {
        const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regexEmail.test(email);
    }

    const validateNumberFormat = (number) => {
        const numberString = number.toString();
        return numberString.length >= 8;
    }
    


    // Mientras se espera la respuesta no se puede cerrar ni cambiar de diálogo.
    const toggleLogin = () => { if (!isSending) handleOpenLogin() }
    const toggleSignUp = () => { if (!isSending) handleOpenSignUp() }

    const sendLogin = async ({ username, password }) => {
        setIsSending(true)
        setErrorMessage('')
        try {
            await login({ username, password })
            await startSession()
            handleOpenLogin()
            resetData()
        } catch (error) {
            setErrorMessage(getErrorMessage(error, LOGIN_ERRORS))
        } finally {
            setIsSending(false)
        }
    }

    const sendRegister = async (userData) => {
        let isRegistered = false
        setIsSending(true)
        setErrorMessage('')
        try {
            await register(userData)
            isRegistered = true
            await startSession()
            handleOpenSignUp()
            resetData()
        } catch (error) {
            setErrorMessage(isRegistered
                ? 'Tu cuenta ya está creada, pero no pudimos iniciar la sesión. Probá con «Iniciar Sesión».'
                : getErrorMessage(error, REGISTER_ERRORS))
        } finally {
            setIsSending(false)
        }
    }

    const formError = errorMessage && (
        <Typography role="alert" variant="small" color="red" className="mb-3">
            {errorMessage}
        </Typography>
    )


    return(
        <>
            <Dialog 
                size="sm"
                open={openLogin}
                handler={toggleLogin}
                className="bg-transparent shadow-none">
                <Card className="mx-auto w-full max-w-[36rem]"> 
                <CardBody className="flex flex-col gap-4">
                    <Typography variant="h4" color="blue-gray">
                    Iniciar Sesión
                    </Typography>
                    <Typography
                    className="-mb-3 font-normal"
                    variant="paragraph"
                    color="gray">
                    Ingresa tu mail y contraseña para iniciar sesión
                    </Typography>
                    <div className="h-2">
                        <Typography className="" variant="small" color="red">
                        {dataMissing ? "* Completar todos los campos" : ""}
                        </Typography>
                    </div>
                    <Typography className="-mb-2" variant="h6">
                    Tu mail
                    </Typography>
                    <Input name="username" error={inputArray.username} color="indigo" label="Mail" size="lg"
                    onChange={(event) => {
                    handleInputChange(event);
                    }}/>
                    <Typography className="-mb-2" variant="h6">
                    Tu contraseña
                    </Typography>
                    <Input name="password" error={inputArray.password}  type={showPassword ? "password" : ""} color="indigo" label="Contraseña" size="lg" icon={<img className="password-icon" src={passwordIcon}/>} onChange={handleInputChange}/>
                    <div className="-ml-2.5 -mt-3">
                    <Checkbox label="Recordarme" />
                    </div>
                </CardBody>
                <CardFooter className="pt-0">
                    {formError}
                    <Button variant="gradient" onClick={() => {handleLogInButton(userData)}} disabled={isSending} fullWidth>
                    Iniciar sesión
                    </Button>
                    <Typography variant="small" className="mt-4 flex justify-center">
                    ¿No tenés una cuenta?                
                        <span 
                            className="hover-pointer ml-1 font-bold text-blue-gray-800" 
                            onClick={() => {
                                if (isSending) return
                                handleOpenLogin()
                                handleOpenSignUp()
                                resetData()                    
                        }}>Registrate</span>  
                    </Typography>
                </CardFooter>
                </Card>
            </Dialog>

            <Dialog
                size="sm"
                open={openSignUp}
                handler={toggleSignUp}
                className="bg-transparent shadow-none" >
                <Card className="mx-auto w-full max-w-[36rem]">
                <CardBody className="flex flex-col gap-3">
                    <Typography className='-mb-2' variant="h4" color="blue-gray">
                    Registrarse
                    </Typography>
                    <Typography
                    className="-mb-3 font-normal"
                    variant="paragraph"
                    color="gray">
                    Ingresa tu mail y contraseña para el registro
                    </Typography>
                    <div className="h-2 flex gap-3">
                        <Typography className="" variant="small" color="red">
                        {dataMissing ? "Existen campos incompletos" : ""}
                        </Typography>
                        <Typography className="" variant="small" color="red">
                        {invalidContact ? "* Número de contacto inválido" : ""}
                        </Typography>
                    </div>
                    <div className='flex gap-2 items-baseline'>
                        <Typography className="-mb-2" variant="h6">
                        Tu mail
                        </Typography>
                        <Typography className="" variant="small" color="red">
                        {invalidEmail ? "* Formato de mail inválido (ejemplo@ejemplo.com)" : ""}
                        </Typography>
                    </div>
                    <Input error={inputArray.username} name="username" color="indigo" label="Mail" size="lg" onChange={handleInputChange}/>
                    <div className='flex gap-2 items-baseline'>
                        <Typography className="-mb-2" variant="h6">
                        Tu contraseña
                        </Typography>
                        <Typography className="" variant="small" color="red">
                        {invalidPassword ? "* Mín. 8 caracteres, 1 mayúscula y 1 número" : ""}
                        </Typography>

                    </div>
                    <Input error={inputArray.password} name="password" type={showPassword ? "password" : ""} color="indigo" label="Contraseña" size="lg" icon={<img className="password-icon" src={passwordIcon}/>} onChange={handleInputChange}/>
                    <Typography className="-mb-2" variant="h6">
                    Apellido/s
                    </Typography>
                    <Input error={inputArray.lastname} name="lastname" color="indigo" label="Apellido/s" size="lg" onChange={handleInputChange}/>
                    <Typography className="-mb-2" variant="h6">
                    Nombre/s
                    </Typography>
                    <Input error={inputArray.firstname} name="firstname" color="indigo" label="Nombre/s" size="lg" onChange={handleInputChange}/>
                    <Typography className="-mb-2" variant="h6">
                    País
                    </Typography>
                    <CountriesSelect newError={inputArray.country} name="country" newValue={countryValue} setCountryValue={setCountryValue}/> 
                    <div className='-mb-3 flex justify-between w-full h-10'>
                        <Switch label="Soy propietario" inputRef={switchRef} onChange={handleSwitch}/>
                        {showContactInput && <div className='flex items-center gap-2'>
                            <Typography variant="h6">
                                Contacto:
                            </Typography>
                            <Input error={inputArray.contact} name="contact" color="indigo" type="number" label="Teléfono" size="lg" onChange={handleInputChange}/>
                        </div>}
                    
                    </div>
                </CardBody>
                <CardFooter className="pt-0">
                    {formError}
                    <Button variant="gradient" onClick={handleRegisterButton} disabled={isSending} fullWidth>
                    Registrarse
                    </Button>
                    <Typography variant="small" className="mt-2 -mb-2 flex justify-center">
                    ¿Ya tenés una cuenta?
                        <span 
                            className="hover-pointer ml-1 font-bold text-blue-gray-800" 
                            onClick={() => {
                                if (isSending) return
                                handleOpenSignUp()
                                handleOpenLogin()
                                resetData()}}
                        >Iniciar Sesión</span>                
                    </Typography>
                    
                </CardFooter>
                </Card>
            </Dialog>
        </>
    )
}

export default Forms;
