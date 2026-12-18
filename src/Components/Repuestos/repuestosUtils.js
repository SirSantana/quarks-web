// Utilidades de repuestos que se pueden usar en el navegador

export const WHATSAPP_REPUESTOS = "573143551942";

// Información real de la venta (Quarks vende los repuestos)
export const CONDICIONES = {
  envio: "Envío a toda Colombia en 48 horas",
  pagos: "Aceptamos todos los medios de pago",
  garantia: "Garantía por defectos de fábrica",
};

export function slugify(texto = "") {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\w.-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const sinTildes = (t = "") =>
  String(t)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// "1.234.567", "30,268.00", "45000" -> número
export function precioNumero(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return v > 0 ? v : null;
  const s = String(v).trim();
  let n;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) n = Number(s.replace(/\./g, ""));
  else n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const pesos = (n) => (n ? `$${Math.round(n).toLocaleString("es-CO")}` : null);

// Palabras cortas que no son siglas
const PALABRAS_CORTAS = new Set(["eje", "kit", "par", "aro", "gas", "sol", "rin", "uno", "dos"]);
const MINUSCULAS = new Set(["de", "del", "con", "y", "sin", "la", "el", "para", "en", "a", "x", "o"]);
const TILDES = {
  direccion: "dirección",
  rotula: "rótula",
  rotulas: "rótulas",
  calefaccion: "calefacción",
  reparticion: "repartición",
  velocimetro: "velocímetro",
  detonacion: "detonación",
  oxigeno: "oxígeno",
  valvula: "válvula",
  valvulas: "válvulas",
  balancin: "balancín",
  ciguenal: "cigüeñal",
  "cigueñal": "cigüeñal",
  "cigueñales": "cigüeñales",
  metalico: "metálico",
  plastico: "plástico",
  electrico: "eléctrico",
  automatico: "automático",
  mecanico: "mecánico",
  pinon: "piñón",
  "piñon": "piñón",
  bomper: "bómper",
};

// "AXIAL CHEVROLET ALTO/WAGON R" -> "Axial Chevrolet Alto/Wagon R"
// Se respetan códigos y siglas cortas (LUV, V6, 4X4, CH-63, PCV).
export function nombreLegible(texto = "") {
  const limpio = String(texto).replace(/-{2,}\d+$/, "").replace(/\s+/g, " ").trim();
  if (!limpio) return limpio;
  let indice = 0;
  return limpio.replace(/,(?=\S)/g, ", ").replace(/[^\s/,]+/g, (palabra) => {
    const primera = indice++ === 0;
    const base = palabra.toLowerCase();
    const soloLetras = /^[a-záéíóúüñ.]+$/i.test(palabra);
    if (!soloLetras) return palabra.toUpperCase() === palabra ? palabra : palabra; // códigos y medidas tal cual
    const sinPunto = base.replace(/\.$/, "");
    if (!primera && MINUSCULAS.has(sinPunto)) return base;
    if (sinPunto.length <= 3 && palabra === palabra.toUpperCase() && !MINUSCULAS.has(sinPunto) && !PALABRAS_CORTAS.has(sinPunto)) return palabra; // siglas
    const conTilde = TILDES[sinPunto] ? TILDES[sinPunto] + (base.endsWith(".") ? "." : "") : base;
    return conTilde.charAt(0).toUpperCase() + conTilde.slice(1);
  });
}

// Mensaje de WhatsApp para comprar o preguntar por un repuesto
export function enlaceWhatsappRepuesto(p, { cantidad = 1, tipo = "comprar", url } = {}) {
  const lineas =
    tipo === "comprar"
      ? [
          "Hola Quarks, quiero comprar este repuesto:",
          `${p.nombre}`,
          p.codigo ? `Código: ${p.codigo}` : null,
          p.referencia ? `Referencia: ${p.referencia}` : null,
          `Cantidad: ${cantidad}`,
          p.precio ? `Precio: ${pesos(p.precio * cantidad)}` : null,
          url || null,
        ]
      : [
          "Hola Quarks, ¿este repuesto le sirve a mi carro?",
          `${p.nombre}${p.codigo ? ` (código ${p.codigo})` : ""}`,
          "Mi carro es: ",
          url || null,
        ];
  return `https://wa.me/${WHATSAPP_REPUESTOS}?text=${encodeURIComponent(lineas.filter(Boolean).join("\n"))}`;
}

export const enlaceWhatsappBuscar = (texto = "") =>
  `https://wa.me/${WHATSAPP_REPUESTOS}?text=${encodeURIComponent(
    `Hola Quarks, estoy buscando un repuesto${texto ? `: ${texto}` : ""}. Mi carro es: `
  )}`;

// La lista viaja compacta (arreglos en vez de objetos) para que la página pese menos
const PREFIJO_IMG = "https://http2.mlstatic.com/";
export const compactar = (r) => [
  r.slug,
  r.nombre,
  r.cat,
  r.marca || "",
  (r.modelos || []).join("|"),
  r.codigo || "",
  r.referencia || "",
  r.fabricante || "",
  r.precio || 0,
  r.descuento || 0,
  r.imagen ? r.imagen.replace(PREFIJO_IMG, "~") : "",
];
export const expandir = (a) => {
  const precio = a[8] || null;
  const descuento = a[9] || 0;
  return {
    slug: a[0],
    nombre: a[1],
    cat: a[2],
    marca: a[3] || null,
    modelos: a[4] ? a[4].split("|") : [],
    codigo: a[5] || null,
    referencia: a[6] || null,
    fabricante: a[7] || null,
    precio,
    descuento,
    precioAntes: precio && descuento ? Math.round(precio / (1 - descuento / 100)) : null,
    imagen: a[10] ? a[10].replace(/^~/, PREFIJO_IMG) : null,
  };
};
