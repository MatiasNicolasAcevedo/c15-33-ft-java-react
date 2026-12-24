# T-049 · Acelerar la carga y detalles del front
- Estado: En revisión · Prioridad: P3 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `claude/project-thread-h8h5v7`, la que asigna el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Toda la app viajaba en un solo archivo de 1,1 MB (F-6), también para quien solo mira la portada. Además quedaban detalles chicos anotados en las revisiones de T-045 y T-046.

## Objetivo
La carga inicial trae solo lo que usa la portada, sin saltos ni pantallas en blanco al navegar, y los cuatro detalles quedan corregidos.

## Alcance
- Incluye: una descarga por pantalla; solo los componentes de Material Tailwind que se usan; centavos en el filtro de precio; posición al volver a escribir una dirección; foco en un error de los servicios; qué foto se borró desde otra pestaña.
- **No incluye:** el back (T-048), descargar los diálogos aparte ni cambiar de librería de componentes.

## Tests
- Primero los que fallan, en su propio commit.
- La descarga demorada o cortada y la posición se comprueban en un navegador.

## Criterios de aceptación
- [x] La carga inicial baja y está medida. Evidencia: tabla de abajo
- [x] Al cambiar de pantalla, la anterior sigue a la vista hasta que llega la nueva; al abrir por la dirección, el encabezado no espera ni se mueve; si el código no llega, se puede recargar. Evidencia: `loading.spec.ts`
- [x] «99.90», «99,90» y «1.500» filtran por 99.9, 99.9 y 1500. Evidencia: `FilteredFilters.test.jsx`
- [x] Al volver a escribir una dirección visitada, el detalle empieza arriba; al recargar o volver, conserva la posición. Evidencia: `detail.spec.ts` y `scrollPosition.test.js`
- [x] Un error solo en `services` recibe el foco, y el aviso dice qué foto ya no está. Evidencia: `PropertiesUpdateForm.test.jsx`
- [x] La demo online funciona con su ruta base. Evidencia: `npm run test:demo`, 12 de 12, y `check-demo-build.sh`
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-24, 438 tests del back (95,73 % de líneas) y 424 del front (95,38 %; antes, 95,25 %)
- [x] Probado en el navegador a 375 y 1280 px. Evidencia: 54 pruebas de punta a punta contra `dev.sh` y capturas en los archivos del proyecto (`etapa4/T-049/`)

## Notas de implementación
| JavaScript de la portada (`npm run build`) | Sin comprimir | gzip |
|---|---|---|
| Antes | 1.136,69 kB | 307,93 kB |
| Ahora | 955,44 kB (−16 %) | 267,40 kB (−13 %) |

- Las pantallas son livianas (de 0,3 a 13 kB): separar las rutas solo saca unos 45 kB. El resto sale de Material Tailwind, que es CommonJS y entraba completo. Los nombres salen de `src/materialTailwind.js`; si falta uno, el build falla. Su tema trae los estilos de todos los componentes y no se puede recortar.
- Lo que queda es casi todo librerías. El próximo recorte posible, los diálogos, está en el Backlog.
- `lazy` del router en lugar de `React.lazy`: conserva la pantalla anterior durante la descarga. El aviso aparece recién a los 300 ms, para no parpadear.
- Contra el código anterior fallaban 10 tests del front y, en los dos anchos, el de la posición. Uno de esos 10 comprobaba mal el precio pegado (leía el campo de un diálogo ya cerrado) y se corrigió para mirar el resultado del filtro.
- Con las pantallas aparte, la posición guardada se conocía después de que `useLateScrollRestoration` la buscara: ahora espera a que el router esté listo.
- La API no dice qué foto falta: la edición vuelve a pedir la propiedad y compara. Si ese pedido falla, queda el motivo general.
- Se quitó `src/components/index.js`, que ya nadie usaba.

## Resultado
- PR: [PR #55](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/55) · Qué cambió: carga inicial más chica y cuatro detalles corregidos · Pendientes → diálogos aparte, en el Backlog
