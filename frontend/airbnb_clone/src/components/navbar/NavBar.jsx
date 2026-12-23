import { Logo } from "../shared";
import { Button, Menu, MenuHandler, MenuItem, MenuList, Typography } from "@material-tailwind/react";
import  { useEffect, useRef, useState } from 'react';
import { Search } from "../search/Search";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import Forms from "../forms/Forms";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext";


export const NavBar = ({ hideSearch }) => {      
   

    const { user, logoutUser, isAdmin, isOwner } = useAuth()

    const navigate = useNavigate();

    const [isSearchOpen, setIsSearchOpen] = useState(false);
        
    const [openLogin, setOpenLogin] = useState(false);
    const handleOpenLogin = () => setOpenLogin((cur) => !cur);

    const [openSignUp, setOpenSignUp] = useState(false);
    const handleOpenSignUp = () => setOpenSignUp((cur) => !cur);
    

    // Al entrar, el botón que abrió el diálogo ya no existe: el foco pasa al menú de la cuenta.
    const menuButton = useRef(null);
    const isDialogOpen = openLogin || openSignUp;
    const wasDialogOpen = useRef(false);
    useEffect(() => {
        if (wasDialogOpen.current && !isDialogOpen && user) menuButton.current?.focus();
        wasDialogOpen.current = isDialogOpen;
    }, [isDialogOpen, user]);

    const openSearch = () => {
        setIsSearchOpen(!isSearchOpen);
    };

    const navRef = useRef(null);
    const searchButton = useRef(null);

    // Al buscar se cierra para dejar ver los resultados; el foco vuelve al botón que la abrió.
    const closeSearch = () => {
        setIsSearchOpen(false);
        searchButton.current?.focus();
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
        if (navRef.current && !navRef.current.contains(event.target)) {
            setIsSearchOpen(false);           
        }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);   

   
    return ( 
            <> 
                <section className="py-3 px-4 sm:px-8 flex flex-wrap sm:flex-nowrap gap-y-2 justify-between items-center">        
                <Logo/>
                    {!hideSearch && <div className="flex flex-col justify-center items-center sm:-ml-8 sm:mr-4" ref={navRef}>
                        <Button ref={searchButton} variant="outlined" onClick={openSearch} aria-expanded={isSearchOpen} className="box-border flex items-center gap-2 rounded-3xl border border-gray-300 shadow-md hover:shadow-lg px-3 py-1">                              
                            <div className="flex items-center">
                                <span className="sr-only md:not-sr-only md:mr-1">País de Destino | Huéspedes</span>                               
                                <FontAwesomeIcon icon={faMagnifyingGlass} className="p-3 rounded-full m-0.5 bg-red-500 text-white text-sm" />                                
                            </div>                                                  
                        </Button>                    
                        {isSearchOpen && <Search onSearch={closeSearch} />}
                    </div>}
                    <div className={`flex flex-row gap-px md:gap-4 ${user ? "" : "w-full justify-center sm:w-auto"}`}> 
                        {!user ? 
                        <div className="flex items-center gap-2">
                            <Button variant="text" className="rounded-full" onClick={handleOpenSignUp}>Registrarse</Button>
                            <Button variant="outlined" className="rounded-full" onClick={handleOpenLogin}>Iniciar Sesión</Button>
                        </div> 
                        :
                        <div className="flex items-center gap-2">
                            <Typography>
                                Bienvenido: {user ? user.firstname : ""}
                            </Typography>
                            <Menu lockScroll>
                                <MenuHandler ref={menuButton}>
                                    <Button variant="outlined" className="rounded-full">Menu</Button>
                                </MenuHandler>
                                <MenuList>
                                    {isAdmin && <MenuItem onClick={() => navigate("/admin-panel")}>Panel Admin</MenuItem>}
                                    {isOwner && <MenuItem onClick={() => navigate("/property-register")}>Registrar una Propiedad</MenuItem>}
                                    {!isAdmin && <MenuItem onClick={() => navigate("/trips")}>Mis viajes</MenuItem>}
                                    <MenuItem onClick={() => navigate("/account-settings")}>Cuenta</MenuItem>
                                    <MenuItem onClick={() => { logoutUser(); navigate("/"); }}>Cerrar Sesión</MenuItem>
                                </MenuList>
                            </Menu>
                        </div>}
                        <Forms
                            openLogin={openLogin}
                            openSignUp={openSignUp}
                            handleOpenLogin={handleOpenLogin}
                            handleOpenSignUp={handleOpenSignUp}
                        />

                    </div>                    
                </section>  
            </>
        
    );
};

