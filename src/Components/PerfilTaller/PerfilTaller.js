// Perfil público de un taller (propuesta C): primero "¿qué necesita tu carro?",
// luego el resto organizado como las preguntas que se hace un conductor antes de ir.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Star, Phone, Globe, Navigation, ChevronRight, X, PenLine, Check, Info, Facebook, Instagram, Images } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { ahoraEnBogota, estadoHorario, horarioSemana, enlaceWhatsapp, nombreLocalidad, normalizar } from "@/src/Components/HomeV2/utilsTaller";
import { ofreceServicio } from "@/src/Components/Servicios/serviciosData";
import { SERVICIOS_COTIZAR } from "@/src/Components/Cotizar/cotizarData";
import { tipoTaller, serviciosLimpios, serviciosConPagina, enlaceServicio, zona, enlaceRed, enlaceComoLlegar, coordenadas } from "./perfilData";
import { marcasDelTaller, haceCuanto } from "./perfilExtras";

const CallModal = dynamic(() => import("@/src/Components/Talleres/V3/CallModal"), { ssr: false });

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const linea = "border-t border-[#E8EDF5]";
const NOMBRES_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function IconoWhatsapp({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-.9 1.2-.3.2-.6.1a8.2 8.2 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.6 3.6 0 0 0-1.1 2.6 6.2 6.2 0 0 0 1.3 3.3 14.2 14.2 0 0 0 5.4 4.8c2 .9 2.8.9 3.8.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.3zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 1 1 8.3 4.6zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.5A11.8 11.8 0 0 0 20.4 3.6z" />
    </svg>
  );
}

function Estrellas({ valor, size = 16 }) {
  return (
    <span className="inline-flex" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const lleno = Math.min(Math.max(valor - (i - 1), 0), 1);
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star size={size} className="absolute inset-0 text-[#D5DDEB] fill-[#D5DDEB]" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${lleno * 100}%` }}>
              <Star size={size} className="text-[#F2B705] fill-[#F2B705]" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

// Una pregunta: en escritorio el título queda fijo a la izquierda mientras se lee la respuesta
function Pregunta({ id, titulo, children }) {
  return (
    <section id={id} aria-labelledby={`t-${id}`} className={`scroll-mt-24 ${linea} py-10 md:py-14 md:grid md:grid-cols-[232px_minmax(0,1fr)] md:gap-16`}>
      <h2 id={`t-${id}`} className="text-[18px] md:text-[19px] leading-snug font-medium tracking-[-0.01em] text-[#0F1B33] mb-5 md:mb-0 md:sticky md:top-24 md:self-start">
        {titulo}
      </h2>
      <div className="min-w-0 max-w-[680px] text-[16px] text-[#3B475C] leading-[1.7]">{children}</div>
    </section>
  );
}

const coma = (n) => String(n).replace(".", ",");

export default function PerfilTaller({ data, similares = [], opiniones = [], solicitudes = [], picoYPlaca = [] }) {
  const [ahora, setAhora] = useState(null);
  const [llamarAbierto, setLlamarAbierto] = useState(false);
  const [fotoAbierta, setFotoAbierta] = useState(null);
  const [verTodasOpiniones, setVerTodasOpiniones] = useState(false);
  const [fotoFallo, setFotoFallo] = useState(false);
  const fotoRef = useRef(null);

  useEffect(() => {
    const img = fotoRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFotoFallo(true);
  }, []);

  useEffect(() => {
    setAhora(ahoraEnBogota());
    const id = setInterval(() => setAhora(ahoraEnBogota()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!fotoAbierta) return;
    const cerrar = (e) => e.key === "Escape" && setFotoAbierta(null);
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [fotoAbierta]);

  const tipo = tipoTaller(data?.tipo);
  const esDomicilio = data?.tipo === "Mecanico a Domicilio";
  const { estado, texto: textoEstado } = estadoHorario(data?.horario, ahora);
  const semana = horarioSemana(data?.horario);
  const tieneHorario = semana.some((d) => d.tipo !== "desconocido");
  const servicios = serviciosLimpios(data);
  const conPagina = serviciosConPagina(data);
  const marcas = marcasDelTaller(data?.marcasAutos);
  const rating = Number(data?.promediocalificacionesmaps) || 0;
  const numOpinionesMaps = Number(data?.numerocalificacionesmaps) || 0;
  const promedioQuarks = opiniones.length ? opiniones.reduce((s, o) => s + (Number(o.calificacion) || 0), 0) / opiniones.length : 0;
  const fotos = [data?.fotoperfil, ...(Array.isArray(data?.fotossecundarias) ? data.fotossecundarias : [])].filter((f) => typeof f === "string" && f);
  const coords = coordenadas(data);
  // Solo se incrusta un enlace de Google Maps hecho para eso; los enlaces cortos (goo.gl) no se pueden mostrar en la página
  const mapaEmbebible = typeof data?.ubicacionmaps === "string" && /google\.[a-z.]+\/maps\/embed|output=embed/.test(data.ubicacionmaps);
  const whatsapp = enlaceWhatsapp(data);
  const usuario = encodeURIComponent(data?.userName || "");
  const redes = [
    data?.paginaweb && { href: enlaceRed(data.paginaweb, "web"), label: "Sitio web", icono: Globe },
    data?.instagram && { href: enlaceRed(data.instagram, "instagram"), label: "Instagram", icono: Instagram },
    data?.facebook && { href: enlaceRed(data.facebook, "facebook"), label: "Facebook", icono: Facebook },
  ].filter(Boolean);

  // Selector "¿Qué necesita tu carro?": primero los servicios que ofrece este taller
  const opcionesServicio = useMemo(() => {
    const lista = SERVICIOS_COTIZAR.slice(0, 12).map((s) => ({ ...s, ofrece: ofreceServicio(data, s) }));
    // Primero lo que dice su nombre ("Amortiguadores y Frenos" -> frenos), luego sus servicios en el orden que los escribió
    const nombreTaller = normalizar(data?.nombre || "");
    const cats = (data?.categorias || []).map(normalizar);
    const posicion = (s) => {
      const claves = s.claves || [];
      if (claves.some((k) => nombreTaller.includes(k))) return -1;
      const i = cats.findIndex((c) => claves.some((k) => c.includes(k)));
      return i < 0 ? 99 : i;
    };
    const ofrecidos = lista.filter((s) => s.ofrece).sort((a, b) => posicion(a) - posicion(b));
    return [...ofrecidos, ...lista.filter((s) => !s.ofrece)].slice(0, 8);
  }, [data]);
  const [elegido, setElegido] = useState(() => opcionesServicio.find((s) => s.ofrece)?.slug || opcionesServicio[0]?.slug);
  const servicioElegido = opcionesServicio.find((s) => s.slug === elegido);

  // Busca el día exacto de hoy en Bogotá (no solo el día de la semana)
  const hoyTexto = ahora ? (() => { const b = new Date(Date.now() - 5 * 3600 * 1000); return new Date(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()).toDateString(); })() : null;
  const pico = hoyTexto ? picoYPlaca.find((p) => p.fecha === hoyTexto) || null : null;
  const hoyNombre = ahora ? NOMBRES_DIA[ahora.dia] : "";
  const ESTADO_COLOR = { abierto: "text-[#12805C]", cerrado: "text-[#556070]", cita: "text-[#8A5A00]" };

  const h2Bloque = "text-[24px] sm:text-[30px] leading-[1.2] font-medium tracking-[-0.022em] text-[#0F1B33]";
  const enlace = `font-medium text-[#2F6BFF] hover:text-[#1F56D6] underline-offset-4 hover:underline ${foco}`;

  return (
    <div className="bg-white text-[#0F1B33] pb-24 md:pb-0">
      <Encabezado enInicio={false} />

      {/* ───────── Encabezado del taller ───────── */}
      <header className="bg-[#F5F8FF]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 pt-5 sm:pt-7 pb-10 sm:pb-16">
          <nav aria-label="Ruta" className="text-[13px] text-[#556070] flex flex-wrap items-center gap-1">
            <Link href="/" className="hover:text-[#2F6BFF]">Inicio</Link>
            <ChevronRight size={13} aria-hidden="true" className="text-[#9AA6B8]" />
            {conPagina[0] && (
              <>
                <Link href={enlaceServicio(conPagina[0])} className="hover:text-[#2F6BFF]">
                  Talleres de {conPagina[0].label.toLowerCase()}
                </Link>
                <ChevronRight size={13} aria-hidden="true" className="text-[#9AA6B8]" />
              </>
            )}
            <span className="text-[#0F1B33] truncate max-w-[14rem]" aria-current="page">{data?.nombre}</span>
          </nav>

          <div className="mt-7 sm:mt-10 flex items-start md:items-center gap-4 sm:gap-7">
            <button
              type="button"
              onClick={() => fotos[0] && !fotoFallo && setFotoAbierta(fotos[0])}
              className={`relative w-16 h-16 sm:w-24 sm:h-24 md:w-[120px] md:h-[120px] rounded-[18px] sm:rounded-[26px] overflow-hidden bg-[#DCE6FA] shrink-0 ${foco}`}
              aria-label={fotos.length ? `Ver fotos de ${data?.nombre}` : data?.nombre}
            >
              <img
                ref={fotoRef}
                src={fotos[0] && !fotoFallo ? fotos[0] : "/taller-ilustration.webp"}
                alt={`${tipo.label} ${data?.nombre}`}
                className={`w-full h-full ${fotos[0] && !fotoFallo ? "object-cover" : "object-contain p-2.5 sm:p-3.5"}`}
                fetchpriority="high"
                onError={() => setFotoFallo(true)}
              />
            </button>

            <div className="flex-1 min-w-0">
              <p className="text-[13px] sm:text-[15px] text-[#556070]">
                {esDomicilio ? "Mecánico a domicilio en Bogotá" : `${tipo.label} en ${nombreLocalidad(data?.localidad) || data?.ciudad || "Bogotá"}`}
              </p>
              <h1 className="mt-1 sm:mt-1.5 text-[26px] sm:text-[38px] md:text-[46px] leading-[1.08] font-semibold tracking-[-0.032em] text-balance">{data?.nombre}</h1>
              <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] sm:text-[15px]">
                {estado && <span className={`font-medium ${ESTADO_COLOR[estado]}`}>{textoEstado}</span>}
                {rating > 0 && (
                  <a href="#opiniones" className="inline-flex items-center gap-1.5 text-[#3B475C] hover:text-[#0F1B33]">
                    <Star size={14} className="fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
                    <span className="font-medium text-[#0F1B33]">{coma(rating)}</span>
                    <span className="text-[#556070]">
                      ({numOpinionesMaps} {numOpinionesMaps === 1 ? "opinión" : "opiniones"} en Google)
                    </span>
                  </a>
                )}
                {fotos.length > 1 && (
                  <button type="button" onClick={() => setFotoAbierta(fotos[0])} className={`inline-flex items-center gap-1.5 ${enlace}`}>
                    <Images size={15} aria-hidden="true" /> {fotos.length} fotos
                  </button>
                )}
              </div>
            </div>

            <div className="hidden md:flex gap-3 shrink-0">
              {data?.telefono && (
                <button
                  type="button"
                  onClick={() => setLlamarAbierto(true)}
                  className={`h-12 px-5 rounded-[14px] bg-white border border-[#D5DEEE] text-[15px] font-medium inline-flex items-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
                >
                  <Phone size={17} aria-hidden="true" /> Llamar
                </button>
              )}
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={`h-12 px-6 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium inline-flex items-center gap-2 hover:bg-[#1F56D6] shadow-[0_6px_18px_-8px_rgba(47,107,255,0.6)] ${foco}`}
              >
                <IconoWhatsapp size={17} /> Escribir por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-20">
        {/* ───────── ¿Qué necesita tu carro? ───────── */}
        <section aria-labelledby="t-necesita">
          <h2 id="t-necesita" className={h2Bloque}>¿Qué necesita tu carro?</h2>
          <p className="mt-2 text-[15px] sm:text-[16px] text-[#556070]">Elige un servicio y te decimos si {data?.nombre} lo hace.</p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Servicios">
            {opcionesServicio.map((s) => {
              const activo = s.slug === elegido;
              return (
                <button
                  key={s.slug}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setElegido(s.slug)}
                  className={`h-10 px-4 rounded-full text-[14px] sm:text-[14.5px] border transition-colors motion-reduce:transition-none ${foco} ${
                    activo
                      ? "bg-[#2F6BFF] border-[#2F6BFF] text-white font-medium"
                      : "bg-white border-[#DCE3EF] text-[#3B475C] hover:border-[#C5CFDF] hover:text-[#0F1B33]"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          {servicioElegido && (
            <div className="mt-7 rounded-[20px] bg-[#F5F8FF] px-5 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-center gap-5 lg:gap-10" aria-live="polite">
              <div className="flex-1 min-w-0 flex gap-3.5">
                <span
                  className={`mt-0.5 w-8 h-8 rounded-full grid place-items-center shrink-0 ${servicioElegido.ofrece ? "bg-[#DDF3E8] text-[#12805C]" : "bg-[#FBEFD9] text-[#8A5A00]"}`}
                  aria-hidden="true"
                >
                  {servicioElegido.ofrece ? <Check size={17} /> : <Info size={17} />}
                </span>
                <div className="min-w-0">
                  <p className="text-[17px] sm:text-[19px] leading-snug font-medium text-[#0F1B33]">
                    {servicioElegido.ofrece
                      ? `Sí, hace ${servicioElegido.label.toLowerCase()}`
                      : `No tiene ${servicioElegido.label.toLowerCase()} entre sus servicios`}
                  </p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[#556070]">
                    {servicioElegido.ofrece
                      ? "Pídele precio a este taller y a 2 cercanos que hagan el mismo trabajo, y compara."
                      : "Mira los talleres de Bogotá que sí lo hacen o pide precio a varios a la vez."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 sm:pl-[46px] lg:pl-0">
                {!servicioElegido.ofrece && (
                  <Link
                    href={enlaceServicio(servicioElegido)}
                    className={`h-12 px-5 rounded-[14px] bg-white border border-[#D5DEEE] text-[15px] font-medium inline-flex items-center hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
                  >
                    Ver talleres que sí lo hacen
                  </Link>
                )}
                <Link
                  href={`/cotizar?taller=${usuario}&servicio=${encodeURIComponent(servicioElegido.slug)}`}
                  className={`h-12 px-5 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium inline-flex items-center hover:bg-[#1F56D6] ${foco}`}
                >
                  Pedir precio a 3 talleres
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* ───────── Preguntas ───────── */}
        <div className="mt-12 sm:mt-16">
          {(servicios.length > 0 || data?.acercanegocio) && (
            <Pregunta id="servicios" titulo="¿Qué servicios ofrece?">
              {data?.acercanegocio && <p className="mb-6 whitespace-pre-line">{data.acercanegocio}</p>}
              {servicios.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3.5">
                  {servicios.map((s) => {
                    const pagina = conPagina.find((p) => p.claves.some((k) => normalizar(s).includes(k)));
                    return (
                      <li key={s} className="flex items-start gap-3">
                        <span className="mt-[11px] w-1.5 h-1.5 rounded-full bg-[#9DB6EA] shrink-0" aria-hidden="true" />
                        {pagina ? (
                          <Link href={enlaceServicio(pagina)} className="text-[#0F1B33] underline decoration-[#D5DEEE] underline-offset-[5px] hover:text-[#2F6BFF] hover:decoration-[#2F6BFF]">
                            {s}
                          </Link>
                        ) : (
                          <span className="text-[#0F1B33]">{s}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {conPagina.length > 0 && <p className="mt-6 text-[14px] text-[#556070]">Los servicios subrayados llevan a otros talleres de Bogotá que también los hacen.</p>}
            </Pregunta>
          )}

          <Pregunta id="horario" titulo="¿Está abierto?">
            {tieneHorario ? (
              <>
                {estado && (
                  <p className={`flex items-center gap-2 font-medium ${ESTADO_COLOR[estado]}`}>
                    {estado === "abierto" && <span className="w-2 h-2 rounded-full bg-[#1E9E4A]" aria-hidden="true" />}
                    {textoEstado}
                  </p>
                )}
                <table className="mt-4 w-full max-w-[440px] text-[15px] tabular-nums">
                  <caption className="sr-only">Horario de atención de {data?.nombre}</caption>
                  <tbody>
                    {semana.map((d) => {
                      const hoy = ahora?.dia === d.dia;
                      return (
                        <tr key={d.dia} className={hoy ? "bg-[#EEF4FF]" : "border-b border-[#F0F3F9] last:border-0"}>
                          <th scope="row" className={`text-left font-normal py-3 ${hoy ? "pl-3.5 rounded-l-xl text-[#0F1B33] font-medium" : "text-[#556070]"}`}>
                            {d.nombre}
                            {hoy && <span className="ml-2 align-[1px] px-2 py-[3px] rounded-full bg-[#2F6BFF] text-white text-[11px] font-medium">Hoy</span>}
                          </th>
                          <td className={`text-right py-3 ${hoy ? "pr-3.5 rounded-r-xl font-medium" : ""} ${d.tipo === "cerrado" ? "text-[#8A5A00]" : "text-[#0F1B33]"}`}>{d.texto}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-3 text-[14px] text-[#556070]">En festivos el horario puede cambiar. Confírmalo por WhatsApp.</p>
              </>
            ) : (
              <p>Este taller no ha publicado su horario. Escríbele por WhatsApp antes de ir.</p>
            )}
            <div className="mt-8 pt-6 border-t border-[#F0F3F9]">
              <p className="text-[15px] font-medium text-[#0F1B33]">Pico y placa {hoyNombre ? `hoy, ${hoyNombre}` : "hoy"}</p>
              <p className="mt-1 text-[15px]">
                {pico
                  ? pico.placas === "NO APLICA"
                    ? "No aplica para carros particulares. "
                    : `No circulan placas terminadas en ${pico.placas.replace(/-/g, ", ")}, de ${pico.horario.replace(/ - /, " a ")}. `
                  : null}
                <Link href="/pico-y-placa-hoy/bogota" className={enlace}>
                  {pico ? "Ver el calendario" : "Consulta las placas de hoy"}
                </Link>
              </p>
            </div>
          </Pregunta>

          <Pregunta id="ubicacion" titulo={esDomicilio ? "¿Hasta dónde llega?" : "¿Dónde queda?"}>
            {esDomicilio ? (
              <p>{data?.nombre} va hasta donde está tu carro en Bogotá y sus alrededores. Escríbele para confirmar si llega a tu barrio.</p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-6 sm:gap-8">
                <div className="w-full sm:w-[300px] aspect-[16/10] rounded-2xl overflow-hidden bg-[#EEF4FF] shrink-0">
                  {mapaEmbebible ? (
                    <iframe title={`Mapa de ${data?.nombre}`} src={data.ubicacionmaps} className="w-full h-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                  ) : coords ? (
                    <iframe
                      title={`Mapa de ${data?.nombre}`}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords[1] - 0.006}%2C${coords[0] - 0.004}%2C${coords[1] + 0.006}%2C${coords[0] + 0.004}&layer=mapnik&marker=${coords[0]}%2C${coords[1]}`}
                      className="w-full h-full"
                      loading="lazy"
                    />
                  ) : data?.direccion ? (
                    // Sin coordenadas: el mapa se ubica con la dirección (no necesita clave de Google)
                    <iframe
                      title={`Mapa de ${data?.nombre}`}
                      src={`https://maps.google.com/maps?q=${encodeURIComponent([data.direccion, nombreLocalidad(data.localidad), data.ciudad || "Bogotá", "Colombia"].filter(Boolean).join(", "))}&z=16&output=embed`}
                      className="w-full h-full"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-sm text-[#556070]">Mapa no disponible</div>
                  )}
                </div>
                <div className="pt-1">
                  <p className="text-[#0F1B33]">{data?.direccion}</p>
                  <p className="text-[15px] text-[#556070]">{zona(data)}</p>
                  <a href={enlaceComoLlegar(data)} target="_blank" rel="noopener noreferrer" className={`mt-3 inline-flex items-center gap-1.5 text-[15px] ${enlace}`}>
                    <Navigation size={15} aria-hidden="true" /> Cómo llegar
                  </a>
                  {redes.length > 0 && (
                    <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
                      {redes.map(({ href, label, icono: Icono }) => (
                        <a key={label} href={href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-[#556070] hover:text-[#2F6BFF]">
                          <Icono size={15} aria-hidden="true" /> {label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Pregunta>

          {marcas.length > 0 && (
            <Pregunta id="marcas" titulo="¿Atiende mi marca?">
              <ul className="flex flex-wrap gap-x-4 gap-y-5">
                {marcas.map((m) => (
                  <li key={m.nombre} className="w-[76px] flex flex-col items-center gap-2 text-center">
                    {m.logo ? (
                      <img src={m.logo} alt="" loading="lazy" className="w-16 h-16 object-contain p-3 rounded-2xl bg-white border border-[#E8EDF5]" />
                    ) : (
                      <span className="w-16 h-16 rounded-2xl bg-[#F5F8FF] border border-[#E8EDF5] grid place-items-center text-[17px] font-medium text-[#1F4FCC]" aria-hidden="true">
                        {m.nombre.charAt(0)}
                      </span>
                    )}
                    <span className="text-[13px] text-[#556070] leading-tight">{m.nombre}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[15px] text-[#556070]">Si tu marca no está, pregúntale por WhatsApp antes de ir.</p>
            </Pregunta>
          )}

          <Pregunta id="opiniones" titulo="¿Qué dicen otros?">
            {(rating > 0 || opiniones.length > 0) && (
              <div className="flex flex-wrap gap-x-12 gap-y-5">
                {rating > 0 && (
                  <div>
                    <p className="flex items-center gap-2.5">
                      <span className="text-[34px] leading-none font-medium tracking-[-0.02em] text-[#0F1B33]">{coma(rating)}</span>
                      <Estrellas valor={rating} />
                    </p>
                    <p className="mt-1.5 text-[14px] text-[#556070]">{numOpinionesMaps} {numOpinionesMaps === 1 ? "opinión" : "opiniones"} en Google</p>
                  </div>
                )}
                {opiniones.length > 0 && (
                  <div>
                    <p className="flex items-center gap-2.5">
                      <span className="text-[34px] leading-none font-medium tracking-[-0.02em] text-[#0F1B33]">{coma(promedioQuarks.toFixed(1))}</span>
                      <Estrellas valor={promedioQuarks} />
                    </p>
                    <p className="mt-1.5 text-[14px] text-[#556070]">{opiniones.length} {opiniones.length === 1 ? "opinión" : "opiniones"} en Quarks</p>
                  </div>
                )}
              </div>
            )}
            {opiniones.length === 0 && <p className={rating > 0 ? "mt-5" : ""}>Aún nadie ha opinado en Quarks sobre este taller.</p>}
            {opiniones.length > 0 && (
              <ul className="mt-7">
                {(verTodasOpiniones ? opiniones : opiniones.slice(0, 3)).map((o) => (
                  <li key={o.id} className="py-5 border-t border-[#F0F3F9]">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-medium text-[15px] text-[#0F1B33]">{o.nombre || "Conductor"}</span>
                      <Estrellas valor={Number(o.calificacion) || 0} size={13} />
                      <span className="sr-only">{o.calificacion} de 5</span>
                    </p>
                    {o.descripcion && <p className="mt-2 text-[#3B475C]">{o.descripcion}</p>}
                    <p className="mt-2 text-[13.5px] text-[#556070]">
                      {[o.marca && `${o.marca} ${o.referencia || ""}`.trim(), o.servicios?.[0], ahora && haceCuanto(o.fecha)].filter(Boolean).join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              {opiniones.length > 3 && !verTodasOpiniones && (
                <button type="button" onClick={() => setVerTodasOpiniones(true)} className={enlace}>
                  Ver las {opiniones.length} opiniones
                </button>
              )}
              <Link href={`/${data?.userName}/crear-resena?ide=${data?.id}`} className={`inline-flex items-center gap-1.5 ${enlace}`}>
                <PenLine size={15} aria-hidden="true" /> Escribir una opinión
              </Link>
              {data?.urltallermaps && rating > 0 && (
                <a href={data.urltallermaps} target="_blank" rel="noopener noreferrer" className={enlace}>
                  Leer opiniones en Google
                </a>
              )}
            </div>
          </Pregunta>

          {solicitudes.length > 0 && (
            <Pregunta id="solicitudes" titulo="¿Qué le han pedido otros conductores?">
              <ul>
                {solicitudes.map((r) => (
                  <li key={r.id} className="py-5 border-b border-[#F0F3F9] first:pt-0 last:border-0">
                    <p className="flex flex-wrap items-baseline gap-x-2.5 text-[14px]">
                      {r.carro && <span className="font-medium text-[15px] text-[#0F1B33]">{r.carro}</span>}
                      {r.servicio && <span className="text-[#2F6BFF]">{r.servicio}</span>}
                      {ahora && haceCuanto(r.fecha) && <span className="text-[#556070]">{haceCuanto(r.fecha)}</span>}
                    </p>
                    <p className="mt-1.5 text-[#3B475C]">{r.descripcion}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[14px] text-[#556070]">Solicitudes recientes que llegaron a este taller desde Quarks. No mostramos nombres ni teléfonos.</p>
            </Pregunta>
          )}

          <Pregunta id="cita" titulo="¿Necesito cita?">
            <p>No siempre es obligatoria, pero con cita te atienden a la hora que elijas.</p>
            <Link href={`/${data?.userName}/agendar`} className={`mt-3 inline-block text-[15px] ${enlace}`}>
              Agendar una cita
            </Link>
          </Pregunta>
          <div className={linea} />
        </div>

        {/* ───────── Otros talleres cerca ───────── */}
        {similares.length > 0 && (
          <section aria-labelledby="t-similares" className="mt-20 sm:mt-24">
            <h2 id="t-similares" className={h2Bloque}>Otros talleres cerca</h2>
            <p className="mt-2 text-[15px] sm:text-[16px] text-[#556070]">
              Con servicios parecidos{data?.localidad ? ` o en ${nombreLocalidad(data.localidad)}` : ""}.
            </p>
            <ul className="mt-6">
              {similares.map((t) => {
                const s = estadoHorario(t.horario, ahora);
                const servicio = serviciosLimpios(t)[0];
                return (
                  <li key={t.id} className="relative flex items-center gap-4 sm:gap-6 py-4 sm:py-5 border-t border-[#E8EDF5] group">
                    <img
                      src={t.fotoperfil || "/taller-ilustration.webp"}
                      alt=""
                      loading="lazy"
                      className={`w-[72px] h-[56px] sm:w-[104px] sm:h-[76px] rounded-[14px] bg-[#EEF4FF] shrink-0 ${t.fotoperfil ? "object-cover" : "object-contain p-2"}`}
                      onError={(e) => {
                        e.currentTarget.src = "/taller-ilustration.webp";
                        e.currentTarget.className = e.currentTarget.className.replace("object-cover", "object-contain p-2");
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <Link href={`/${t.userName}`} className={`font-medium text-[15.5px] sm:text-[17px] text-[#0F1B33] group-hover:text-[#2F6BFF] after:absolute after:inset-0 ${foco}`}>
                        {t.nombre}
                      </Link>
                      <p className="mt-0.5 text-[13.5px] sm:text-[14.5px] text-[#556070] truncate">
                        {[servicio, nombreLocalidad(t.localidad)].filter(Boolean).join(", ")}
                      </p>
                    </div>
                    {s.estado === "abierto" && <span className="hidden sm:inline text-[14px] font-medium text-[#12805C] shrink-0">Abierto ahora</span>}
                    <ChevronRight size={18} className="text-[#9AA6B8] shrink-0 group-hover:text-[#2F6BFF]" aria-hidden="true" />
                  </li>
                );
              })}
            </ul>
            <Link href="/#talleres" className={`mt-5 inline-block text-[15px] ${enlace}`}>
              Ver todos los talleres
            </Link>
          </section>
        )}

        <div className={`mt-20 pt-8 ${linea} flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-8 justify-between`}>
          <p className="text-[15px] text-[#556070]">
            ¿Eres el dueño de {data?.nombre}? Actualiza tus fotos, servicios y horario sin costo.
          </p>
          <Link
            href="/login"
            className={`h-11 px-5 rounded-[12px] border border-[#D5DEEE] text-[14.5px] font-medium text-[#0F1B33] inline-flex items-center justify-center self-start sm:self-auto shrink-0 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
          >
            Administrar este perfil
          </Link>
        </div>
      </main>

      {/* ───────── Barra de contacto fija (celular) ───────── */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E8EDF5] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2.5">
        {data?.telefono && (
          <button
            type="button"
            onClick={() => setLlamarAbierto(true)}
            className={`flex-1 h-12 rounded-[14px] border border-[#D5DEEE] text-[15px] font-medium inline-flex items-center justify-center gap-2 ${foco}`}
          >
            <Phone size={17} aria-hidden="true" /> Llamar
          </button>
        )}
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex-[2] h-12 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium inline-flex items-center justify-center gap-2 ${foco}`}
        >
          <IconoWhatsapp size={17} /> WhatsApp
        </a>
      </div>

      {/* Foto ampliada */}
      {fotoAbierta && (
        <div role="dialog" aria-modal="true" aria-label="Fotos del taller" className="fixed inset-0 z-[60] bg-[#0F1B33]/90 flex items-center justify-center p-4" onClick={() => setFotoAbierta(null)}>
          <button type="button" onClick={() => setFotoAbierta(null)} className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white grid place-items-center" aria-label="Cerrar">
            <X size={22} aria-hidden="true" />
          </button>
          <img src={fotoAbierta} alt={data?.nombre} className="max-h-[80vh] max-w-full rounded-2xl" onClick={(e) => e.stopPropagation()} />
          {fotos.length > 1 && (
            <div className="absolute bottom-6 inset-x-0 flex justify-center gap-2 px-4 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
              {fotos.map((f, i) => (
                <button key={`${i}-${f}`} type="button" onClick={() => setFotoAbierta(f)} aria-label="Ver esta foto" className={`w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 ${f === fotoAbierta ? "border-white" : "border-transparent opacity-70"}`}>
                  <img src={f} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <CallModal isOpen={llamarAbierto} onClose={() => setLlamarAbierto(false)} taller={data} />
    </div>
  );
}
