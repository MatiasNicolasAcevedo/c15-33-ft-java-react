import { lazy, Suspense, useRef } from 'react';
import { AuthProvider } from '../../context/authContext.jsx';
import { Footer } from '../footer';
import { Header } from '../header/Header';
import { IS_DEMO } from '../../services/config';
import { Outlet, ScrollRestoration } from 'react-router-dom';

const DemoBanner = IS_DEMO
  ? lazy(() => import('../../demo/DemoBanner').then((module) => ({ default: module.DemoBanner })))
  : null;

// Cada página abierta por su dirección llega con la clave «default»: sin la ruta, heredaría la posición de la anterior.
const scrollKey = ({ key, pathname, search }) => (key === 'default' ? pathname + search : key);

const Root = () => {
  const main = useRef(null);

  // El enlace está al principio de la página, así que al enfocarlo ya se ve el comienzo del contenido:
  // sin preventScroll, la cabecera fija lo taparía.
  const skipToContent = (event) => {
    event.preventDefault();
    main.current.focus({ preventScroll: true });
  };

  return (
    <AuthProvider>
      {/* Envuelve toda la página: la banda de la demo se carga aparte y, si llegara después, la correría. */}
      <Suspense fallback={null}>
        <div className="flex min-h-screen flex-col">
          <a
            href="#contenido"
            onClick={skipToContent}
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-gray-900 focus:px-4 focus:py-3 focus:text-white"
          >
            Saltar al contenido
          </a>
          {DemoBanner && <DemoBanner/>}
          <Header/>
          <main ref={main} id="contenido" tabIndex={-1} className="flex-1 outline-none"><Outlet/></main>
          <Footer/>
        </div>
        <ScrollRestoration getKey={scrollKey}/>
      </Suspense>
    </AuthProvider>
  )
};

export default Root;
