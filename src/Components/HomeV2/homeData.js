// Datos del home: la lista de talleres. Las utilidades viven en utilsTaller.js
// (así el perfil de cada taller no tiene que cargar el JSON completo).
import talleresJson from "@/src/data/talleres.json";

export * from "./utilsTaller";

// Mismo conjunto y orden que usaba el home anterior (HomeSep).
// Para mostrar todos los talleres, cambia esta línea por: talleresJson.talleres
export const TALLERES = talleresJson.talleres.slice(20, 70).reverse();

export const LOCALIDADES = [...new Set(TALLERES.map((t) => t.localidad).filter(Boolean))].sort((a, b) =>
  a.localeCompare(b, "es")
);

