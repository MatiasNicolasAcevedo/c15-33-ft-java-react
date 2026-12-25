# Cambios

Formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

Va a ser `0.2.0`: [borrador de las notas](docs/releases/v0.2.0.md).

### Agregado
- [Demo online](https://matiasnicolasacevedo.github.io/clonair-demo/), con la API simulada en el navegador, un aviso a la vista y entrada en un clic.
- Marca propia: logo, ícono de la pestaña y título en cada pantalla («Casa del lago · Clonair»).
- Pie de página con el aviso de proyecto de portfolio, el código y el equipo.
- Enlace «Saltar al contenido» para quien navega con teclado.
- Catálogo de demo con 12 propiedades en los nueve ambientes, 18 ilustraciones propias nuevas y un huésped de prueba.
- El detalle muestra ciudad y país, los servicios con su ícono y una galería con todas las fotos, que se recorre con botones, teclado o deslizando.
- Los resultados dicen qué se buscó, cuántos alojamientos hay y qué filtros se aplicaron, con «Quitar filtros».
- Reservas en la API: reservar fechas libres, ver los viajes propios, cancelarlos y consultar qué fechas están ocupadas. Dos personas no pueden reservar las mismas fechas.
- Reservar desde el detalle: fechas, huéspedes, noches y total, con las fechas ocupadas a la vista. No hay pagos y la app lo dice antes de confirmar.
- «Mis viajes»: próximos, pasados y cancelados, con cancelación. El huésped de demo ya tiene un viaje.
- «Información personal» se puede editar: nombre, apellido, país, teléfono y descripción. Cada usuario edita solo su perfil; el mail, la contraseña y el rol no se cambian por ahí.
- Al editar una propiedad se puede quitar o agregar una sola foto.
- Al publicar y al editar se elige la portada y el orden de las fotos, con vista previa de las nuevas. Funciona con teclado y en celular.

### Cambiado
- Publicar pide la ciudad, usa el mismo formulario que la edición y termina en el detalle de la propiedad, con un aviso.
- La app descarga cada pantalla, los diálogos y el menú recién al abrirlos: la carga inicial baja de 308 a 174 kB comprimidos. Si algo demora, lo avisa; si no llega, se puede reintentar sin recargar la página.
- El registro y los formularios de propiedades muestran en cada campo por qué no es válido.
- «Propiedades» marca las inactivas y permite publicar otra.
- El panel de ADMIN está en español, sin identificadores, busca por nombre, apellido o mail y en celular usa tarjetas.
- Tipo, ambiente y servicios se leen en español y con los mismos textos en el detalle, los formularios y los filtros.
- El buscador ofrece, en español, solo los países con alojamientos, y conserva la búsqueda al reabrirlo.
- La barra de ambientes ocupa todo el ancho, marca el elegido y en celular muestra que hay más.
- El detalle solo avisa la disponibilidad cuando la propiedad está inactiva.
- Las consultas SQL solo se muestran en la consola con `SHOW_SQL=true`, que viene activado en local. `APP_PORT` es opcional: 8080.
- Git usa finales de línea LF en todos los sistemas, y `package.json` declara las versiones de Node que admite.
- Un dato con formato inválido en un JSON indica qué campo es.
- Las tarjetas del catálogo muestran la ciudad además del país.
- La confirmación para borrar una propiedad o un usuario avisa que también se borran sus reservas.
- Los tokens de sesión se crean y se validan con jjwt 0.13.0. Las sesiones abiertas siguen valiendo.
- El back pide Java 21 en lugar de 17. Con contenedores no hay que instalar nada.
- El back usa Spring Boot 4.2.1, con soporte gratuito hasta fines de 2027. La base, los permisos y las respuestas de la API no cambian, salvo que un JSON con texto de más después del cierre o un parámetro mal codificado ahora dan 400.
- En los formularios de propiedades, una lista con índices en el nombre (`services[0]`) siempre da 400 e indica el campo.

### Quitado
- Restos del despliegue como WAR, la dependencia `swagger-models` repetida y las propiedades del pool de conexiones que Spring ignoraba.
- El logo y el nombre de Airbnb, que son marcas ajenas.

### Corregido
- La API acepta solo JSON. Con Spring Boot 4.2 también leía YAML, y unos pocos pedidos grandes sin sesión podían saturar el servidor.
- Las fotos se muestran en el orden en que se subieron: la primera es la portada.
- Al guardar los cambios de una propiedad en la demo online, el formulario podía quedar en «Guardando…» para siempre (visto en WebKit).
- En WebKit, el motor de Safari, la confirmación de una reserva podía quedar fuera de la vista.
- El teléfono que el registro pide a los propietarios se perdía.
- Las propiedades nuevas se guardaban con «ciudad» como ciudad.
- El panel de ADMIN avisa cuando falla la carga y permite reintentar.
- Si la API falla, la búsqueda, los filtros y los ambientes muestran un error con «Reintentar» en lugar de decir que no hay alojamientos.
- Un ambiente desconocido en la URL ya no queda cargando para siempre.
- Un error de JavaScript, sin efecto a la vista, al salir de una pantalla con la barra de ambientes.
- Las fotos de una propiedad inactiva ya no se ven con solo conocer su dirección: las ven su dueño, un ADMIN y quien tiene un viaje ahí.
- Reservar con una cuenta que se borra en ese momento da 401, y una propiedad sin dueño, 404; antes daban 500.
- Una propiedad guardada sin dueño ya no rompe el catálogo: figura con «Anfitrión», y solo un ADMIN puede borrarla.
- Un token de sesión sin vencimiento da 401, y un `PUT` con un formulario mal codificado, el mismo error que uno bien formado; antes daban 500.
- Reservar para «1.9» huéspedes da 400 en lugar de guardar 1, y un número fuera de rango dice qué campo es.
- `dev.sh` termina al cortarlo mientras espera al back.
- Al abrir una pantalla se empieza desde arriba, también al escribir su dirección, y al volver atrás la lista recupera la posición.
- Los países se leen en español en las tarjetas, el detalle, los viajes y los formularios.
- El filtro de precio acepta centavos y puntos de miles («99,90», «1.500»), y lee «0.999» como menos de 1: antes «99.90» quedaba en 9990.
- Al volver a escribir la dirección de una página ya visitada, empieza arriba.
- El dueño ve las fechas ocupadas de su propiedad inactiva: antes la app las pedía sin su sesión y la API respondía 404.
- Si una foto se borró desde otra pestaña, la edición dice cuál es. Un error en los servicios también recibe el foco.
- El filtro de precio acepta un mínimo mayor que 1000, y los valores inválidos en la URL no filtran.
- La API no deja borrar la última foto de una propiedad: responde 409.
- En la demo online, quitar una de dos fotos idénticas ya no quita las dos.

## [0.1.0] - 2026-12-23

Primera versión publicada: el proyecto de diciembre de 2023, corregido y documentado.

### Agregado
- Editar y borrar propiedades propias, con confirmación antes de borrar.
- Pantallas según el rol. Un ADMIN se crea solo en local, con `scripts/create-admin.sh`.
- Avisos de carga y de error, con «Reintentar» en la home, el detalle y las propiedades propias.
- Cuatro propiedades de demo con ilustraciones propias (`scripts/seed-demo.sh`).
- Contenedores, control de calidad (`scripts/verify.sh`), pruebas de punta a punta (`scripts/e2e.sh`) y CI en cada PR.
- Licencia MIT.

### Cambiado
- Los errores de la API usan `application/problem+json` y explican qué campo es inválido.
- La API valida lo que recibe: de 1 a 10 fotos JPEG, PNG o WebP de hasta 10 MB, precio de hasta 1.000.000 y descripción de hasta 255 caracteres.
- Spring Boot 3.2.12, Vite 6, React Router 7 y dependencias npm sin avisos de seguridad.
- «Información personal» es de solo lectura: el botón de guardar decía que había funcionado, pero la API no guarda esos cambios.

### Quitado
- Reservas y «mis viajes», que mostraban datos inventados. Quedan como mejora futura.

### Corregido
- Borrar una propiedad ya no borra la cuenta de su dueño, y el panel de ADMIN borra al usuario elegido.
- Las fotos se ven en el catálogo y el detalle; el detalle se puede compartir y recargar.
- Los filtros respetan servicios, cantidades «6+» y precio máximo, y funcionan sin elegir un tipo de alojamiento.
- La sesión se conserva al recargar y los formularios muestran el motivo del error.
- Las pantallas principales se pueden usar con teclado y en celular, sin fallas graves de axe.

### Seguridad
- La clave JWT y los orígenes CORS se configuran por entorno; la clave ya no está en el código.
- Cada usuario puede cambiar solo lo suyo, y registrarse como ADMIN ya no es posible.
- La API no publica el mail de los dueños, los perfiles ajenos ni las propiedades inactivas.

[0.1.0]: docs/releases/v0.1.0.md
