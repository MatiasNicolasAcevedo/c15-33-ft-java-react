import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Menu, MenuHandler, MenuItem, MenuList } from "@material-tailwind/react";
import { useAuth } from "../../context/authContext";

/** `opensOnArrival`: false si, mientras se descargaba, la persona pasó a otra cosa.
 * `openingDetail`: el `detail` del clic que pidió el menú; 0 si fue con el teclado, y entonces el foco va a la primera opción.
 */
export const AccountMenuList = forwardRef(function AccountMenuList({ opensOnArrival, openingDetail }, ref) {
  const { logoutUser, isAdmin, isOwner } = useAuth();
  const navigate = useNavigate();
  const button = useRef(null);
  useImperativeHandle(ref, () => button.current, []);

  // Este botón reemplaza al que se tocó: recibe su foco y repite el clic, que abre el menú.
  const wasHandled = useRef(false);
  useEffect(() => {
    if (wasHandled.current) return;
    wasHandled.current = true;
    if (!opensOnArrival) return;
    button.current.focus({ preventScroll: true });
    button.current.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: openingDetail }));
  }, [opensOnArrival, openingDetail]);

  return (
    <Menu lockScroll>
      <MenuHandler ref={button}>
        <Button variant="outlined" className="rounded-full">Menu</Button>
      </MenuHandler>
      <MenuList>
        {isAdmin && <MenuItem onClick={() => navigate("/admin-panel")}>Panel Admin</MenuItem>}
        {isOwner && <MenuItem onClick={() => navigate("/property-register")}>Publicar una propiedad</MenuItem>}
        {!isAdmin && <MenuItem onClick={() => navigate("/trips")}>Mis viajes</MenuItem>}
        <MenuItem onClick={() => navigate("/account-settings")}>Cuenta</MenuItem>
        <MenuItem onClick={() => { logoutUser(); navigate("/"); }}>Cerrar Sesión</MenuItem>
      </MenuList>
    </Menu>
  );
});
