// Solo servidor: la lista completa de talleres, leída de la API (colección NegocioVDos).
// La usan el inicio, el sitemap de talleres, los "talleres similares" del perfil y /cotizar.
// Si la API falla o no devuelve nada, se usa src/data/talleres.json como respaldo.
import { gql } from "@apollo/client";
import { client } from "@/client";
import talleresJson from "@/src/data/talleres.json";
import { coordenadas } from "@/src/Components/PerfilTaller/perfilData";
import { localidadOficial } from "@/src/Components/HomeV2/utilsTaller";

// Solo los campos públicos que se muestran en el sitio (nada de email ni contraseña)
const GET_TODOS_LOS_TALLERES = gql`
  query getNegocioVDos {
    getNegocioVDos {
      id
      nombre
      userName
      direccion
      fotoperfil
      categorias
      localidad
      ciudad
      pais
      horario
      tipo
      ubicacionmaps
      coordenadas
      telefono
      whatsapp
      indicativo
      marcasAutos
      nivelnegocio
      numerocalificacionesmaps
      promediocalificacionesmaps
    }
  }
`;

// Misma forma que tienen los talleres en talleres.json (todo serializable)
function normalizar(t) {
  const c = coordenadas(t);
  return {
    id: t.id || t.userName,
    nombre: (t.nombre || "").trim(),
    userName: t.userName,
    direccion: t.direccion || null,
    fotoperfil: t.fotoperfil || null,
    categorias: Array.isArray(t.categorias) ? t.categorias.filter(Boolean) : [],
    // Nombre oficial de la localidad; si el taller escribió un barrio, se conserva tal cual
    localidad: localidadOficial(t.localidad) || (typeof t.localidad === "string" && t.localidad.trim()) || null,
    ciudad: t.ciudad || "Bogotá",
    pais: t.pais || "Colombia",
    horario: t.horario || null,
    tipo: t.tipo || null,
    lat: c ? c[0] : t.lat != null ? Number(t.lat) : null,
    lng: c ? c[1] : t.lng != null ? Number(t.lng) : null,
    telefono: t.telefono || null,
    whatsapp: t.whatsapp || null,
    indicativo: t.indicativo || null,
    marcasAutos: Array.isArray(t.marcasAutos) ? t.marcasAutos : [],
    nivelnegocio: t.nivelnegocio != null ? String(t.nivelnegocio) : null,
    promediocalificacionesmaps: Number(t.promediocalificacionesmaps) || null,
    numerocalificacionesmaps: Number(t.numerocalificacionesmaps) || null,
  };
}

// Un perfil recién creado solo tiene correo y usuario: no se muestra hasta que tenga datos
const tienePerfil = (t) => t.userName && t.nombre && (t.direccion || t.categorias.length > 0) && t.tipo !== "Almacen";

// Primero los negocios con nivel pagado, luego los que tienen foto y mejor calificación
const orden = (a, b) =>
  (Number(b.nivelnegocio) || 0) - (Number(a.nivelnegocio) || 0) ||
  Number(Boolean(b.fotoperfil)) - Number(Boolean(a.fotoperfil)) ||
  (b.promediocalificacionesmaps || 0) - (a.promediocalificacionesmaps || 0) ||
  a.nombre.localeCompare(b.nombre, "es");

export const talleresDeRespaldo = () => talleresJson.talleres.map(normalizar).filter(tienePerfil).sort(orden);

// Caché corta en memoria para no consultar la API en cada petición del mismo servidor
let cache = { hasta: 0, lista: null };

// Sin consultar la API: la última lista leída en este servidor o, si no hay, talleres.json.
// La usa el perfil para "talleres similares", así cada perfil hace una sola consulta a la API.
export const talleresEnCache = () => cache.lista || talleresDeRespaldo();

export async function todosLosTalleres() {
  if (cache.lista && Date.now() < cache.hasta) return cache.lista;
  try {
    const { data } = await client.query({ query: GET_TODOS_LOS_TALLERES, fetchPolicy: "network-only" });
    const porUsuario = new Map();
    for (const t of (data?.getNegocioVDos || []).map(normalizar)) {
      if (tienePerfil(t) && !porUsuario.has(t.userName)) porUsuario.set(t.userName, t);
    }
    const lista = [...porUsuario.values()].sort(orden);
    if (lista.length) {
      cache = { hasta: Date.now() + 10 * 60 * 1000, lista };
      return lista;
    }
    console.warn("La API no devolvió talleres; se usa talleres.json.");
  } catch (error) {
    console.error("No se pudo leer la lista de talleres de la API; se usa talleres.json:", error?.message);
  }
  return talleresDeRespaldo();
}

export { localidadesDe } from "@/src/Components/HomeV2/utilsTaller";
