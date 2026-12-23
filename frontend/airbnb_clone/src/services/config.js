// URL base de la API. Se define en .env (VITE_API_URL); ver .env.example.
export const API_URL = `${import.meta.env.VITE_API_URL ?? 'http://localhost:8080'}/v1/api`;

/** Build de la demo online (`--mode demo`): la API se simula en el navegador, ver src/demo/. */
export const IS_DEMO = import.meta.env.MODE === 'demo';

/** URL de una foto. En la demo, el id de una foto subida es la foto misma. */
export const getImageUrl = (id) => (IS_DEMO && id.startsWith('data:') ? id : `${API_URL}/img/${id}`);
