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
import { FieldError as ApiFieldError } from '../shared/FieldError'
import { useAuth } from '../../context/authContext.jsx'
import { useInvalidFocus } from '../../hooks/useInvalidFocus'

const LOGIN_ERRORS = {
    400: 'Revisá los datos: el mail o la contraseña no son válidos.',
    401: 'El mail o la contraseña no son correctos.',
}

const REGISTER_ERRORS = {
    400: 'Revisá los datos: falta alguno o no es válido.',
    409: 'Ya existe una cuenta con ese mail. Iniciá sesión o usá otro.',
}

const NOT_REJECTED = { errors: {}, sent: {} }

/** Campo de texto con su etiqueta asociada; `describedBy` es el id del mensaje de error visible, si hay. */
const TextField = ({ id, label, error, describedBy, ...props }) => (
    <Input
        id={id}
        label={label}
        labelProps={{ htmlFor: id }}
        error={error}
        aria-invalid={error}
        aria-describedby={describedBy}
        color="indigo"
        size="lg"
        {...props}
    />
)

/** El botón va después del campo, y no en `icon`, para que Tab llegue primero al campo. */
const PasswordField = ({ isVisible, onToggle, ...props }) => (
    <div className="relative">
        <TextField type={isVisible ? 'text' : 'password'} className="!pr-10" {...props} />
        <button
            type="button"
            className="password-icon absolute right-2 top-1/2 -translate-y-1/2 p-1"
            aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onClick={onToggle}>
            <img src={passwordIcon} alt="" className="h-5 w-5" />
        </button>
    </div>
)

const FieldError = ({ id, children }) => (
    <Typography id={id} role="alert" variant="small" color="red">
        {children}
    </Typography>
)

const Forms = ({openLogin, handleOpenLogin, openSignUp, handleOpenSignUp}) => {

    const {startSession} = useAuth()

    const [isSending, setIsSending] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    // Último registro que rechazó la API: el motivo de cada campo y lo que se había mandado.
    const [rejected, setRejected] = useState(NOT_REJECTED)
    const signUpFormRef = useInvalidFocus(rejected.errors)

    const switchRef = useRef()
    const [registerButtonPressed, setRegisterButtonPressed] = useState(false)

    const [dataMissing, setDataMissing] = useState(false)
    const [invalidEmail, setInvalidEmail] = useState(false)
    const [invalidPassword, setInvalidPassword] = useState(false)
    const [invalidContact, setInvalidContact] = useState(false)
    const [showContactInput, setShowContactInput] = useState(false)
    const [showPassword, setShowPassword] = useState(false);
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
        const nextData = {
            ...userData,
            [name] : value
        }
        setUserData(nextData)

        setInputArray({
            ...inputArray,
            [name]: value.trim() === '',
        });
        
        if(!dataMissing){
            return
        }

        for (const key in nextData) {
            if (nextData[key]==='' && key!=="role") {
                setDataMissing(true)
                return
            } else{
                setDataMissing(false)
            }
        }
    };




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

        if(switchRef.current.checked && !validateNumberFormat(userData.contact)){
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
        setRejected(NOT_REJECTED)
        setShowPassword(false)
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
        return number.replace(/\D/g, '').length >= 8;
    }
    


    // Al abrir, el foco lo pone Dialog; con autoFocus no sabría a qué botón devolverlo al cerrar.
    // Al cambiar de formulario, el botón usado desaparece y hay que pasarlo a mano.
    const mailInput = useRef(null)
    const hasSwitched = useRef(false)
    useEffect(() => {
        if (hasSwitched.current) mailInput.current?.focus()
        hasSwitched.current = false
    }, [openSignUp])

    // Mientras se espera la respuesta no se puede cerrar ni cambiar de diálogo.
    const closeDialog = () => {
        if (isSending) return
        if (openLogin) handleOpenLogin()
        else handleOpenSignUp()
    }

    // Es un solo diálogo: con dos, al cerrarse uno devolvía el foco a la página, detrás del otro.
    const switchDialog = () => {
        if (isSending) return
        hasSwitched.current = true
        handleOpenLogin()
        handleOpenSignUp()
        resetData()
    }

    const handleSubmit = (event) => {
        event.preventDefault()
        if (isSending) return
        if (openLogin) handleLogInButton(userData)
        else handleRegisterButton()
    }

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
            // Si se escribió un teléfono y después se desmarcó «Soy propietario», no se manda un dato que no se ve.
            await register({ ...userData, contact: userData.role === 'OWNER' ? userData.contact : null })
            isRegistered = true
            await startSession()
            handleOpenSignUp()
            resetData()
        } catch (error) {
            setRejected({ errors: error.errors ?? {}, sent: userData })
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


    // Al corregir un campo se va su motivo, sin esperar otro envío.
    const getFieldError = (name) => userData[name] === rejected.sent[name] ? rejected.errors[name] : undefined
    const signUpProps = (name, visibleErrorId) => ({
        id: `signup-${name}`,
        name,
        error: inputArray[name] || Boolean(getFieldError(name)),
        describedBy: [visibleErrorId, getFieldError(name) && `signup-${name}-api-error`].filter(Boolean).join(' ') || undefined,
        onChange: handleInputChange,
    })
    const apiError = (name) => <ApiFieldError id={`signup-${name}-api-error`}>{getFieldError(name)}</ApiFieldError>

    const loginForm = (
        <form key="login" noValidate onSubmit={handleSubmit}>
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
                    {dataMissing && <FieldError>* Completar todos los campos</FieldError>}
                </div>
                <Typography as="p" className="-mb-2" variant="h6">
                Tu mail
                </Typography>
                <TextField id="login-username" name="username" label="Mail" autoComplete="username" inputRef={mailInput} error={inputArray.username} onChange={handleInputChange}/>
                <Typography as="p" className="-mb-2" variant="h6">
                Tu contraseña
                </Typography>
                <PasswordField id="login-password" name="password" label="Contraseña" autoComplete="current-password" error={inputArray.password} isVisible={showPassword} onToggle={handleShowPassword} onChange={handleInputChange}/>
                <div className="-ml-2.5 -mt-3">
                <Checkbox label="Recordarme" />
                </div>
            </CardBody>
            <CardFooter className="pt-0">
                {formError}
                <Button type="submit" variant="gradient" aria-disabled={isSending} fullWidth>
                Iniciar sesión
                </Button>
                <Typography variant="small" className="mt-4 flex justify-center">
                ¿No tenés una cuenta?
                    <button type="button" className="hover-pointer ml-1 font-bold text-blue-gray-800 underline" onClick={switchDialog}>Registrate</button>
                </Typography>
            </CardFooter>
        </form>
    )

    const signUpForm = (
        <form key="sign-up" ref={signUpFormRef} noValidate onSubmit={handleSubmit}>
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
                <div className="min-h-[0.5rem] flex flex-wrap gap-x-3">
                    {dataMissing && <FieldError>Existen campos incompletos</FieldError>}
                    {invalidContact && <FieldError id="contact-error">* Número de contacto inválido</FieldError>}
                </div>
                <div className='flex flex-wrap gap-x-2 items-baseline'>
                    <Typography as="p" className="-mb-2" variant="h6">
                    Tu mail
                    </Typography>
                    {invalidEmail && <FieldError id="username-error">* Formato de mail inválido (ejemplo@ejemplo.com)</FieldError>}
                </div>
                <div>
                    <TextField {...signUpProps('username', invalidEmail && 'username-error')} label="Mail" autoComplete="username" inputRef={mailInput}/>
                    {apiError('username')}
                </div>
                <div className='flex flex-wrap gap-x-2 items-baseline'>
                    <Typography as="p" className="-mb-2" variant="h6">
                    Tu contraseña
                    </Typography>
                    {invalidPassword && <FieldError id="password-error">* Mín. 8 caracteres, 1 mayúscula y 1 número</FieldError>}
                </div>
                <div>
                    <PasswordField {...signUpProps('password', invalidPassword && 'password-error')} label="Contraseña" autoComplete="new-password" isVisible={showPassword} onToggle={handleShowPassword}/>
                    {apiError('password')}
                </div>
                <Typography as="p" className="-mb-2" variant="h6">
                Apellido/s
                </Typography>
                <div>
                    <TextField {...signUpProps('lastname')} label="Apellido/s" autoComplete="family-name"/>
                    {apiError('lastname')}
                </div>
                <Typography as="p" className="-mb-2" variant="h6">
                Nombre/s
                </Typography>
                <div>
                    <TextField {...signUpProps('firstname')} label="Nombre/s" autoComplete="given-name"/>
                    {apiError('firstname')}
                </div>
                <Typography as="p" className="-mb-2" variant="h6">
                País
                </Typography>
                <div>
                    <CountriesSelect
                        {...signUpProps('country')}
                        value={userData.country}
                        onChange={(value) => handleInputChange({ target: { name: 'country', value } })}
                    />
                    {apiError('country')}
                </div>
                <div className='-mb-3 flex flex-wrap items-center justify-between gap-2 w-full min-h-[2.5rem]'>
                    <Switch label="Soy propietario" inputRef={switchRef} onChange={handleSwitch}/>
                    {showContactInput && <div className='flex w-full items-center gap-2 sm:w-auto'>
                        <Typography as="p" variant="h6">
                            Contacto:
                        </Typography>
                        <div>
                            <TextField {...signUpProps('contact', invalidContact && 'contact-error')} type="tel" maxLength={30} label="Teléfono" containerProps={{ className: "!min-w-0" }} autoComplete="tel"/>
                            {apiError('contact')}
                        </div>
                    </div>}
                </div>
            </CardBody>
            <CardFooter className="pt-0">
                {formError}
                <Button type="submit" variant="gradient" aria-disabled={isSending} fullWidth>
                Registrarse
                </Button>
                <Typography variant="small" className="mt-2 -mb-2 flex justify-center">
                ¿Ya tenés una cuenta?
                    <button type="button" className="hover-pointer ml-1 font-bold text-blue-gray-800 underline" onClick={switchDialog}>Iniciar Sesión</button>
                </Typography>
            </CardFooter>
        </form>
    )

    return(
        <Dialog
            size="sm"
            open={openLogin || openSignUp}
            handler={closeDialog}
            aria-label={openSignUp ? "Registrarse" : "Iniciar Sesión"}
            className="bg-transparent shadow-none">
            <Card className="mx-auto w-full max-w-[36rem]">
                {openSignUp ? signUpForm : loginForm}
            </Card>
        </Dialog>
    )
}

export default Forms;
