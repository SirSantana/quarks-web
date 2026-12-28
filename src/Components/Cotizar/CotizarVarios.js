// "Pide precio a varios talleres": la persona cuenta qué necesita, qué carro tiene y dónde está,
// y elige hasta 3 talleres que hacen ese trabajo. Se registra una solicitud por taller.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client";
import { ArrowLeft, Check, MapPin, Star, Info, ChevronDown, ShieldCheck, MessageCircle, BadgeCheck, Copy } from "lucide-react";
import { CREATE_SOLICITUD_SERVICIO, CREAR_SOLICITUD_COTIZACION } from "@/graphql/mutations";
import { enlaceResponder, rutaMisCotizaciones, enlaceMisCotizaciones } from "./respuestas";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { nombreLocalidad, formatoDistancia, localidadOficial } from "@/src/Components/HomeV2/utilsTaller";
import { ofreceServicio, servicioPorSlug } from "@/src/Components/Servicios/serviciosData";
import {
  SERVICIOS_COTIZAR,
  TRABAJOS,
  EJEMPLOS,
  EJEMPLO_GENERAL,
  MARCAS,
  ANIOS,
  URGENCIAS,
  MAX_TALLERES,
  armarDescripcion,
  vehiculoTexto,
  whatsappCotizacion,
  urgenciaLabel,
} from "./cotizarData";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const campo = "w-full h-12 px-4 rounded-xl border border-[#DCE3EF] bg-white text-[16px] text-[#0F1B33] placeholder:text-[#9AA6B8] focus:outline-none focus:border-[#407BFF] focus:ring-4 focus:ring-[#407BFF]/15";
const etiqueta = "block text-[14px] font-medium text-[#0F1B33] mb-2";
const tituloPaso = "block text-[19px] sm:text-[22px] leading-snug font-medium tracking-[-0.018em] text-[#0F1B33]";
const ayudaPaso = "mt-2 text-[15px] leading-relaxed text-[#556070]";
const bloque = "mt-14 sm:mt-16";
// Un solo azul para todo lo elegido; borde gris neutro para lo que no
const elegible = (activo) => (activo ? "border-[#2F6BFF] ring-1 ring-[#2F6BFF] bg-white" : "border-[#E4EAF4] bg-white hover:border-[#C5CFDF]");
const enlace = `font-medium text-[#2F6BFF] hover:text-[#1F56D6] underline-offset-4 hover:underline ${foco}`;
const PASOS = ["Qué necesitas", "Tu carro", "Talleres"];
const SERVICIOS_VISIBLES = 8;

// Marcas con logo en /public, en orden de cuántas hay en Bogotá
const MARCAS_LOGO = [
  ["Chevrolet", "Chevrolet"], ["Renault", "Renault"], ["Mazda", "Mazda"], ["Kia", "Kia"], ["Toyota", "Toyota"],
  ["Nissan", "Nissan"], ["Hyundai", "Hyundai"], ["Volkswagen", "Volkswagen"], ["Ford", "Ford"], ["Suzuki", "Suzuki"],
];
const OTRAS_MARCAS = MARCAS.filter((m) => !MARCAS_LOGO.some(([n]) => n === m));
const AYUDA_URGENCIA = { hoy: "Es urgente", semana: "Puedo esperar unos días", "sin-afan": "Quiero comparar precios" };

function WhatsappIcono({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" />
    </svg>
  );
}

function Error({ children, id }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-[14px] text-[#B42318]">
      {children}
    </p>
  );
}

// Foto de un taller con respaldo si no carga
function FotoTaller({ src, className }) {
  const [fallo, setFallo] = useState(false);
  const ref = useRef(null);
  // Si la foto falló antes de que la página cargara React, onError no se entera
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFallo(true);
  }, []);
  const usar = src && !fallo;
  return (
    <img
      ref={ref}
      src={usar ? src : "/taller-ilustration.webp"}
      alt=""
      loading="lazy"
      onError={() => setFallo(true)}
      className={`${className} bg-[#EEF4FF] ${usar ? "object-cover" : "object-contain p-1.5"}`}
    />
  );
}

// Pasos numerados (sí son una secuencia). Los ya hechos se pueden tocar para volver.
function Progreso({ paso, irA }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3" aria-label="Progreso">
      {PASOS.map((nombre, i) => {
        const n = i + 1;
        const hecho = n < paso;
        const actual = n === paso;
        const contenido = (
          <>
            <span
              className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-medium shrink-0 transition-colors motion-reduce:transition-none ${
                hecho ? "bg-white border border-[#2F6BFF] text-[#2F6BFF]" : actual ? "bg-[#2F6BFF] text-white" : "bg-white border border-[#DCE3EF] text-[#556070]"
              }`}
              aria-hidden="true"
            >
              {hecho ? <Check size={14} strokeWidth={2.5} /> : n}
            </span>
            <span className={`text-[14px] ${actual ? "text-[#0F1B33] font-medium" : "text-[#556070]"} ${actual ? "" : "hidden sm:inline"}`}>{nombre}</span>
          </>
        );
        return (
          <li key={nombre} className="flex items-center gap-2 sm:gap-3 min-w-0" aria-current={actual ? "step" : undefined}>
            {hecho ? (
              <button type="button" onClick={() => irA(n)} className={`flex items-center gap-2 rounded-full hover:opacity-80 ${foco}`} aria-label={`Volver a ${nombre}`}>
                {contenido}
              </button>
            ) : (
              <span className="flex items-center gap-2">{contenido}</span>
            )}
            {n < PASOS.length && <span className={`w-6 sm:w-10 h-px ${hecho ? "bg-[#2F6BFF]" : "bg-[#DCE3EF]"}`} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

export default function CotizarVarios({ actual = null, servicioInicial = "", localidades = [] }) {
  const LOCALIDADES = localidades;
  const [paso, setPaso] = useState(1);
  const [errores, setErrores] = useState({});
  const [f, setF] = useState({
    servicio: servicioPorSlug(servicioInicial)?.slug || "",
    trabajos: [],
    detalle: "",
    marca: "",
    modelo: "",
    anio: "",
    kilometraje: "",
    localidad: LOCALIDADES.includes(localidadOficial(actual?.localidad)) ? localidadOficial(actual?.localidad) : "",
    urgencia: "",
    celular: "",
    indicativo: "+57",
    nombre: "",
    autorizaSeguimiento: false,
  });
  const [sugeridos, setSugeridos] = useState({ estado: "inicial", lista: [] });
  const [elegidos, setElegidos] = useState([]);
  const [envio, setEnvio] = useState({ estado: "inicial", ok: [], fallidos: [], enlaces: {}, tokenCliente: null });
  const [copiado, setCopiado] = useState(false);
  const [verTodosServicios, setVerTodosServicios] = useState(() => SERVICIOS_COTIZAR.findIndex((s) => s.slug === servicioPorSlug(servicioInicial)?.slug) >= SERVICIOS_VISIBLES);
  const [crearSolicitud] = useMutation(CREATE_SOLICITUD_SERVICIO);
  const [crearCotizacion] = useMutation(CREAR_SOLICITUD_COTIZACION);

  const servicio = useMemo(() => SERVICIOS_COTIZAR.find((s) => s.slug === f.servicio) || null, [f.servicio]);
  const actualOfrece = Boolean(actual && servicio && ofreceServicio(actual, servicio));
  const cambiar = (campoNombre, valor) => {
    setF((prev) => ({ ...prev, [campoNombre]: valor }));
    setErrores((prev) => ({ ...prev, [campoNombre]: null }));
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [paso, envio.estado]);

  // Busca los talleres al llegar al paso 3 (o si cambió el servicio o la zona)
  const claveBusqueda = `${f.servicio}|${f.localidad}`;
  useEffect(() => {
    if (paso !== 3 || !servicio) return;
    let cancelado = false;
    setSugeridos({ estado: "cargando", lista: [] });
    const params = new URLSearchParams({ servicio: servicio.slug, localidad: f.localidad || "" });
    if (actual?.userName) params.set("excluir", actual.userName);
    if (actual?.lat && actual?.lng) {
      params.set("lat", actual.lat);
      params.set("lng", actual.lng);
    }
    fetch(`/api/cotizar/talleres?${params}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (cancelado) return;
        const lista = d.talleres || [];
        setSugeridos({ estado: "listo", lista });
        const inicial = [...(actual && actualOfrece ? [actual.id] : []), ...lista.map((t) => t.id)].slice(0, MAX_TALLERES);
        setElegidos(inicial);
      })
      .catch(() => !cancelado && setSugeridos({ estado: "error", lista: [] }));
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso, claveBusqueda]);

  const opciones = useMemo(() => {
    const lista = sugeridos.lista.map((t) => ({ ...t, esActual: false }));
    return actual ? [{ ...actual, esActual: true }, ...lista] : lista;
  }, [sugeridos.lista, actual]);
  const elegidosLista = opciones.filter((t) => elegidos.includes(t.id));

  const alternar = (id) => {
    setErrores((prev) => ({ ...prev, talleres: null }));
    setElegidos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_TALLERES ? prev : [...prev, id]));
  };

  // ── Validación por paso ──
  function validar(n) {
    const e = {};
    if (n === 1) {
      if (!servicio) e.servicio = "Elige el servicio que necesitas.";
      else if (!f.trabajos.length && f.detalle.trim().length < 10) e.detalle = "Marca al menos una opción o cuéntanos en pocas palabras qué pasa.";
    }
    if (n === 2) {
      if (!f.marca) e.marca = "Elige la marca de tu carro.";
      if (!f.modelo.trim()) e.modelo = "Escribe el modelo, por ejemplo Spark o Duster.";
      if (!f.anio) e.anio = "Elige el año.";
      if (!f.localidad) e.localidad = "Elige la zona donde quieres el servicio.";
      if (!f.urgencia) e.urgencia = "Dinos para cuándo lo necesitas.";
    }
    if (n === 3) {
      if (!elegidos.length) e.talleres = "Elige al menos un taller.";
      const digitos = f.celular.replace(/\D/g, "");
      if (digitos.length < 10) e.celular = "Escribe un celular de 10 dígitos para que el taller te responda.";
    }
    setErrores(e);
    // Lleva a la persona al primer campo con error
    const primero = Object.keys(e)[0];
    if (primero && typeof document !== "undefined") {
      requestAnimationFrame(() => document.getElementById(`campo-${primero}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
    return Object.keys(e).length === 0;
  }

  const siguiente = () => validar(paso) && setPaso((p) => p + 1);
  const atras = () => {
    setErrores({});
    setPaso((p) => p - 1);
  };

  async function enviar() {
    if (!validar(3)) return;
    setEnvio({ estado: "enviando", ok: [], fallidos: [], enlaces: {}, tokenCliente: null });
    const destino = opciones.filter((t) => elegidos.includes(t.id));
    const descripcion = armarDescripcion(f, servicio, destino.length);
    const celular = f.celular.replace(/\D/g, "");

    // Forma nueva: una sola solicitud con un enlace por taller para responder en Quarks
    try {
      const { data } = await crearCotizacion({
        variables: {
          input: {
            talleres: destino.map((t) => t.id),
            servicio: servicio.label,
            trabajos: f.trabajos,
            detalle: f.detalle.trim(),
            marca: f.marca,
            modelo: f.modelo.trim(),
            anio: f.anio,
            kilometraje: f.kilometraje,
            localidad: f.localidad,
            urgencia: f.urgencia,
            celular,
            indicativo: f.indicativo,
            nombre: f.nombre.trim() || undefined,
            descripcion,
            autorizaSeguimiento: f.autorizaSeguimiento,
          },
        },
      });
      const r = data?.crearSolicitudCotizacion;
      const enlaces = Object.fromEntries((r?.talleres || []).map((t) => [String(t.almacen), enlaceResponder(t.token)]));
      const ok = destino.filter((t) => enlaces[String(t.id)]);
      const fallidos = destino.filter((t) => !enlaces[String(t.id)]);
      setEnvio({ estado: ok.length ? "enviado" : "error", ok, fallidos, enlaces, tokenCliente: r?.tokenCliente || null });
      return;
    } catch (error) {
      // Si la API todavía no tiene la forma nueva, se usa la de antes (una revisión por taller, sin enlaces)
      const sinSoporte = /Cannot query field|Unknown type/i.test(error?.message || "") || error?.networkError?.statusCode === 400;
      if (!sinSoporte) {
        setEnvio({ estado: "error", ok: [], fallidos: destino, enlaces: {}, tokenCliente: null });
        return;
      }
    }

    const resultados = await Promise.allSettled(
      destino.map((t) =>
        crearSolicitud({
          variables: {
            almacen: t.id,
            servicios: [servicio.label],
            marca: f.marca,
            referencia: [f.modelo.trim(), f.anio].filter(Boolean).join(" "),
            descripcion,
            celular,
            indicativo: f.indicativo,
            nombre: f.nombre.trim() || undefined,
          },
        })
      )
    );
    const ok = destino.filter((_, i) => resultados[i].status === "fulfilled");
    const fallidos = destino.filter((_, i) => resultados[i].status === "rejected");
    setEnvio({ estado: ok.length ? "enviado" : "error", ok, fallidos, enlaces: {}, tokenCliente: null });
  }

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(enlaceMisCotizaciones(envio.tokenCliente));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  const textoBoton =
    paso < 3
      ? "Continuar"
      : envio.estado === "enviando"
      ? "Enviando…"
      : elegidos.length
      ? `Pedir precio a ${elegidos.length} ${elegidos.length === 1 ? "taller" : "talleres"}`
      : "Pedir precio";
  const accionPrincipal = paso < 3 ? siguiente : enviar;
  const deshabilitado = paso === 3 && (envio.estado === "enviando" || sugeridos.estado !== "listo");

  // ───────── Pantalla final ─────────
  if (envio.estado === "enviado") {
    return (
      <div className="bg-white text-[#0F1B33] min-h-screen">
        <Encabezado enInicio={false} />
        <header className="bg-[#F5F8FF]">
          <div className="max-w-[760px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-10 sm:pb-14">
            <span className="w-12 h-12 rounded-full bg-[#DDF3E8] text-[#12805C] grid place-items-center" aria-hidden="true">
              <Check size={24} strokeWidth={2.5} />
            </span>
            <h1 className="mt-6 text-[28px] sm:text-[40px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
              Tu solicitud llegó a {envio.ok.length} {envio.ok.length === 1 ? "taller" : "talleres"}
            </h1>
            <p className="mt-4 text-[16px] sm:text-[17px] leading-relaxed text-[#556070] max-w-[560px]">
              {envio.tokenCliente
                ? "Ahora escríbele a cada uno por WhatsApp. El mensaje ya lleva tu carro, lo que necesitas y un enlace para que te respondan en Quarks."
                : "Ahora escríbele a cada uno por WhatsApp. El mensaje ya lleva tu carro y lo que necesitas."}
            </p>
          </div>
        </header>

        <main className="max-w-[760px] mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
          <ul>
            {envio.ok.map((t) => (
              <li key={t.id} className="flex items-center gap-4 py-4 border-b border-[#E8EDF5] first:border-t">
                <FotoTaller src={t.fotoperfil} className="w-14 h-14 sm:w-16 sm:h-16 rounded-[14px] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[16px] truncate">{t.nombre}</p>
                  {t.localidad && <p className="text-[14px] text-[#556070]">{nombreLocalidad(t.localidad)}</p>}
                </div>
                <a
                  href={whatsappCotizacion(t, f, servicio, envio.enlaces[String(t.id)])}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Escribir a ${t.nombre} por WhatsApp`}
                  className={`h-11 px-4 rounded-[12px] bg-[#2F6BFF] text-white text-[14.5px] font-medium inline-flex items-center gap-2 hover:bg-[#1F56D6] shrink-0 ${foco}`}
                >
                  <WhatsappIcono size={17} /> <span className="hidden sm:inline">Escribir</span>
                </a>
              </li>
            ))}
          </ul>

          {envio.fallidos.length > 0 && (
            <p className="mt-4 text-[14px] text-[#B42318]">
              No pudimos registrar la solicitud para {envio.fallidos.map((t) => t.nombre).join(", ")}. Puedes escribirles directamente desde su perfil.
            </p>
          )}

          {envio.tokenCliente && (
            <section className="mt-10 rounded-[20px] bg-[#F5F8FF] px-5 py-6 sm:px-8 sm:py-7" aria-labelledby="t-respuestas">
              <h2 id="t-respuestas" className={tituloPaso}>Mira las respuestas en un solo lugar</h2>
              <p className={ayudaPaso}>
                Los talleres pueden contestarte en Quarks con un precio aproximado o lo que cuesta revisar el carro. Guarda este enlace para volver cuando quieras.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  href={rutaMisCotizaciones(envio.tokenCliente)}
                  className={`h-12 px-5 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium inline-flex items-center hover:bg-[#1F56D6] ${foco}`}
                >
                  Ver respuestas
                </Link>
                <button
                  type="button"
                  onClick={copiarEnlace}
                  className={`h-12 px-5 rounded-[14px] bg-white border border-[#D5DEEE] text-[15px] font-medium inline-flex items-center gap-2 hover:border-[#C5CFDF] ${foco}`}
                >
                  {copiado ? <Check size={17} className="text-[#2F6BFF]" aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                  {copiado ? "Enlace copiado" : "Copiar enlace"}
                </button>
              </div>
              <p className="sr-only" aria-live="polite">{copiado ? "Enlace copiado" : ""}</p>
            </section>
          )}

          <section className="mt-14" aria-labelledby="t-comparar">
            <h2 id="t-comparar" className={tituloPaso}>Cuando te respondan, compara bien</h2>
            <ul className="mt-5 grid gap-4 text-[16px] leading-relaxed text-[#3B475C]">
              {[
                "Pide el precio del repuesto y el de la mano de obra por separado.",
                "Pregunta si el repuesto es original, homologado o genérico, y cuánta garantía dan.",
                "Si te dan precios muy distintos, pregunta qué incluye cada uno antes de decidir.",
              ].map((c) => (
                <li key={c} className="flex gap-3">
                  <Check size={18} className="mt-1 text-[#2F6BFF] shrink-0" aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
            {f.autorizaSeguimiento && (
              <p className="mt-8 pt-6 border-t border-[#F0F3F9] text-[15px] text-[#556070]">
                En dos días te escribimos por WhatsApp para saber si te respondieron y cuánto te cotizaron.
              </p>
            )}
          </section>

          <div className="mt-12 flex flex-wrap gap-3">
            {actual?.userName && (
              <Link href={`/${actual.userName}`} className={`h-11 px-5 rounded-[12px] border border-[#D5DEEE] text-[14.5px] font-medium inline-flex items-center hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}>
                Volver a {actual.nombre}
              </Link>
            )}
            <Link href="/" className={`h-11 px-5 rounded-[12px] border border-[#D5DEEE] text-[14.5px] font-medium inline-flex items-center hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}>
              Ir al inicio
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ───────── Resumen (columna derecha en escritorio) ─────────
  const filasResumen = [
    { n: 1, label: "Servicio", valor: servicio ? [servicio.label, f.trabajos.length ? f.trabajos.join(", ") : ""].filter(Boolean).join(": ") : "" },
    { n: 2, label: "Carro", valor: vehiculoTexto(f) + (f.kilometraje ? `, ${f.kilometraje} km` : "") },
    { n: 2, label: "Zona", valor: f.localidad ? nombreLocalidad(f.localidad) : "" },
    { n: 2, label: "Para cuándo", valor: urgenciaLabel(f.urgencia) },
  ];

  const servicioLista = verTodosServicios ? SERVICIOS_COTIZAR : SERVICIOS_COTIZAR.slice(0, SERVICIOS_VISIBLES);

  // ───────── Formulario ─────────
  return (
    <div className="bg-white text-[#0F1B33] min-h-screen pb-24 sm:pb-0">
      <Encabezado enInicio={false} />

      <header className="bg-[#F5F8FF]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-8 sm:pb-12">
          {actual?.userName && (
            <Link href={`/${actual.userName}`} className="inline-flex items-center gap-1.5 text-[14px] text-[#556070] hover:text-[#2F6BFF]">
              <ArrowLeft size={15} aria-hidden="true" /> Volver a {actual.nombre}
            </Link>
          )}
          <h1 className={`${actual?.userName ? "mt-5 sm:mt-6" : "mt-1"} text-[28px] sm:text-[40px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance max-w-[720px]`}>
            Pide precio a {MAX_TALLERES} talleres a la vez
          </h1>
          <p className="mt-3 text-[15px] sm:text-[17px] leading-relaxed text-[#556070] max-w-[600px]">
            Cuéntanos qué necesita tu carro y elige los talleres. Te responden por WhatsApp para que compares.
          </p>
          <div className="mt-7 sm:mt-9">
            <Progreso
              paso={paso}
              irA={(n) => {
                setErrores({});
                setPaso(n);
              }}
            />
          </div>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-16 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
        <div className="min-w-0 max-w-[680px]">
          {/* ── Paso 1 ── */}
          {paso === 1 && (
            <>
              <fieldset id="campo-servicio">
                <legend className={tituloPaso}>¿Qué servicio necesitas?</legend>
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {servicioLista.map((s) => {
                    const activo = f.servicio === s.slug;
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => {
                          setF((prev) => ({ ...prev, servicio: s.slug, trabajos: prev.servicio === s.slug ? prev.trabajos : [] }));
                          setErrores((prev) => ({ ...prev, servicio: null, detalle: null }));
                        }}
                        className={`relative min-h-[96px] p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-2 transition-colors motion-reduce:transition-none ${foco} ${
                          elegible(activo)
                        }`}
                      >
                        {s.icono ? (
                          <img src={s.icono} alt="" className="w-9 h-9 object-contain" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
                        ) : (
                          <span className="w-9 h-9" aria-hidden="true" />
                        )}
                        <span className={`text-[14.5px] leading-snug ${activo ? "text-[#0F1B33] font-medium" : "text-[#3B475C]"}`}>{s.label}</span>
                        {activo && (
                          <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#2F6BFF] text-white grid place-items-center" aria-hidden="true">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {SERVICIOS_COTIZAR.length > SERVICIOS_VISIBLES && (
                  <button type="button" onClick={() => setVerTodosServicios((v) => !v)} className={`mt-4 inline-flex items-center gap-1 text-[15px] ${enlace}`} aria-expanded={verTodosServicios}>
                    {verTodosServicios ? "Ver menos" : `Ver los ${SERVICIOS_COTIZAR.length} servicios`}
                    <ChevronDown size={16} className={verTodosServicios ? "rotate-180" : ""} aria-hidden="true" />
                  </button>
                )}
                <Error>{errores.servicio}</Error>
              </fieldset>

              {servicio && (
                <>
                  <fieldset className={bloque} id="campo-detalle">
                    <legend className={tituloPaso}>¿Qué le pasa o qué quieres hacerle?</legend>
                    <p className={ayudaPaso}>Marca todas las que apliquen.</p>
                    <div className="mt-6 flex flex-wrap gap-2.5">
                      {(TRABAJOS[servicio.slug] || []).map((t) => {
                        const activo = f.trabajos.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            aria-pressed={activo}
                            onClick={() => {
                              cambiar("trabajos", activo ? f.trabajos.filter((x) => x !== t) : [...f.trabajos, t]);
                              setErrores((prev) => ({ ...prev, detalle: null }));
                            }}
                            className={`h-10 px-4 rounded-full border text-[14px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${foco} ${
                              activo ? "border-[#2F6BFF] bg-[#2F6BFF] text-white font-medium" : "border-[#DCE3EF] bg-white text-[#3B475C] hover:border-[#C5CFDF] hover:text-[#0F1B33]"
                            }`}
                          >
                            {activo && <Check size={14} aria-hidden="true" />}
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="mt-10">
                    <label htmlFor="detalle" className={etiqueta}>
                      Cuéntale al taller qué pasa <span className="font-normal text-[#556070]">(opcional si marcaste arriba)</span>
                    </label>
                    <textarea
                      id="detalle"
                      rows={4}
                      maxLength={600}
                      value={f.detalle}
                      onChange={(e) => cambiar("detalle", e.target.value)}
                      placeholder={EJEMPLOS[servicio.slug] || EJEMPLO_GENERAL}
                      aria-describedby="detalle-ayuda"
                      className={`${campo} h-auto py-3 leading-relaxed resize-y`}
                    />
                    <div id="detalle-ayuda" className="mt-2 flex justify-between gap-4 text-[13px] text-[#556070]">
                      <span>Entre más detalle, más exacto el precio.</span>
                      <span className="tabular-nums shrink-0">{f.detalle.length}/600</span>
                    </div>
                    <Error>{errores.detalle}</Error>
                  </div>

                  <p className="mt-10 text-[15px] text-[#556070]">
                    ¿No sabes qué tiene tu carro?{" "}
                    <Link href="/diagnostico" className={enlace}>
                      Haz el diagnóstico gratis
                    </Link>
                  </p>
                </>
              )}
            </>
          )}

          {/* ── Paso 2 ── */}
          {paso === 2 && (
            <>
              <fieldset id="campo-marca">
                <legend className={tituloPaso}>¿Qué carro tienes?</legend>
                <div className="mt-6 grid grid-cols-5 gap-2 sm:gap-3">
                  {MARCAS_LOGO.map(([nombre, archivo]) => {
                    const activo = f.marca === nombre;
                    return (
                      <button
                        key={nombre}
                        type="button"
                        aria-pressed={activo}
                        aria-label={nombre}
                        onClick={() => cambiar("marca", nombre)}
                        className={`relative aspect-square sm:aspect-auto sm:h-[84px] rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-colors motion-reduce:transition-none ${foco} ${
                          elegible(activo)
                        }`}
                      >
                        <img src={`/${archivo}.webp`} alt="" className="w-8 h-8 sm:w-9 sm:h-9 object-contain" loading="lazy" />
                        <span className="hidden sm:block text-[12.5px] text-[#556070]">{nombre}</span>
                        {activo && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#2F6BFF] text-white grid place-items-center" aria-hidden="true">
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3">
                  <label htmlFor="otra-marca" className="sr-only">Otra marca</label>
                  <select
                    id="otra-marca"
                    value={OTRAS_MARCAS.includes(f.marca) ? f.marca : ""}
                    onChange={(e) => e.target.value && cambiar("marca", e.target.value)}
                    className={`${campo} ${OTRAS_MARCAS.includes(f.marca) ? "border-[#2F6BFF] ring-1 ring-[#2F6BFF]" : ""}`}
                  >
                    <option value="">¿Otra marca? Elígela aquí</option>
                    {OTRAS_MARCAS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <Error>{errores.marca}</Error>
              </fieldset>

              <div className="mt-8 grid grid-cols-2 sm:grid-cols-[1.4fr_1fr_1fr] gap-x-4 gap-y-6">
                <div className="col-span-2 sm:col-span-1" id="campo-modelo">
                  <label htmlFor="modelo" className={etiqueta}>Modelo</label>
                  <input id="modelo" value={f.modelo} onChange={(e) => cambiar("modelo", e.target.value)} placeholder="Spark GT, Duster, Mazda 3" className={campo} maxLength={60} />
                  <Error>{errores.modelo}</Error>
                </div>
                <div id="campo-anio">
                  <label htmlFor="anio" className={etiqueta}>Año</label>
                  <select id="anio" value={f.anio} onChange={(e) => cambiar("anio", e.target.value)} className={campo}>
                    <option value="">Año</option>
                    {ANIOS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                  <Error>{errores.anio}</Error>
                </div>
                <div>
                  <label htmlFor="km" className={etiqueta}>
                    Kilometraje <span className="font-normal text-[#556070]">(opcional)</span>
                  </label>
                  <input
                    id="km"
                    inputMode="numeric"
                    value={f.kilometraje}
                    onChange={(e) => cambiar("kilometraje", e.target.value.replace(/[^\d.]/g, "").slice(0, 9))}
                    placeholder="85.000"
                    className={campo}
                  />
                </div>
              </div>

              <div className={bloque} id="campo-localidad">
                <label htmlFor="localidad" className={tituloPaso}>¿En qué zona de Bogotá?</label>
                <p className={`${ayudaPaso} mb-6`}>Te mostramos primero los talleres más cerca de ahí.</p>
                <div className="relative">
                  <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9AA6B8] pointer-events-none" aria-hidden="true" />
                  <select id="localidad" value={f.localidad} onChange={(e) => cambiar("localidad", e.target.value)} className={`${campo} pl-11`}>
                    <option value="">Elige la localidad</option>
                    {LOCALIDADES.map((l) => (
                      <option key={l} value={l}>{nombreLocalidad(l)}</option>
                    ))}
                  </select>
                </div>
                <Error>{errores.localidad}</Error>
              </div>

              <fieldset className={bloque} id="campo-urgencia">
                <legend className={tituloPaso}>¿Para cuándo lo necesitas?</legend>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {URGENCIAS.map((u) => {
                    const activo = f.urgencia === u.id;
                    return (
                      <label
                        key={u.id}
                        className={`relative px-4 py-3.5 rounded-2xl border cursor-pointer transition-colors motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2F6BFF] ${
                          elegible(activo)
                        }`}
                      >
                        <input type="radio" name="urgencia" value={u.id} checked={activo} onChange={() => cambiar("urgencia", u.id)} className="sr-only" />
                        <span className={`block text-[15px] ${activo ? "font-medium text-[#0F1B33]" : "text-[#0F1B33]"}`}>{u.label}</span>
                        <span className="block mt-0.5 text-[13px] text-[#556070]">{AYUDA_URGENCIA[u.id]}</span>
                        {activo && (
                          <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#2F6BFF] text-white grid place-items-center" aria-hidden="true">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
                <Error>{errores.urgencia}</Error>
              </fieldset>
            </>
          )}

          {/* ── Paso 3 ── */}
          {paso === 3 && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3" id="campo-talleres">
                <div>
                  <h2 className={tituloPaso}>Elige a quién pedirle precio</h2>
                  <p className={ayudaPaso}>
                    Hacen {servicio?.label.toLowerCase()} y están cerca de {nombreLocalidad(f.localidad)}.
                  </p>
                </div>
                {sugeridos.estado === "listo" && opciones.length > 0 && (
                  <span className={`text-[14px] tabular-nums ${elegidos.length === MAX_TALLERES ? "text-[#0F1B33] font-medium" : "text-[#556070]"}`}>
                    {elegidos.length} de {MAX_TALLERES} elegidos
                    {elegidos.length === MAX_TALLERES && <span className="block text-[12.5px] font-normal text-[#556070] text-right">Quita uno para cambiarlo</span>}
                  </span>
                )}
              </div>

              {sugeridos.estado === "cargando" && (
                <ul className="mt-6 grid gap-2.5" aria-label="Cargando talleres">
                  {[0, 1, 2, 3].map((i) => (
                    <li key={i} className="h-[84px] rounded-2xl bg-[#F1F5FC] animate-pulse motion-reduce:animate-none" />
                  ))}
                </ul>
              )}
              {sugeridos.estado === "error" && (
                <p className="mt-6 text-[15px] text-[#B42318]">No pudimos cargar los talleres. Revisa tu conexión y vuelve a intentarlo.</p>
              )}

              {sugeridos.estado === "listo" && (
                <>
                  {actual && !actualOfrece && (
                    <p className="mt-6 flex gap-3 rounded-2xl bg-[#FFF8E6] px-4 py-3.5 text-[14px] leading-relaxed text-[#6B4E00]">
                      <Info size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
                      {actual.nombre} no tiene {servicio?.label.toLowerCase()} entre sus servicios publicados. Puedes incluirlo igual si quieres.
                    </p>
                  )}
                  {opciones.length === 0 ? (
                    <p className="mt-6 text-[15px] text-[#556070]">
                      Todavía no tenemos talleres registrados para este servicio. Escríbenos por WhatsApp y te ayudamos a encontrar uno.
                    </p>
                  ) : (
                    <ul className="mt-6 grid gap-3">
                      {opciones.map((t) => {
                        const activo = elegidos.includes(t.id);
                        const lleno = !activo && elegidos.length >= MAX_TALLERES;
                        return (
                          <li key={t.id}>
                            <label
                              className={`flex items-center gap-4 rounded-2xl border p-3 sm:p-3.5 transition-colors motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2F6BFF] ${
                                elegible(activo)
                              } ${lleno ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                            >
                              <input type="checkbox" checked={activo} disabled={lleno} onChange={() => alternar(t.id)} className="sr-only" />
                              <FotoTaller src={t.fotoperfil} className="w-[60px] h-[48px] sm:w-[76px] sm:h-[58px] rounded-[12px] shrink-0" />
                              <span className="flex-1 min-w-0">
                                <span className="block font-medium text-[15px] sm:text-[16px] leading-snug text-[#0F1B33]">{t.nombre}</span>
                                <span className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[13.5px] text-[#556070]">
                                  {t.esActual && <span className="text-[#1F4FCC] font-medium">El que estabas viendo</span>}
                                  {t.localidad && (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin size={13} aria-hidden="true" />
                                      {nombreLocalidad(t.localidad)}
                                      {t.km != null && `, ${formatoDistancia(t.km)}`}
                                    </span>
                                  )}
                                  {t.promediocalificacionesmaps ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Star size={13} className="fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
                                      {Number(t.promediocalificacionesmaps).toFixed(1).replace(".", ",")}
                                    </span>
                                  ) : null}
                                </span>
                              </span>
                              <span
                                className={`w-6 h-6 rounded-full grid place-items-center shrink-0 ${activo ? "bg-[#2F6BFF] text-white" : "border-2 border-[#D5DEEE]"}`}
                                aria-hidden="true"
                              >
                                {activo && <Check size={14} strokeWidth={3} />}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <Error>{errores.talleres}</Error>
                </>
              )}

              <div className={bloque}>
                <h2 className={tituloPaso}>¿A dónde te responden?</h2>
                <p className={ayudaPaso}>Solo los talleres que elegiste ven tu celular.</p>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6">
                  <div id="campo-celular" className="min-w-0">
                    <label htmlFor="celular" className={etiqueta}>Celular con WhatsApp</label>
                    <div className="flex gap-2">
                      <select aria-label="Indicativo" value={f.indicativo} onChange={(e) => cambiar("indicativo", e.target.value)} className={`${campo.replace("w-full", "")} w-[88px] px-2.5 shrink-0`}>
                        <option value="+57">+57</option>
                        <option value="+58">+58</option>
                      </select>
                      <input
                        id="celular"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={f.celular}
                        onChange={(e) => cambiar("celular", e.target.value.replace(/[^\d ]/g, "").slice(0, 14))}
                        placeholder="300 123 4567"
                        className={`${campo} min-w-0`}
                      />
                    </div>
                    <Error>{errores.celular}</Error>
                  </div>
                  <div>
                    <label htmlFor="nombre" className={etiqueta}>
                      Tu nombre <span className="font-normal text-[#556070]">(opcional)</span>
                    </label>
                    <input id="nombre" autoComplete="given-name" value={f.nombre} onChange={(e) => cambiar("nombre", e.target.value)} className={campo} maxLength={60} />
                  </div>
                </div>

                <label className="mt-6 flex items-start gap-3 text-[15px] leading-relaxed text-[#3B475C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={f.autorizaSeguimiento}
                    onChange={(e) => cambiar("autorizaSeguimiento", e.target.checked)}
                    className="accent-[#2F6BFF] w-5 h-5 mt-0.5 shrink-0"
                  />
                  <span>Autorizo a Quarks a escribirme por WhatsApp para saber si me respondieron y cuánto me cotizaron.</span>
                </label>

                <p className="mt-4 text-[13.5px] text-[#556070]">
                  Al enviar aceptas la{" "}
                  <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-[#2F6BFF]">
                    política de privacidad
                  </Link>
                  .
                </p>
              </div>

              {envio.estado === "error" && (
                <p role="alert" className="mt-6 text-[15px] text-[#B42318]">
                  No pudimos enviar tu solicitud. Vuelve a intentarlo en un momento.
                </p>
              )}
            </>
          )}

          {/* Botones (tableta y escritorio) */}
          <div className="hidden sm:flex mt-16 pt-8 border-t border-[#F0F3F9] items-center gap-3">
            {paso > 1 && (
              <button
                type="button"
                onClick={atras}
                className={`h-12 px-5 rounded-[14px] border border-[#D5DEEE] text-[15px] font-medium inline-flex items-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
              >
                <ArrowLeft size={17} aria-hidden="true" /> Atrás
              </button>
            )}
            <button
              type="button"
              onClick={accionPrincipal}
              disabled={deshabilitado}
              className={`h-12 px-7 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium hover:bg-[#1F56D6] disabled:opacity-60 disabled:cursor-wait shadow-[0_6px_18px_-8px_rgba(47,107,255,0.6)] ${foco}`}
            >
              {textoBoton}
            </button>
            <span className="ml-auto text-[13.5px] text-[#556070]">Paso {paso} de {PASOS.length}</span>
          </div>
        </div>

        {/* ───────── Resumen ───────── */}
        <aside className="hidden lg:block" aria-label="Tu solicitud">
          <div className="sticky top-24">
            <div className="rounded-[20px] bg-[#F5F8FF] p-6">
              <h2 className="text-[16px] font-medium text-[#0F1B33]">Tu solicitud</h2>
              <dl className="mt-4">
                {filasResumen.map((r) => (
                  <div key={r.label} className="py-3 border-t border-[#E4EAF4] first:border-0 first:pt-0">
                    <dt className="flex items-center justify-between text-[13px] text-[#556070]">
                      {r.label}
                      {r.valor && r.n < paso && (
                        <button type="button" onClick={() => { setErrores({}); setPaso(r.n); }} className={`text-[13px] ${enlace}`}>
                          Cambiar
                        </button>
                      )}
                    </dt>
                    <dd className={`mt-0.5 text-[14.5px] leading-snug ${r.valor ? "text-[#0F1B33]" : "text-[#9AA6B8]"}`}>{r.valor || "Falta"}</dd>
                  </div>
                ))}
                <div className="py-3 border-t border-[#E4EAF4]">
                  <dt className="text-[13px] text-[#556070]">Talleres</dt>
                  {paso === 3 && elegidosLista.length > 0 ? (
                    <dd className="mt-2 grid gap-2">
                      {elegidosLista.map((t) => (
                        <span key={t.id} className="flex items-center gap-2.5 text-[14px] text-[#0F1B33]">
                          <FotoTaller src={t.fotoperfil} className="w-7 h-7 rounded-lg shrink-0" />
                          <span className="truncate">{t.nombre}</span>
                        </span>
                      ))}
                    </dd>
                  ) : (
                    <dd className="mt-0.5 text-[14.5px] text-[#9AA6B8]">{paso === 3 ? "Elige hasta 3" : "Los eliges al final"}</dd>
                  )}
                </div>
              </dl>
            </div>
            <ul className="mt-6 grid gap-3.5 px-1 text-[14px] text-[#556070]">
              <li className="flex gap-2.5">
                <BadgeCheck size={18} className="text-[#2F6BFF] shrink-0" aria-hidden="true" /> Gratis y sin compromiso con ningún taller.
              </li>
              <li className="flex gap-2.5">
                <ShieldCheck size={18} className="text-[#2F6BFF] shrink-0" aria-hidden="true" /> Tu celular solo lo ven los talleres que elijas.
              </li>
              <li className="flex gap-2.5">
                <MessageCircle size={18} className="text-[#2F6BFF] shrink-0" aria-hidden="true" /> Te responden directo por WhatsApp.
              </li>
            </ul>
          </div>
        </aside>
      </main>

      {/* Resumen corto y botones fijos (celular) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E8EDF5] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {paso >= 2 && servicio && (
          <p className="mb-2.5 text-[12.5px] text-[#556070] truncate">
            {[servicio.label, paso === 3 && vehiculoTexto(f), paso === 3 && f.localidad && nombreLocalidad(f.localidad)].filter(Boolean).join(", ")}
          </p>
        )}
        <div className="flex gap-2.5">
          {paso > 1 && (
            <button type="button" onClick={atras} aria-label="Atrás" className={`w-12 h-12 rounded-[14px] border border-[#D5DEEE] grid place-items-center shrink-0 ${foco}`}>
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={accionPrincipal}
            disabled={deshabilitado}
            className={`flex-1 h-12 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium disabled:opacity-60 ${foco}`}
          >
            {textoBoton}
          </button>
        </div>
      </div>
    </div>
  );
}
