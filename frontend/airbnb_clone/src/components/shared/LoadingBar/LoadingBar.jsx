/** Franja arriba de la página mientras se descarga algo. Aparece recién si demora: ver `.navigation-notice` en index.css. */
export const LoadingBar = () => (
  <div role="status" className="navigation-notice fixed inset-x-0 top-0 z-[60] h-1 bg-red-500">
    <span className="sr-only">Cargando…</span>
  </div>
);
