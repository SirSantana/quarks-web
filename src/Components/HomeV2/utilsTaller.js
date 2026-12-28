// Utilidades compartidas por el home y el perfil de cada taller (sin datos pesados).

export const WHATSAPP_QUARKS = "573143551942";

export const normalizar = (texto = "") =>
  String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

// Grupos de servicio que entiende el usuario. "claves" se compara contra las
// categorías de cada taller (sin tildes y en minúscula).
export const SERVICIOS = [
  { id: "mecanica-general", label: "Mecánica general", icono: "/mecanica-basica.webp", claves: ["taller mecanico", "mecanica basica", "mecanica avanzada"], slug: "taller-mecanico" },
  { id: "frenos", label: "Frenos", icono: "/servicio-frenos.webp", claves: ["frenos"], slug: "frenos" },
  { id: "cambio-de-aceite", label: "Cambio de aceite", icono: "/servicio-cambio-aceite.webp", claves: ["cambio de aceite"], slug: "cambio-de-aceite" },
  { id: "suspension", label: "Suspensión y dirección", icono: "/servicio-suspension.webp", claves: ["suspension", "direccion"], slug: "suspension" },
  { id: "motor", label: "Motor", icono: "/servicio-motor.webp", claves: ["motor", "culata"], slug: "motor" },
  { id: "latoneria", label: "Latonería y pintura", icono: "/servicio-carroceria.webp", claves: ["latoneria", "pintura"], slug: "latoneria-y-pintura" },
  { id: "electricos", label: "Eléctricos", icono: "/servicio-electrico.webp", claves: ["electricos", "bateria"], slug: "electricos" },
  { id: "electronica", label: "Electrónica y escáner", icono: "/servicio-electronico.webp", claves: ["electronica", "escaner"], slug: "electronica" },
  { id: "sincronizacion", label: "Sincronización e inyección", icono: "/Sincronizacion.webp", claves: ["sincronizacion", "inyeccion"], slug: "sincronizacion" },
  { id: "clutch", label: "Clutch", icono: "/servicio-clutch.webp", claves: ["clutch", "embrague"], slug: "clutch" },
  { id: "caja", label: "Caja y transmisión", icono: "/servicio-cajas.webp", claves: ["caja", "transmision"], slug: "cajas" },
  { id: "alineacion", label: "Alineación y balanceo", icono: "/servicio-llantas.webp", claves: ["alineacion", "balanceo"], slug: "alineacion-y-balanceo" },
  { id: "aire", label: "Aire acondicionado", icono: "/servicio-aire.webp", claves: ["aire acondicionado"], slug: "aire-acondicionado" },
  { id: "lujos", label: "Accesorios, sonido y lujos", icono: "/servicio-lujos.webp", claves: ["lujos", "sonido", "alarma", "radio", "polarizado", "luces", "led"], slug: "lujos" },
];

export const SERVICIOS_DESTACADOS = ["mecanica-general", "frenos", "cambio-de-aceite", "suspension", "motor", "latoneria", "electricos", "sincronizacion"];

export function tallerTieneServicio(taller, servicioId) {
  const servicio = SERVICIOS.find((s) => s.id === servicioId);
  if (!servicio) return true;
  const cats = (taller.categorias || []).map(normalizar);
  return cats.some((c) => servicio.claves.some((k) => c.includes(k)));
}

// Los datos vienen sin tildes; así se muestran bien
const TILDES = {
  direccion: "dirección", transmision: "transmisión", latoneria: "latonería", electronica: "electrónica",
  mecanica: "mecánica", mecanico: "mecánico", sincronizacion: "sincronización", inyeccion: "inyección",
  baterias: "baterías", basica: "básica", tecnico: "técnico", escaner: "escáner", alineacion: "alineación",
  suspension: "suspensión", electricos: "eléctricos", instalacion: "instalación", plasticos: "plásticos",
};

// "Servicio de Frenos" -> "Frenos"; "Caja y Transmision" -> "Caja y transmisión"
export const limpiarServicio = (cat = "") => {
  const sinPrefijo = String(cat)
    .replace(/["“”'`*#_|<>{}\[\]]/g, " ") // comillas y símbolos que se colaron al escribir
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:\-–]+|[\s,.;:\-–]+$/g, "") // puntuación suelta al inicio o al final
    .replace(/^servicio\s+(de\s+)?/i, "")
    .trim();
  if (!sinPrefijo) return "";
  const conTildes = sinPrefijo
    .split(" ")
    .map((palabra, i) => {
      // Solo se cambian las palabras conocidas; marcas y siglas (Optra, ZF, LED) quedan igual
      const corregida = TILDES[normalizar(palabra)] || palabra;
      return i === 0 ? corregida.charAt(0).toUpperCase() + corregida.slice(1) : corregida;
    })
    .join(" ");
  return conTildes;
};

// Texto donde se busca: nombre, servicios, barrio/localidad y dirección
export const textoBuscable = (t) =>
  normalizar([t.nombre, t.localidad, t.direccion, t.servicio, ...(t.categorias || [])].join(" "));

// ── Localidades ──
// Los talleres escriben la localidad a mano ("Engativa", "Engativá ", "Martires"...).
// Se lleva todo al nombre oficial para no repetir localidades en los filtros.
export const LOCALIDADES_BOGOTA = [
  "Usaquén", "Chapinero", "Santa Fe", "San Cristóbal", "Usme", "Tunjuelito", "Bosa", "Kennedy", "Fontibón", "Engativá",
  "Suba", "Barrios Unidos", "Teusaquillo", "Los Mártires", "Antonio Nariño", "Puente Aranda", "La Candelaria",
  "Rafael Uribe Uribe", "Ciudad Bolívar", "Sumapaz",
];
const claveLocalidad = (texto) =>
  normalizar(texto)
    .replace(/^localidad\s+(de\s+)?/, "")
    .replace(/^(los|la)\s+/, "")
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const LOCALIDAD_POR_CLAVE = {
  ...Object.fromEntries(LOCALIDADES_BOGOTA.map((l) => [claveLocalidad(l), l])),
  santafe: "Santa Fe",
  "rafael uribe": "Rafael Uribe Uribe",
  "barrios unidos bogota": "Barrios Unidos",
};
// "Engativa" -> "Engativá"; "Martires" -> "Los Mártires"; algo que no es localidad (un barrio) -> null
export const localidadOficial = (l) => (l ? LOCALIDAD_POR_CLAVE[claveLocalidad(l)] || null : null);
// Para mostrar: el nombre oficial si lo es; si no, lo que escribió el taller (por ejemplo, un barrio)
export const nombreLocalidad = (l) => localidadOficial(l) || (typeof l === "string" ? l.trim() : l);

// Localidades oficiales presentes en una lista de talleres, en orden alfabético
export const localidadesDe = (lista = []) =>
  [...new Set(lista.map((t) => localidadOficial(t.localidad)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));

// ── Horarios (siempre en hora de Bogotá, sin importar la zona del visitante) ──
export const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function ahoraEnBogota() {
  const d = new Date(Date.now() - 5 * 60 * 60 * 1000); // Colombia: UTC-5, sin horario de verano
  return { dia: d.getUTCDay(), minutos: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

const aMinutos = (str) => {
  const [hora, periodo] = str.trim().split(/\s+/);
  let [h, m] = hora.split(":").map(Number);
  if (periodo?.toUpperCase() === "PM" && h !== 12) h += 12;
  if (periodo?.toUpperCase() === "AM" && h === 12) h = 0;
  return h * 60 + (m || 0);
};

export const formatoHora = (str) => str.trim().replace(/:00/, "").replace(/\s?([AP])M/i, (_, p) => (p.toUpperCase() === "A" ? " a. m." : " p. m."));

export function rangoDelDia(horario, dia) {
  const entrada = (horario || "").split(",").map((e) => e.trim()).find((e) => e.startsWith(DIAS[dia]));
  if (!entrada) return { tipo: "cerrado" };
  if (/cita/i.test(entrada)) return { tipo: "cita" };
  if (/cerrado/i.test(entrada)) return { tipo: "cerrado" };
  const m = entrada.match(/(\d{1,2}:\d{2}\s?[AP]M)\s*-\s*(\d{1,2}:\d{2}\s?[AP]M)/i);
  if (!m) return { tipo: "desconocido" };
  return { tipo: "rango", abre: m[1], cierra: m[2], desde: aMinutos(m[1]), hasta: aMinutos(m[2]) };
}

// Devuelve { estado: 'abierto' | 'cerrado' | 'cita' | null, texto }
export function estadoHorario(horario, ahora) {
  if (!horario || !ahora) return { estado: null, texto: "" };
  const hoy = rangoDelDia(horario, ahora.dia);
  if (hoy.tipo === "cita") return { estado: "cita", texto: "Atiende con cita previa" };
  if (hoy.tipo === "rango") {
    if (ahora.minutos >= hoy.desde && ahora.minutos < hoy.hasta)
      return { estado: "abierto", texto: `Abierto hasta las ${formatoHora(hoy.cierra)}` };
    if (ahora.minutos < hoy.desde) return { estado: "cerrado", texto: `Abre hoy a las ${formatoHora(hoy.abre)}` };
  }
  // Buscar el próximo día con atención
  for (let i = 1; i <= 7; i++) {
    const dia = (ahora.dia + i) % 7;
    const r = rangoDelDia(horario, dia);
    if (r.tipo === "rango") {
      const cuando = i === 1 ? "mañana" : `el ${["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][dia]}`;
      return { estado: "cerrado", texto: `Abre ${cuando} a las ${formatoHora(r.abre)}` };
    }
  }
  return { estado: "cerrado", texto: "Cerrado" };
}

const NOMBRES_DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// Horario de lunes a domingo, listo para mostrar en una tabla
export function horarioSemana(horario) {
  return [1, 2, 3, 4, 5, 6, 0].map((dia) => {
    const r = rangoDelDia(horario, dia);
    const texto =
      r.tipo === "rango"
        ? `${formatoHora(r.abre)} a ${formatoHora(r.cierra)}`
        : r.tipo === "cita"
        ? "Con cita previa"
        : r.tipo === "cerrado"
        ? "Cerrado"
        : "Sin información";
    return { dia, nombre: NOMBRES_DIAS[dia], texto, tipo: r.tipo, abre: r.abre, cierra: r.cierra };
  });
}

// ── Distancia ──
export function distanciaKm(a, b) {
  if (!a || !b?.lat || !b?.lng) return null;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export const formatoDistancia = (km) => (km == null ? "" : km < 1 ? `a ${Math.round(km * 1000)} m` : `a ${km.toFixed(1).replace(".", ",")} km`);

export function enlaceWhatsapp(taller, servicioLabel) {
  // Usa el WhatsApp del taller; si no tiene, su teléfono; si tampoco, el de Quarks
  const propio = String(taller?.whatsapp || taller?.telefono || "").replace(/\D/g, "");
  const indicativo = String(taller?.indicativo || "+57").replace(/\D/g, "") || "57";
  const numero = !propio ? WHATSAPP_QUARKS : propio.length > 10 ? propio : `${indicativo}${propio}`;
  const texto = `Hola, vi el taller ${taller?.nombre} en Quarks (https://www.quarks.com.co/${taller?.userName})${
    servicioLabel ? ` y necesito un servicio de ${servicioLabel.toLowerCase()}` : ""
  }. ¿Me pueden dar información?`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

// ── Contenido de las secciones del home (también se usa para el SEO) ──

export const SITE_URL = "https://www.quarks.com.co";

// Guías del blog (carpeta /posts, se publican en /blog/[slug])
export const GUIAS = [
  {
    slug: "guia-luz-check-engine-diagnostico-costos",
    titulo: "Luz de check engine: qué significa y cuándo ir al taller",
    resumen: "Qué indica si parpadea o queda fija, sus causas más comunes y cómo resetearla.",
    imagen: "https://res.cloudinary.com/db3veuotr/image/upload/v1773777617/check-engine-luz_gddrqw.webp",
  },
  {
    slug: "guia-falla-sensor-cigueñal-ckp",
    titulo: "Sensor de cigüeñal (CKP): síntomas de falla",
    resumen: "Por qué el carro no arranca en caliente y qué códigos OBD-II revisar.",
    imagen: "https://res.cloudinary.com/db3veuotr/image/upload/v1773805227/image_yq3xe2.jpg",
  },
  {
    slug: "guia-cuerpo-de-aceleracion-automotriz",
    titulo: "Cuerpo de aceleración: fallas y mantenimiento",
    resumen: "Síntomas de falla, limpieza y calibración para que el motor responda bien.",
    imagen: "/cuerpo-aceleracion.webp",
  },
  {
    slug: "guia-tecnica-cremallera-direccion-automotriz",
    titulo: "Cremallera de dirección: ruidos, fugas y fallas",
    resumen: "Cómo diagnosticar problemas en sistemas de dirección hidráulica y eléctrica.",
    imagen: "https://res.cloudinary.com/db3veuotr/image/upload/v1739022738/cremallera-direccion-glosario_vz7j7d.webp",
  },
];

// Herramientas gratuitas que ya existen en el sitio
export const HERRAMIENTAS = [
  { href: "/pico-y-placa-hoy", titulo: "Pico y placa hoy", texto: "Consulta las restricciones de Bogotá, Medellín y Bucaramanga.", icono: "calendar" },
  { href: "/obd2", titulo: "Códigos OBD2", texto: "Busca qué significa el código de error que marca tu escáner.", icono: "scan" },
  { href: "/diagnosticos", titulo: "Diagnósticos", texto: "Revisa fallas comunes y sus soluciones, o haz un diagnóstico de tu carro.", icono: "stethoscope" },
  { href: "/repuestos", titulo: "Repuestos", texto: "Explora el catálogo de repuestos y autopartes por categoría.", icono: "package" },
  { href: "/gasolineras", titulo: "Precio de la gasolina", texto: "Mira precios de combustible y estaciones cercanas en Bogotá.", icono: "fuel" },
  { href: "/glosario-terminos", titulo: "Glosario de autopartes", texto: "Aprende cómo funciona cada pieza de tu carro.", icono: "book" },
];

export const FAQS = [
  {
    p: "¿Cuánto cuesta usar Quarks para buscar un taller?",
    r: "Nada. Buscar talleres, ver sus horarios y servicios y escribirles por WhatsApp es gratis para los conductores.",
  },
  {
    p: "¿Cómo sé si un taller está abierto ahora?",
    r: "Cada tarjeta muestra si el taller está abierto según el horario registrado en su perfil, en hora de Bogotá. En festivos te recomendamos confirmar por WhatsApp antes de ir.",
  },
  {
    p: "¿Cómo encuentro un taller mecánico cerca de mí?",
    r: "Toca “Cerca de mí” en el buscador y permite el acceso a tu ubicación. Los talleres se ordenan por distancia. También puedes filtrar por localidad, como Engativá, Suba o Barrios Unidos.",
  },
  {
    p: "¿Qué servicios puedo encontrar?",
    r: "Mecánica general, frenos, cambio de aceite, suspensión y dirección, motor, latonería y pintura, sistema eléctrico, electrónica y escáner, sincronización, clutch, caja de cambios, alineación y balanceo, aire acondicionado y accesorios.",
  },
  {
    p: "¿De dónde salen las calificaciones de los talleres?",
    r: "De las opiniones que dejan los usuarios en el perfil de cada taller en Quarks. Si un taller todavía no tiene opiniones, lo verás como “Sin calificaciones”.",
  },
  {
    p: "Tengo un taller, ¿cómo aparezco en Quarks?",
    r: "Entra a “Registrar mi taller”, crea el perfil con tus servicios, horario y ubicación, y los conductores podrán encontrarte y escribirte.",
  },
];
