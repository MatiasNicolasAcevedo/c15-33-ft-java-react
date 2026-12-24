import { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { PropertyPhoto } from "../../shared";

// Distancia mínima en píxeles para que un gesto cuente como pasar de foto.
const SWIPE_DISTANCE = 50;

const ArrowButton = ({ label, icon, side, onClick }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className={`absolute top-1/2 ${side} -translate-y-1/2 h-11 w-11 rounded-full bg-white/90 text-gray-900 shadow-md hover:bg-white`}
  >
    <FontAwesomeIcon icon={icon} />
  </button>
);

/** Foto elegida con flechas, teclado o gesto; en escritorio, también con miniaturas. */
export const DetailGallery = ({ title, imageIds, active }) => {
  const [current, setCurrent] = useState(0);
  const touchStart = useRef(null);

  const total = imageIds.length;
  const hasMany = total > 1;
  const move = (step) => setCurrent((index) => (index + step + total) % total);

  const handleKeyDown = (event) => {
    // Alt + flecha es ir atrás o adelante en el navegador.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft") move(-1);
    else if (event.key === "ArrowRight") move(1);
    else return;
    event.preventDefault();
  };

  const handleTouchStart = ({ touches }) => {
    // Con dos dedos se amplía la página; ya ampliada, un dedo sirve para moverla.
    const isZoomed = window.visualViewport?.scale > 1;
    touchStart.current = touches.length === 1 && !isZoomed ? touches[0] : null;
  };

  const handleTouchEnd = ({ changedTouches }) => {
    if (!touchStart.current) return;
    const x = changedTouches[0].clientX - touchStart.current.clientX;
    const y = changedTouches[0].clientY - touchStart.current.clientY;
    touchStart.current = null;
    if (Math.abs(x) >= SWIPE_DISTANCE && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1);
  };

  const cover = (
    <div className="w-full h-[60vh] overflow-hidden rounded-xl bg-gray-200 relative">
      {total > 0 && <PropertyPhoto
        // Con otra key no queda a la vista la foto anterior mientras carga la nueva.
        key={imageIds[current]}
        className="h-full w-full object-cover object-center"
        id={imageIds[current]}
        active={active}
        alt={`Foto de ${title}`}
      />}
      {hasMany && <>
        <ArrowButton label="Foto anterior" icon={faChevronLeft} side="left-3" onClick={() => move(-1)} />
        <ArrowButton label="Foto siguiente" icon={faChevronRight} side="right-3" onClick={() => move(1)} />
        <p aria-live="polite" aria-atomic="true" className="absolute bottom-3 right-3 rounded-full bg-black/80 px-3 py-1 text-sm text-white">
          <span className="sr-only">Foto </span>{current + 1} de {total}
        </p>
      </>}
    </div>
  );

  if (!hasMany) return cover;

  return (
    <div
      role="group"
      aria-label="Fotos del alojamiento"
      className="flex flex-col gap-3"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {cover}
      <ul className="hidden md:grid grid-cols-10 gap-2">
        {imageIds.map((id, index) => (
          <li key={id}>
            <button
              type="button"
              aria-label={`Ver foto ${index + 1}`}
              aria-current={index === current}
              onClick={() => setCurrent(index)}
              className={`block h-16 w-full overflow-hidden rounded-lg bg-gray-200 ${
                index === current ? "ring-2 ring-gray-900 ring-offset-2" : "opacity-80 hover:opacity-100"}`}
            >
              {/* lazy: en celular las miniaturas están ocultas y no se descargan. */}
              <PropertyPhoto id={id} active={active} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
