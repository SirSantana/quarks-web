// Datos del flujo "Cotiza con varios talleres" (/cotizar).
// Los trabajos de cada servicio sirven para saber qué necesita la persona
// y para que el taller pueda dar un precio sin tener que preguntar todo de nuevo.
import { SERVICIOS_PAGINA } from "@/src/Components/Servicios/serviciosData";
import { WHATSAPP_QUARKS } from "@/src/Components/HomeV2/utilsTaller";

export const MAX_TALLERES = 3;

// Servicios que se muestran en el paso 1, en orden de demanda real (revisiones 2024-2026)
const ORDEN = [
  "cda",
  "electricos",
  "cambio-de-aceite",
  "frenos",
  "motor",
  "taller-mecanico",
  "latoneria-y-pintura",
  "alineacion-y-balanceo",
  "aire-acondicionado",
  "baterias",
  "clutch",
  "cajas",
  "suspension",
  "peritaje",
  "sincronizacion",
  "electronica",
  "inyeccion",
  "mecanico-a-domicilio",
  "lujos",
];
export const SERVICIOS_COTIZAR = ORDEN.map((slug) => SERVICIOS_PAGINA.find((s) => s.slug === slug)).filter(Boolean);

export const TRABAJOS = {
  cda: ["Revisión técnico-mecánica", "Revisión preventiva antes de la técnico-mecánica"],
  electricos: ["No prende", "La batería se descarga", "Luces", "Vidrios o seguros eléctricos", "Alternador", "Motor de arranque"],
  "cambio-de-aceite": ["Aceite y filtro", "Aceite sintético", "Filtros de aire y combustible", "Mantenimiento por kilometraje"],
  frenos: ["Pastillas delanteras", "Discos", "Bandas traseras", "Líquido de frenos", "Ruido al frenar", "El pedal está blando o duro"],
  motor: ["Ruido en el motor", "Fuga de aceite", "Se recalienta o pierde agua", "Pierde fuerza", "Empaque de culata", "Reparación de motor"],
  "taller-mecanico": ["Revisión general", "Mantenimiento por kilometraje", "Luz encendida en el tablero", "Ruido o vibración", "No sé qué tiene"],
  "latoneria-y-pintura": ["Golpe o abolladura", "Rayones", "Bómper", "Pintura de una pieza", "Pulida y brillada"],
  "alineacion-y-balanceo": ["Alineación", "Balanceo", "Se va hacia un lado", "Vibra el timón", "Cambio de llantas"],
  "aire-acondicionado": ["No enfría", "Carga de gas", "Compresor", "Mal olor"],
  baterias: ["Cambio de batería", "Revisión de carga", "El carro no prende"],
  clutch: ["Cambio de kit de clutch", "El clutch patina", "El pedal está duro", "Guaya o bomba", "Ruido al pisar el clutch"],
  cajas: ["No entran los cambios", "Caja automática con fallas", "Ruido en la caja", "Fuga de aceite de la caja"],
  suspension: ["Amortiguadores", "Terminales y rótulas", "Bujes", "Suena en los huecos", "La dirección está dura"],
  peritaje: ["Peritaje para comprar", "Peritaje para vender"],
  sincronizacion: ["Sincronización completa", "Cambio de bujías", "Limpieza de inyectores", "Alto consumo de gasolina"],
  electronica: ["Testigo de motor encendido", "Escaneo", "Programar llave", "Módulo o computador"],
  inyeccion: ["Limpieza de inyectores", "Inyector dañado", "Bomba de gasolina", "Alto consumo de gasolina"],
  "mecanico-a-domicilio": ["El carro no prende", "Batería", "Revisión en casa u oficina"],
  lujos: ["Sonido", "Polarizado", "Alarma", "Accesorios"],
};

export const EJEMPLOS = {
  frenos: "Ej.: chilla al frenar desde hace una semana, sobre todo en la mañana.",
  motor: "Ej.: suena un traqueteo al encender y se quita cuando calienta.",
  electricos: "Ej.: cuando llueve se bajan las luces y se apaga el radio.",
  cda: "Ej.: me toca la técnico-mecánica este mes y quiero saber el valor.",
  "cambio-de-aceite": "Ej.: voy en 50.000 km y quiero el mantenimiento completo.",
};
export const EJEMPLO_GENERAL = "Ej.: desde cuándo pasa, si suena, si se prendió alguna luz en el tablero.";

export const MARCAS = [
  "Chevrolet", "Renault", "Mazda", "Kia", "Hyundai", "Nissan", "Toyota", "Volkswagen", "Ford", "Suzuki",
  "Chery", "BMW", "Mercedes-Benz", "Audi", "Honda", "Mitsubishi", "Jeep", "Peugeot", "Citroën", "Fiat",
  "JAC", "Great Wall", "Haval", "BYD", "Subaru", "Volvo", "Land Rover", "Otra",
];

const ANIO_ACTUAL = 2027;
export const ANIOS = Array.from({ length: ANIO_ACTUAL - 1984 }, (_, i) => String(ANIO_ACTUAL - i));

export const URGENCIAS = [
  { id: "hoy", label: "Hoy o mañana" },
  { id: "semana", label: "Esta semana" },
  { id: "sin-afan", label: "Sin afán, estoy comparando" },
];

export const urgenciaLabel = (id) => URGENCIAS.find((u) => u.id === id)?.label || "";

// Texto que se guarda en la revisión. La API solo tiene un campo libre (descripcion),
// así que ahí va todo lo que el taller necesita, con etiquetas fáciles de leer.
export function armarDescripcion(f, servicio, numTalleres) {
  const partes = [
    `[Cotización con ${numTalleres} ${numTalleres === 1 ? "taller" : "talleres"} · Quarks]`,
    f.trabajos.length ? `Trabajo: ${f.trabajos.join(", ")}.` : `Servicio: ${servicio.label}.`,
    f.detalle.trim() && `Detalle: ${f.detalle.trim().replace(/([^.!?])$/, "$1.")}`,
    f.kilometraje && `Kilometraje: ${f.kilometraje} km.`,
    f.localidad && `Zona: ${f.localidad}.`,
    f.urgencia && `Para cuándo: ${urgenciaLabel(f.urgencia)}.`,
    `Seguimiento de Quarks: ${f.autorizaSeguimiento ? "autorizado" : "no autorizado"}.`,
  ];
  return partes.filter(Boolean).join(" ");
}

export const vehiculoTexto = (f) => [f.marca !== "Otra" && f.marca, f.modelo.trim(), f.anio].filter(Boolean).join(" ");

// Enlace de WhatsApp al taller con el resumen de la solicitud
// Si hay enlaceRespuesta, el taller puede contestar en Quarks con un precio aproximado o el valor de la revisión
export function whatsappCotizacion(taller, f, servicio, enlaceRespuesta = "") {
  const propio = String(taller?.whatsapp || taller?.telefono || "").replace(/\D/g, "");
  const indicativo = String(taller?.indicativo || "+57").replace(/\D/g, "") || "57";
  const numero = !propio ? WHATSAPP_QUARKS : propio.length > 10 ? propio : `${indicativo}${propio}`;
  const lineas = [
    `Hola, ${taller?.nombre}. Los encontré en Quarks y quiero una cotización:`,
    "",
    `🔧 ${f.trabajos.length ? f.trabajos.join(", ") : servicio.label}`,
    `🚗 ${vehiculoTexto(f)}${f.kilometraje ? `, ${f.kilometraje} km` : ""}`,
    f.detalle.trim() && `📝 ${f.detalle.trim()}`,
    f.urgencia && `📅 ${urgenciaLabel(f.urgencia)}`,
    "",
    "¿Cuánto me costaría y cuándo me pueden atender?",
    enlaceRespuesta ? "" : null,
    enlaceRespuesta ? `Si prefieres, respóndeme aquí con un precio aproximado o lo que cuesta revisarlo: ${enlaceRespuesta}` : null,
  ];
  return `https://wa.me/${numero}?text=${encodeURIComponent(lineas.filter((l) => typeof l === "string").join("\n"))}`;
}
