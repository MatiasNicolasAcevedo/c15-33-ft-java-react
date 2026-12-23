/**
 * Datos con los que empieza cada visita a la demo online. Son los de scripts/seed-demo.sh, más un ADMIN
 * como el de scripts/create-admin.sh: seed.test.js falla si las propiedades dejan de coincidir.
 */
export const DEMO_PASSWORD = 'Demo1234!'

const user = (id, firstname, lastname, role) => ({
  id, username: `${id}@clonair.local`, firstname, lastname, country: 'AR', role, contact: null, description: null,
})

export const demoUsers = [
  user('demo-owner', 'Demo', 'Owner', 'OWNER'),
  user('demo-guest', 'Huésped', 'Demo', 'USER'),
  user('demo-admin', 'Demo', 'Admin', 'ADMIN'),
]

const property = (id, photos, title, description, value, country, city, category, subCategory, bathroom, bed, bedroom, services) => ({
  id,
  ownerId: 'demo-owner',
  title,
  category: category.toUpperCase(),
  subCategory: subCategory.toUpperCase(),
  description,
  value,
  active: true,
  // El id de cada foto es el nombre de su archivo: la publicación de la demo la deja en /img/{id}.
  imageIds: photos.split(' '),
  location: { id: `lugar-${id}`, country, city },
  bathroom,
  bed,
  bedroom,
  services: services.toUpperCase().split(','),
})

export const demoProperties = [
  property('casa-frente-al-mar', 'casa-mar.jpg casa-mar-2.jpg casa-mar-3.jpg', 'Casa frente al mar',
    'Casa luminosa sobre la arena, con galería y bajada directa a la playa. Ideal para una familia.',
    180, 'Uruguay', 'Punta del Diablo', 'house', 'beach', 2, 4, 2, 'wifi,kitchen,parking_lot,grill,pets_allowed'),
  property('refugio-en-los-andes', 'refugio-montana.jpg', 'Refugio en los Andes',
    'Cabaña de troncos con chimenea y vista a los cerros nevados, a minutos del centro de esquí.',
    140, 'Argentina', 'Bariloche', 'guest_house', 'mountain', 1, 3, 2, 'wifi,kitchen,heating,breakfast'),
  property('casa-del-lago', 'casa-lago.jpg', 'Casa del lago',
    'Casa moderna con muelle propio y bote a remo. Mucho silencio y los mejores atardeceres.',
    210, 'Chile', 'Puerto Varas', 'house', 'lake', 2, 5, 3, 'wifi,kitchen,washing_machine,heating,parking_lot'),
  property('departamento-centro', 'depto-centro.jpg', 'Departamento con vista a la ciudad',
    'Departamento de un ambiente con ventanal, cerca del subte, bares y museos.',
    95, 'Argentina', 'Buenos Aires', 'apartment', 'urban', 1, 2, 1, 'wifi,kitchen,air_conditioner,early_cancellation'),
  property('casa-de-campo', 'casa-campo.jpg casa-campo-2.jpg casa-campo-3.jpg', 'Casa de campo entre viñedos',
    'Casa de adobe con hogar a leña y galería entre las viñas. Bodegas a pocos minutos en bicicleta.',
    165, 'Argentina', 'Mendoza', 'house', 'countryside', 2, 6, 3, 'wifi,kitchen,heating,parking_lot,grill,cradle'),
  property('hotel-con-pileta', 'hotel-pileta.jpg hotel-pileta-2.jpg hotel-pileta-3.jpg', 'Hotel con pileta y jardín',
    'Habitación amplia con vista a la pileta, reposeras y desayuno casero servido en el jardín.',
    130, 'Uruguay', 'Salto', 'hotel', 'swimming_pool', 1, 2, 1, 'wifi,swimming_pool,breakfast,air_conditioner,parking_lot'),
  property('posada-en-la-selva', 'posada-selva.jpg posada-selva-2.jpg posada-selva-3.jpg', 'Posada en la selva',
    'Habitación sobre pilotes con techo de paja, hamaca y desayuno con frutas. Se duerme con los sonidos de la selva.',
    120, 'Colombia', 'Leticia', 'hotel', 'tropical', 1, 3, 1, 'wifi,breakfast,air_conditioner,early_cancellation'),
  property('cabana-alpina', 'cabana-bosque.jpg cabana-bosque-2.jpg cabana-bosque-3.jpg', 'Cabaña alpina en el bosque',
    'Cabaña de techo a dos aguas rodeada de pinos, con dormitorio en el altillo y fogón para la noche.',
    110, 'Argentina', 'Villa La Angostura', 'guest_house', 'cabin', 1, 4, 2, 'wifi,kitchen,heating,grill,pets_allowed'),
  property('domo-bajo-las-estrellas', 'domo-estrellas.jpg', 'Domo bajo las estrellas',
    'Domo equipado en pleno desierto, con cama de verdad y uno de los cielos más limpios del mundo.',
    85, 'Chile', 'San Pedro de Atacama', 'guest_house', 'camping', 1, 2, 1, 'breakfast,parking_lot,smoking_allowed'),
  property('loft-con-terraza', 'loft-terraza.jpg', 'Loft con terraza',
    'Loft con terraza propia para ver la ciudad encenderse al atardecer. A pasos de la rambla.',
    105, 'Uruguay', 'Montevideo', 'apartment', 'urban', 1, 2, 1, 'wifi,kitchen,washing_machine,air_conditioner,pets_allowed'),
  property('hotel-sobre-la-playa', 'hotel-playa.jpg', 'Hotel sobre la playa',
    'Habitación con balcón al mar, sombrilla y reposeras incluidas. La arena empieza en la puerta.',
    190, 'Ecuador', 'Montañita', 'hotel', 'beach', 1, 3, 1, 'wifi,breakfast,air_conditioner,cradle,early_cancellation'),
  property('departamento-lago', 'depto-lago.jpg', 'Departamento con balcón al lago',
    'Departamento luminoso con balcón sobre el agua, ideal para desayunar mirando los veleros.',
    90, 'Argentina', 'Villa Carlos Paz', 'apartment', 'lake', 1, 3, 1, 'wifi,kitchen,heating,parking_lot'),
]
