// Servicios con página propia en /explore/talleres/carro/{slug}/bogota
// - slug: URL oficial (sin tildes). Las variantes con tilde o mayúsculas redirigen aquí.
// - busquedas: textos que se envían a la API (busca coincidencias exactas, por eso van con y sin tilde).
// - claves: palabras (sin tildes) que deben aparecer en los servicios o el nombre del taller.
// - seo: clave del texto en src/data/SeoCategorias.js
// - senales: cuándo conviene llevar el carro a este servicio (conocimiento general, sin precios).
import { normalizar } from "@/src/Components/HomeV2/utilsTaller";

export const SERVICIOS_PAGINA = [
  {
    slug: "taller-mecanico",
    label: "Mecánica general",
    titulo: "Talleres mecánicos",
    icono: "/mecanica-basica.webp",
    busquedas: ["taller mecanico", "taller mecánico", "mecanica basica", "mecánica básica", "mecanica avanzada", "mecánica avanzada"],
    claves: ["taller mecanico", "mecanica basica", "mecanica avanzada", "mecanica general"],
    senales: [
      "Se encendió una luz de advertencia en el tablero",
      "El carro hace ruidos o vibra más de lo normal",
      "Toca la revisión de mantenimiento según el kilometraje",
      "Vas a salir a carretera y quieres una revisión general",
    ],
  },
  {
    slug: "cambio-de-aceite",
    label: "Cambio de aceite",
    titulo: "Talleres de cambio de aceite",
    icono: "/servicio-cambio-aceite.webp",
    busquedas: ["aceite"],
    claves: ["aceite"],
    seo: "cambio-de-aceite",
    senales: [
      "Ya pasaste el kilometraje que indica el manual o la etiqueta del último cambio",
      "Se encendió el testigo de presión de aceite",
      "El aceite en la varilla se ve muy oscuro o está por debajo del mínimo",
      "El motor suena más fuerte de lo habitual",
    ],
  },
  {
    slug: "frenos",
    label: "Frenos",
    titulo: "Talleres de frenos",
    icono: "/servicio-frenos.webp",
    busquedas: ["frenos"],
    claves: ["freno"],
    seo: "frenos",
    senales: [
      "Chirridos o rechinidos al frenar",
      "El pedal se siente esponjoso o baja más de lo normal",
      "El carro se va hacia un lado cuando frenas",
      "Vibraciones en el volante o el pedal al frenar",
    ],
  },
  {
    slug: "suspension",
    label: "Suspensión y dirección",
    titulo: "Talleres de suspensión",
    icono: "/servicio-suspension.webp",
    busquedas: ["suspension", "suspensión", "amortiguador", "direccion", "dirección"],
    claves: ["suspension", "amortiguador", "direccion"],
    seo: "suspensión",
    senales: [
      "Golpes o traqueteos al pasar por huecos y policías acostados",
      "El carro rebota mucho o se inclina en las curvas",
      "Desgaste disparejo de las llantas",
      "El volante se siente flojo, duro o vibra",
    ],
  },
  {
    slug: "motor",
    label: "Motor",
    titulo: "Talleres de motor",
    icono: "/servicio-motor.webp",
    busquedas: ["motor", "culata"],
    claves: ["motor", "culata"],
    seo: "motor",
    senales: [
      "Pérdida de fuerza, sobre todo en subidas",
      "Humo azul, blanco o negro por el exosto",
      "El motor se recalienta o consume aceite",
      "Se encendió la luz de check engine",
    ],
  },
  {
    slug: "clutch",
    label: "Clutch",
    titulo: "Talleres de clutch",
    icono: "/servicio-clutch.webp",
    busquedas: ["clutch", "embrague"],
    claves: ["clutch", "embrague"],
    seo: "clutch",
    senales: [
      "El carro patina: el motor se acelera pero no avanza igual",
      "Cuesta meter los cambios",
      "El pedal está duro, muy suave o agarra muy arriba",
      "Olor a quemado después de subir pendientes",
    ],
  },
  {
    slug: "cajas",
    label: "Caja y transmisión",
    titulo: "Talleres de caja y transmisión",
    icono: "/servicio-cajas.webp",
    busquedas: ["caja", "transmision", "transmisión"],
    claves: ["caja", "transmision"],
    seo: "cajas",
    senales: [
      "Golpes o tirones al hacer los cambios",
      "La caja automática se demora en pasar el cambio",
      "Ruidos o zumbidos que cambian con la marcha",
      "Manchas de aceite rojizo debajo del carro",
    ],
  },
  {
    slug: "alineacion-y-balanceo",
    label: "Alineación y balanceo",
    titulo: "Talleres de alineación y balanceo",
    icono: "/servicio-llantas.webp",
    busquedas: ["alineacion", "alineación", "balanceo"],
    claves: ["alineacion", "balanceo"],
    seo: "alineación-y-balanceo",
    senales: [
      "El carro se va hacia un lado con el volante derecho",
      "Vibración en el volante a cierta velocidad",
      "Las llantas se gastan más de un lado",
      "Acabas de cambiar llantas o de golpear un hueco fuerte",
    ],
  },
  {
    slug: "latoneria-y-pintura",
    label: "Latonería y pintura",
    titulo: "Talleres de latonería y pintura",
    icono: "/servicio-carroceria.webp",
    busquedas: ["latoneria", "latonería", "pintura"],
    claves: ["latoneria", "pintura"],
    seo: "latoneria-y-pintura",
    senales: [
      "Abolladuras o rayones después de un choque",
      "Pintura opaca, quemada por el sol o con óxido",
      "Necesitas arreglar el carro antes de venderlo",
      "Reparaciones que cubre el seguro",
    ],
  },
  {
    slug: "electricos",
    label: "Eléctricos",
    titulo: "Talleres eléctricos",
    icono: "/servicio-electrico.webp",
    busquedas: ["electricos", "eléctricos", "electrico", "eléctrico"],
    claves: ["electric"],
    seo: "eléctricos",
    senales: [
      "Al carro le cuesta prender o la batería se descarga",
      "Luces que titilan o no encienden",
      "Fallan los vidrios eléctricos, el pito o el radio",
      "Se funden fusibles con frecuencia",
    ],
  },
  {
    slug: "electronica",
    label: "Electrónica y escáner",
    titulo: "Talleres de electrónica automotriz",
    icono: "/servicio-electronico.webp",
    busquedas: ["electronica", "electrónica", "escaner", "escáner"],
    claves: ["electronic", "escaner"],
    seo: "electronica",
    senales: [
      "La luz de check engine está encendida",
      "Necesitas leer o borrar códigos de falla con escáner",
      "El tablero muestra mensajes de error",
      "Fallas intermitentes que nadie ha podido encontrar",
    ],
  },
  {
    slug: "sincronizacion",
    label: "Sincronización",
    titulo: "Talleres de sincronización",
    icono: "/Sincronizacion.webp",
    busquedas: ["sincronizacion", "sincronización"],
    claves: ["sincronizacion"],
    seo: "sincronizacion",
    senales: [
      "El motor tiembla en mínimo o se apaga",
      "Aumentó el consumo de gasolina",
      "Le cuesta prender en las mañanas",
      "Toca el mantenimiento de bujías y filtros",
    ],
  },
  {
    slug: "inyeccion",
    label: "Inyección",
    titulo: "Talleres de inyección",
    icono: "/servicio-inyeccion.webp",
    busquedas: ["inyeccion", "inyección", "inyectores"],
    claves: ["inyeccion", "inyector"],
    seo: "inyeccion",
    senales: [
      "Tirones o pérdida de potencia al acelerar",
      "Olor a gasolina o consumo más alto",
      "El motor falla en frío",
      "Mantenimiento o limpieza de inyectores",
    ],
  },
  {
    slug: "aire-acondicionado",
    label: "Aire acondicionado",
    titulo: "Talleres de aire acondicionado",
    icono: "/servicio-aire.webp",
    busquedas: ["aire acondicionado"],
    claves: ["aire acondicionado"],
    seo: "aire-acondicionado",
    senales: [
      "El aire no enfría o enfría muy poco",
      "Sale mal olor por las rejillas",
      "Los vidrios se empañan y no se desempañan",
      "Ruidos al encender el aire",
    ],
  },
  {
    slug: "baterias",
    label: "Baterías",
    titulo: "Talleres de baterías",
    icono: "/servicio-bateria.webp",
    busquedas: ["bateria", "batería", "baterias", "baterías"],
    claves: ["bateria"],
    seo: "baterias",
    senales: [
      "El arranque se siente lento o el carro no prende",
      "Tuviste que pasar corriente más de una vez",
      "La batería tiene más de tres o cuatro años",
      "Bornes sulfatados (polvo blanco o verde)",
    ],
  },
  {
    slug: "lujos",
    label: "Accesorios y lujos",
    titulo: "Talleres de accesorios y lujos",
    icono: "/servicio-lujos.webp",
    busquedas: ["lujos", "accesorios", "sonido", "polarizado"],
    claves: ["lujo", "accesorio", "sonido", "polarizado", "alarma"],
    seo: "lujos",
    senales: [
      "Quieres instalar sonido, alarma o cámara de reversa",
      "Polarizado o películas de seguridad",
      "Luces LED, exploradoras o accesorios exteriores",
      "Personalizar el interior del carro",
    ],
  },
  {
    slug: "cda",
    label: "Revisión técnico-mecánica",
    titulo: "CDA y revisión técnico-mecánica",
    icono: "/tecnicomecanica.png",
    busquedas: ["cda", "tecnico mecanica", "técnico mecánica", "tecnicomecanica"],
    claves: ["cda", "tecnico mecanica", "tecnicomecanica"],
    seo: "cda",
    senales: [
      "Se acerca la fecha de vencimiento de tu revisión",
      "Quieres hacer una prerrevisión antes de ir al CDA",
      "El carro no pasó la revisión y debes corregir fallas",
      "Compraste un carro usado y necesitas ponerlo al día",
    ],
  },
  {
    slug: "mecanico-a-domicilio",
    label: "Mecánico a domicilio",
    titulo: "Mecánicos a domicilio",
    icono: "/mecanico.webp",
    busquedas: ["domicilio"],
    claves: ["domicilio"],
    senales: [
      "El carro no prende y no puedes llevarlo al taller",
      "Necesitas un diagnóstico rápido en tu casa u oficina",
      "Mantenimientos sencillos sin perder tiempo",
      "Varado en la vía dentro de la ciudad",
    ],
  },
  {
    slug: "peritaje",
    label: "Peritaje",
    titulo: "Peritaje de carros",
    icono: "/peritaje.webp",
    busquedas: ["peritaje"],
    claves: ["peritaje"],
    senales: [
      "Vas a comprar un carro usado",
      "Quieres saber el estado real del carro antes de venderlo",
      "Necesitas un concepto técnico para una aseguradora",
      "Dudas sobre golpes o reparaciones anteriores",
    ],
  },
];

// Variantes antiguas que deben llevar a la URL oficial
const ALIAS = {
  "tecnico-mecanica": "cda",
  "mecanica-basica": "taller-mecanico",
  "mecanica-avanzada": "taller-mecanico",
  "correas": "motor",
  "direccion": "suspension",
  "direccion-y-suspension": "suspension",
};

export const slugOficial = (slug = "") => {
  const s = normalizar(decodeURIComponent(String(slug))).replace(/\s+/g, "-");
  return ALIAS[s] || s;
};

export const servicioPorSlug = (slug) => SERVICIOS_PAGINA.find((x) => x.slug === slugOficial(slug)) || null;

export const urlServicio = (slug, ciudad = "bogota") => `/explore/talleres/carro/${slug}/${ciudad}`;

// ¿El taller ofrece este servicio? (revisa servicios y nombre, sin tildes)
export const ofreceServicio = (taller, servicio) => {
  const texto = normalizar([taller?.nombre, ...(taller?.categorias || [])].join(" | "));
  return servicio.claves.some((k) => texto.includes(k));
};
