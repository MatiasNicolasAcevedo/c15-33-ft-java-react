/** Fecha nativa con su etiqueta y, si hay, el motivo por el que no sirve. */
export const DateField = ({ id, label, error, inputRef, onChange, ...props }) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="text-sm font-medium">{label}</label>
    <input
      id={id}
      ref={inputRef}
      type="date"
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`h-11 w-full scroll-mt-60 min-w-0 rounded-md border bg-white px-3 text-sm outline-none focus:border-2 ${error ? "border-red-500" : "border-blue-gray-200 focus:border-indigo-500"}`}
      {...props}
    />
    {error && <p id={`${id}-error`} className="text-sm text-red-700 first-letter:uppercase">{error}</p>}
  </div>
);
