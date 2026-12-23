/**
 * Lista nativa con etiqueta. Reemplaza al Select de Material Tailwind, que con el teclado elegía otra opción
 * al escribir, mostraba un valor sin avisarlo por onChange y cerraba también el diálogo con Escape.
 * `options`: [{ name, value }]. `describedBy`: id del mensaje de error visible, si hay.
 */
export const SelectField = ({ id, label, options, value, onChange, error = false, describedBy, ...props }) => (
  <div className="relative h-11 w-full min-w-[200px]">
    <select
      id={id}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={error}
      aria-describedby={describedBy}
      {...props}
      className={`h-full w-full rounded-md border bg-white px-3 font-sans text-sm text-blue-gray-700 outline-none focus:border-2 ${error ? "border-red-500" : "border-blue-gray-200 focus:border-indigo-500"}`}
    >
      <option value="" disabled hidden>Elegí una opción</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.name}</option>
      ))}
    </select>
    <label
      htmlFor={id}
      className={`absolute -top-2 left-2 bg-white px-1 text-[11px] leading-4 ${error ? "text-red-500" : "text-blue-gray-500"}`}
    >
      {label}
    </label>
  </div>
);
