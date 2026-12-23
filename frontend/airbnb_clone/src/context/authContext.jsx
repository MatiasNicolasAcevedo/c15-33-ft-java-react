import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getSessionUser, logout } from '../services/apiRequests';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  // Solo vale el último cambio de sesión: una respuesta tardía no pisa un login o logout posterior.
  const lastChange = useRef(0);

    const loadUser = useCallback(async () => {
      const change = ++lastChange.current;
      try {
        const sessionUser = await getSessionUser();
        if (change === lastChange.current) setUser(sessionUser);
      } finally {
        if (change === lastChange.current) setIsRestoring(false);
      }
    }, []);

    const logoutUser = useCallback(() => {
      lastChange.current++;
      logout()
      setUser(null);
      setIsRestoring(false);
    }, []);

    /** Carga al usuario después de un login o registro. Si falla, no deja una sesión a medias. */
    const startSession = useCallback(async () => {
      try {
        await loadUser();
      } catch (error) {
        logoutUser();
        throw error;
      }
    }, [loadUser, logoutUser]);

    /** Muestra el perfil recién guardado, salvo que mientras tanto se haya cerrado o cambiado la sesión. */
    const updateSessionUser = useCallback((profile) => {
      setUser((current) => (current?.id === profile.id ? profile : current));
    }, []);

    // Al abrir la app, recupera la sesión del token guardado. Si no se puede, se sigue sin sesión.
    useEffect(() => {
      loadUser().catch(() => {});
    }, [loadUser]);

    const isAdmin = user && user.role === 'ADMIN';
    const isOwner = user && user.role === 'OWNER';

  return (
    <AuthContext.Provider value={{ user, isRestoring, startSession, logoutUser, updateSessionUser, isAdmin, isOwner }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- comportamiento existente, ver Backlog
export const useAuth = () => {
  return useContext(AuthContext);
};
