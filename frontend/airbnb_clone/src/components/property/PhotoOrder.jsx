import { useEffect, useRef, useState } from "react";
import { PropertyPhoto } from "../shared";

/** Foto elegida que todavía no se subió: se muestra desde la memoria del navegador. */
const FilePhoto = ({ file, alt, ...props }) => {
  const [url, setUrl] = useState();

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return <img {...props} src={url} alt={alt} />;
};

// El margen los deja debajo del encabezado fijo cuando la página los sigue.
const buttonClass = "min-h-[2.75rem] scroll-mb-4 scroll-mt-60 rounded-lg border text-sm";
const usableClass = "border-gray-400 aria-disabled:cursor-default aria-disabled:border-gray-200 aria-disabled:text-gray-600";
const coverClass = "cursor-default border-gray-900 bg-gray-900 font-semibold text-white";

/** aria-disabled en lugar de disabled: al llegar a una punta, el botón no pierde el foco. */
const OrderButton = ({ label, disabled, isCover, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    aria-disabled={disabled}
    className={`${buttonClass} ${isCover ? coverClass : usableClass}`}
    onClick={() => { if (!disabled) onClick(); }}
  >
    {children}
  </button>
);

/**
 * Fotos de una propiedad en el orden en que se van a ver; la primera que queda es la portada. Se ordenan con botones,
 * que sirven igual con teclado, con el dedo y con lector de pantalla. Nada cambia hasta guardar: por eso una foto
 * quitada sigue en la lista, para arrepentirse. `active`, como está guardada la propiedad.
 */
export const PhotoOrder = ({ photos, active, onChange }) => {
  const list = useRef(null);
  const [notice, setNotice] = useState({ count: 0, text: "" });
  const kept = photos.filter(({ removed }) => !removed);

  // Al cambiar de fila, el botón que se está usando puede salir de la pantalla: la página lo sigue.
  useEffect(() => {
    if (list.current?.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: "nearest" });
  }, [photos]);

  // La cuenta cambia el elemento: así un aviso igual al anterior también se lee.
  const announce = (text) => setNotice(({ count }) => ({ count: count + 1, text }));

  /** Lleva la foto al lugar `place` de las que quedan. Las quitadas no cuentan como lugar. */
  const moveTo = (photo, place) => {
    const others = photos.filter((other) => other !== photo);
    const next = kept.filter((other) => other !== photo)[place];
    const index = next ? others.indexOf(next) : others.length;
    onChange([...others.slice(0, index), photo, ...others.slice(index)]);
    const number = photos.indexOf(photo) + 1;
    announce(place === 0 ? `La foto ${number} es ahora la portada.` : `La foto ${number} pasó al lugar ${place + 1} de ${kept.length}.`);
  };

  const toggle = (photo) => {
    onChange(photos.map((other) => (other === photo ? { ...photo, removed: !photo.removed } : other)));
    announce("");
  };

  return (
    <>
      {photos.length > 0 && (
        <ol ref={list} aria-label="Fotos en orden" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((photo, index) => {
            const { id, file, removed } = photo;
            const number = index + 1;
            const place = kept.indexOf(photo);
            const photoProps = {
              alt: `Foto ${file ? "nueva" : "actual"} ${number}${removed ? ", se quita al guardar" : ""}`,
              className: `h-28 w-full rounded-lg object-cover ${removed ? "opacity-30 grayscale" : ""}`,
            };
            return (
              <li key={id} className="flex min-w-0 flex-col gap-1">
                {file ? <FilePhoto file={file} {...photoProps} /> : <PropertyPhoto id={id} active={active} {...photoProps} />}
                {removed
                  ? <p className="py-2 text-center text-sm">Se quita al guardar</p>
                  : (
                    <>
                      <div className="grid grid-cols-2 gap-1">
                        <OrderButton label={`Mover foto ${number} antes`} disabled={place === 0} onClick={() => moveTo(photo, place - 1)}>
                          <span aria-hidden="true">←</span>
                        </OrderButton>
                        <OrderButton label={`Mover foto ${number} después`} disabled={place === kept.length - 1} onClick={() => moveTo(photo, place + 1)}>
                          <span aria-hidden="true">→</span>
                        </OrderButton>
                      </div>
                      <OrderButton label={`${place === 0 ? "Portada" : "Usar como portada"}: foto ${number}`} disabled={place === 0} isCover={place === 0} onClick={() => moveTo(photo, 0)}>
                        {place === 0 ? "Portada" : "Usar como portada"}
                      </OrderButton>
                    </>
                  )}
                <button
                  type="button"
                  aria-label={`${removed ? "Conservar" : "Quitar"} foto ${number}`}
                  className="min-h-[2.75rem] text-sm underline"
                  onClick={() => toggle(photo)}
                >
                  {removed ? "Conservar" : "Quitar"}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <p role="status" className="sr-only"><span key={notice.count}>{notice.text}</span></p>
    </>
  );
};
