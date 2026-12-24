/** Motivo por el que un campo no es válido. El campo lo nombra con aria-describedby={id}. */
export const FieldError = ({ id, children }) => children
  ? <p id={id} className="mt-1 text-sm font-normal text-red-700 first-letter:uppercase">{children}</p>
  : null;
