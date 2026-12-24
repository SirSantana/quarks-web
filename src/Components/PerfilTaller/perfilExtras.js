// Ayudas del perfil del taller: logos de marcas, limpieza de solicitudes y pico y placa.
import { normalizar } from "@/src/Components/HomeV2/utilsTaller";

// Logos que existen en /public (nombre del archivo sin extensión)
const LOGOS = [
  ["mercedes", "MercedesBenz", "Mercedes-Benz"],
  ["volkswagen", "Volkswagen", "Volkswagen"],
  ["vw", "Volkswagen", "Volkswagen"],
  ["chevrolet", "Chevrolet", "Chevrolet"],
  ["renault", "Renault", "Renault"],
  ["mazda", "Mazda", "Mazda"],
  ["kia", "Kia", "Kia"],
  ["hyundai", "Hyundai", "Hyundai"],
  ["nissan", "Nissan", "Nissan"],
  ["toyota", "Toyota", "Toyota"],
  ["ford", "Ford", "Ford"],
  ["suzuki", "Suzuki", "Suzuki"],
  ["bmw", "Bmw", "BMW"],
  ["audi", "Audi", "Audi"],
  ["honda", "Honda", "Honda"],
  ["mitsubishi", "Mitsubishi", "Mitsubishi"],
  ["jeep", "Jeep", "Jeep"],
  ["peugeot", "Peugeot", "Peugeot"],
  ["fiat", "Fiat", "Fiat"],
  ["volvo", "Volvo", "Volvo"],
];

// ["Chevrolet", "chevrolet spark", "BYD"] -> [{nombre:"Chevrolet", logo:"/Chevrolet.webp"}, {nombre:"BYD", logo:null}]
export function marcasDelTaller(marcas = []) {
  const vistas = new Set();
  const lista = [];
  for (const m of Array.isArray(marcas) ? marcas : []) {
    const texto = String(m || "").trim();
    if (!texto) continue;
    const n = normalizar(texto);
    if (/todas|multimarca|todas las marcas/.test(n)) {
      if (!vistas.has("todas")) lista.push({ nombre: "Todas las marcas", logo: null });
      vistas.add("todas");
      continue;
    }
    const hallado = LOGOS.find(([clave]) => new RegExp(`(^|[^a-z])${clave}([^a-z]|$)`).test(n));
    const nombre = hallado ? hallado[2] : texto.charAt(0).toUpperCase() + texto.slice(1);
    if (vistas.has(nombre)) continue;
    vistas.add(nombre);
    lista.push({ nombre, logo: hallado ? `/${hallado[1]}.webp` : null });
  }
  return lista;
}

// ── Solicitudes de otros conductores ──
// Se muestran sin nombres ni teléfonos, sin las etiquetas internas de Quarks y sin las de prueba.
const PLACA = /^[a-z]{3}\s?-?\d{3}[a-z]?$/i;

function pareceBasura(texto) {
  const t = normalizar(texto).replace(/[^a-z]/g, "");
  if (t.length < 4) return true;
  if (/(dasd|asda|sdas|jsks|sksj|qwer|asdf|prueba|test)/.test(t)) return true;
  const vocales = (t.match(/[aeiou]/g) || []).length;
  return vocales / t.length < 0.2;
}

export function limpiarDescripcion(texto = "") {
  return String(texto)
    .replace(/\[[^\]]*\]/g, " ") // etiquetas internas: [Cotización con 3 talleres · Quarks]
    .replace(/Seguimiento de Quarks:\s*(no\s+)?autorizado\.?/gi, " ")
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, " ") // correos
    .replace(/\s+/g, " ")
    .trim()
    // Una frase con teléfono ("Me pueden llamar al 320…") se quita entera
    .split(/(?<=[.!?])\s+/)
    .filter((frase) => !/\+?\d[\d\s-]{6,}\d/.test(frase))
    .join(" ")
    .trim();
}

// "hace 3 días", "hace 1 mes"… (se calcula en el navegador para no desfasar la página guardada)
export function haceCuanto(fecha, ahoraMs = Date.now()) {
  if (fecha == null || fecha === "") return "";
  const t = new Date(/^\d+$/.test(String(fecha)) ? Number(fecha) : fecha).getTime();
  if (!Number.isFinite(t)) return "";
  const dias = Math.floor((ahoraMs - t) / 86400000);
  if (dias < 1) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 30) return `hace ${dias} días`;
  const meses = Math.floor(dias / 30);
  if (meses < 12) return meses === 1 ? "hace 1 mes" : `hace ${meses} meses`;
  const anios = Math.floor(dias / 365);
  return anios === 1 ? "hace 1 año" : `hace ${anios} años`;
}

export function solicitudesVisibles(revisiones = [], max = 4) {
  const vistas = new Set();
  const lista = [];
  for (const r of revisiones) {
    const descripcion = limpiarDescripcion(r?.descripcion);
    const referencia = PLACA.test(String(r?.referencia || "").trim()) ? "" : String(r?.referencia || "").trim();
    const marca = String(r?.marca || "").trim();
    const servicios = (r?.servicios || []).filter(Boolean);
    if (!descripcion || descripcion.length < 8 || pareceBasura(descripcion)) continue;
    if (referencia && pareceBasura(referencia)) continue;
    const clave = normalizar(`${marca} ${descripcion}`);
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    lista.push({
      id: r.id,
      carro: [marca, referencia].filter(Boolean).join(" "),
      servicio: servicios.join(", "),
      descripcion: descripcion.length > 220 ? `${descripcion.slice(0, 217).trim()}…` : descripcion,
      fecha: r.fecha || null,
    });
    if (lista.length >= max) break;
  }
  return lista;
}

// ── Pico y placa (carros particulares en Bogotá) ──
// Devuelve los próximos días que existan en pages/picoyplaca.json; si no hay datos, una lista vacía.
export function picoYPlacaProximos(datos, desde = new Date(), dias = 8) {
  const todos = Object.values(datos?.picoyplaca || {})
    .flat(2)
    .filter((d) => d && d.vehiculo === "Particular" && d.fecha);
  const porFecha = new Map(todos.map((d) => [new Date(d.fecha).toDateString(), d]));
  const lista = [];
  for (let i = 0; i < dias; i++) {
    const f = new Date(desde);
    f.setDate(f.getDate() + i);
    const d = porFecha.get(f.toDateString());
    if (d) lista.push({ fecha: f.toDateString(), placas: d.placas, horario: d.horario });
  }
  return lista;
}
