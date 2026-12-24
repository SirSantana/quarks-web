// Solo servidor: busca en la API los talleres que ofrecen un servicio.
// La usan las páginas de servicio y las de diagnóstico.
import { gql } from "@apollo/client";
import { client } from "@/client";
import { GET_NEGOCIOSVDOS_BY_SERVICIO } from "@/graphql/queries";
import talleresJson from "@/src/data/talleres.json";
import { ofreceServicio } from "@/src/Components/Servicios/serviciosData";

// Misma consulta de siempre, pidiendo además datos útiles para las tarjetas.
// Si la API no acepta algún campo extra, se usa la consulta original.
const GET_TALLERES_SERVICIO_COMPLETO = gql`
  query getNegociosVDosByServicio($tipo: String) {
    getNegociosVDosByServicio(tipo: $tipo) {
      nombre
      direccion
      fotoperfil
      categorias
      ciudad
      pais
      horario
      id
      tipo
      userName
      lat
      lng
      numerocalificacionesmaps
      promediocalificacionesmaps
      localidad
      telefono
      whatsapp
      indicativo
    }
  }
`;

let consultaCompletaFalla = false;
async function buscar(tipo) {
  if (!consultaCompletaFalla) {
    try {
      const { data } = await client.query({ query: GET_TALLERES_SERVICIO_COMPLETO, variables: { tipo }, fetchPolicy: "network-only" });
      return data?.getNegociosVDosByServicio || [];
    } catch (e) {
      // Solo si la API rechaza los campos extra; una caída o un límite de peticiones no cuenta
      if (!/Cannot query field/i.test(e?.message || "")) throw e;
      consultaCompletaFalla = true;
      console.warn("Consulta completa de talleres no disponible; se usa la básica.", e?.message);
    }
  }
  const { data } = await client.query({ query: GET_NEGOCIOSVDOS_BY_SERVICIO, variables: { tipo }, fetchPolicy: "network-only" });
  return data?.getNegociosVDosByServicio || [];
}

const LOCALIDAD_POR_USUARIO = Object.fromEntries(talleresJson.talleres.map((t) => [t.userName, t.localidad]));

// Datos mínimos que necesita una tarjeta de taller (todo serializable)
const tarjeta = (t) => ({
  id: t.id || t.userName,
  nombre: t.nombre || "",
  userName: t.userName,
  direccion: t.direccion || null,
  fotoperfil: t.fotoperfil || null,
  categorias: t.categorias || [],
  horario: t.horario || null,
  tipo: t.tipo || null,
  lat: t.lat ? Number(t.lat) : null,
  lng: t.lng ? Number(t.lng) : null,
  localidad: t.localidad || LOCALIDAD_POR_USUARIO[t.userName] || null,
  telefono: t.telefono || null,
  whatsapp: t.whatsapp || null,
  indicativo: t.indicativo || null,
  promediocalificacionesmaps: Number(t.promediocalificacionesmaps) || null,
});

// Varias búsquedas por servicio (con y sin tilde), unidas sin repetir.
// `servicio` necesita: busquedas y claves (ver SERVICIOS_PAGINA).
export async function talleresDeServicio(servicio, { lanzarSiFalla = false } = {}) {
  const resultados = await Promise.allSettled((servicio.busquedas || []).map((b) => buscar(b)));
  const fallidas = resultados.filter((r) => r.status === "rejected");
  if (fallidas.length) console.error("Error cargando talleres del servicio:", fallidas[0].reason?.message || fallidas[0].reason);
  // Si fallaron todas las búsquedas, la API no respondió: mejor conservar la versión anterior de la página
  if (lanzarSiFalla && resultados.length && fallidas.length === resultados.length) {
    throw new Error("La API no respondió al buscar talleres del servicio");
  }
  const porId = new Map();
  resultados
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value)
    .forEach((t) => t?.userName && !porId.has(t.id || t.userName) && porId.set(t.id || t.userName, t));
  const encontrados = [...porId.values()];
  return encontrados.filter((t) => ofreceServicio(t, servicio)).map(tarjeta);
}
