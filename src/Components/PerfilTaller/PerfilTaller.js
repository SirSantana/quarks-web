// Perfil público de un taller, con el mismo estilo del home (azul y blanco).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useQuery } from "@apollo/client";
import {
  MapPin,
  Star,
  Clock,
  CalendarClock,
  Phone,
  Globe,
  Navigation,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Images,
  X,
  PenLine,
  Wrench,
  Car,
  Facebook,
  Instagram,
} from "lucide-react";
import { GET_OPINIONES, GET_REVISIONES } from "@/graphql/queries";
import { timeSince } from "@/utils/dateEs";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import TallerCard from "@/src/Components/HomeV2/TallerCard";
import { ahoraEnBogota, estadoHorario, horarioSemana, enlaceWhatsapp, nombreLocalidad } from "@/src/Components/HomeV2/utilsTaller";
import {
  tipoTaller,
  serviciosLimpios,
  serviciosConPagina,
  enlaceServicio,
  zona,
  enlaceRed,
  enlaceComoLlegar,
  coordenadas,
  preguntasFrecuentes,
} from "./perfilData";

const CallModal = dynamic(() => import("@/src/Components/Talleres/V3/CallModal"), { ssr: false });

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

const ESTILO_ESTADO = {
  abierto: "text-[#12805C] bg-[#E7F6EF]",
  cerrado: "text-[#556070] bg-[#F1F5FC]",
  cita: "text-[#8A5A00] bg-[#FFF4D6]",
};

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

function Seccion({ id, titulo, children, accion }) {
  return (
    <section id={id} aria-labelledby={`t-${id}`} className="scroll-mt-32 bg-white rounded-2xl border border-[#E4EAF4] p-5 sm:p-7">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h2 id={`t-${id}`} className="text-xl sm:text-[22px] font-bold tracking-[-0.01em] text-[#0F1B33]">
          {titulo}
        </h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

const fechaCorta = (f) => {
  if (!f) return "";
  const valor = /^\d+$/.test(String(f)) ? Number(f) : f; // la API puede enviar milisegundos como texto
  const t = timeSince(valor);
  return t ? `hace ${t}` : "";
};

export default function PerfilTaller({ data, similares = [] }) {
  const [ahora, setAhora] = useState(null);
  const [llamarAbierto, setLlamarAbierto] = useState(false);
  const [fotoAbierta, setFotoAbierta] = useState(null);
  const [verTodasOpiniones, setVerTodasOpiniones] = useState(false);
  const [fotoFallo, setFotoFallo] = useState(false);
  const fotoRef = useRef(null);

  // Si la foto falló antes de que React cargara, onError no se dispara: se revisa al montar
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

  const { data: opinionesData, loading: cargandoOpiniones } = useQuery(GET_OPINIONES, { variables: { id: data?.id }, skip: !data?.id });
  const { data: revisionesData } = useQuery(GET_REVISIONES, { variables: { id: data?.id }, skip: !data?.id });
  const opiniones = opinionesData?.getOpiniones || [];
  const revisiones = (revisionesData?.getRevisiones || []).slice(0, 6);

  const tipo = tipoTaller(data?.tipo);
  const esDomicilio = data?.tipo === "Mecanico a Domicilio";
  const { estado, texto: textoEstado } = estadoHorario(data?.horario, ahora);
  const semana = horarioSemana(data?.horario);
  const tieneHorario = semana.some((d) => d.tipo !== "desconocido");
  const servicios = serviciosLimpios(data);
  const conPagina = serviciosConPagina(data);
  const rating = Number(data?.promediocalificacionesmaps) || 0;
  const numOpinionesMaps = Number(data?.numerocalificacionesmaps) || 0;
  const promedioQuarks = opiniones.length ? opiniones.reduce((s, o) => s + (Number(o.calificacion) || 0), 0) / opiniones.length : 0;
  const fotos = [data?.fotoperfil, ...(Array.isArray(data?.fotossecundarias) ? data.fotossecundarias : [])].filter((f) => typeof f === "string" && f);
  const coords = coordenadas(data);
  const preguntas = preguntasFrecuentes(data);
  const whatsapp = enlaceWhatsapp(data);
  const redes = [
    data?.paginaweb && { href: enlaceRed(data.paginaweb, "web"), label: "Sitio web", icono: Globe },
    data?.instagram && { href: enlaceRed(data.instagram, "instagram"), label: "Instagram", icono: Instagram },
    data?.facebook && { href: enlaceRed(data.facebook, "facebook"), label: "Facebook", icono: Facebook },
  ].filter(Boolean);

  const secciones = [
    { id: "servicios", label: "Servicios", visible: servicios.length > 0 },
    { id: "horario", label: "Horario", visible: tieneHorario },
    { id: "ubicacion", label: esDomicilio ? "Cobertura" : "Ubicación", visible: true },
    { id: "opiniones", label: "Opiniones", visible: true },
    { id: "preguntas", label: "Preguntas", visible: true },
  ].filter((s) => s.visible);

  // Tarjeta de contacto (columna derecha en escritorio)
  const Contacto = (
    <div className="bg-white rounded-2xl border border-[#E4EAF4] p-5 sm:p-6 shadow-[0_24px_48px_-32px_rgba(47,107,255,0.45)]">
      <p className="font-semibold text-[#0F1B33]">Contacta a {data?.nombre}</p>
      {estado && (
        <p className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2.5 py-1 ${ESTILO_ESTADO[estado]}`}>
          {estado === "cita" ? <CalendarClock size={13} aria-hidden="true" /> : <Clock size={13} aria-hidden="true" />}
          {textoEstado}
        </p>
      )}
      <div className="mt-4 grid gap-2">
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={`h-12 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F56D6] ${foco}`}
        >
          <IconoWhatsapp /> Escribir por WhatsApp
        </a>
        {data?.telefono && (
          <button
            type="button"
            onClick={() => setLlamarAbierto(true)}
            className={`h-12 rounded-xl border border-[#DCE5F5] text-[#0F1B33] font-semibold inline-flex items-center justify-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
          >
            <Phone size={18} aria-hidden="true" /> Llamar
          </button>
        )}
        <Link
          href={`/${data?.userName}/agendar`}
          className={`h-12 rounded-xl border border-[#DCE5F5] text-[#0F1B33] font-semibold inline-flex items-center justify-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
        >
          <CalendarDays size={18} aria-hidden="true" /> Agendar una cita
        </Link>
      </div>
      <p className="mt-3 text-xs text-[#556070]">Contactar al taller desde Quarks no tiene costo.</p>
      <Link
        href={`/cotizar?taller=${encodeURIComponent(data?.userName || "")}`}
        className={`mt-4 block rounded-xl bg-[#EEF4FF] px-4 py-3 text-sm text-[#1F4FCC] hover:bg-[#E2ECFF] ${foco}`}
      >
        <span className="font-semibold">Compara precios:</span> pide cotización a este taller y a otros 2 que hagan el mismo trabajo.
      </Link>
      {redes.length > 0 && (
        <div className="mt-5 pt-5 border-t border-[#EEF2F8] flex flex-wrap gap-2">
          {redes.map(({ href, label, icono: Icono }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={`h-9 px-3 rounded-lg bg-[#F5F8FF] text-sm font-medium text-[#3B475C] inline-flex items-center gap-1.5 hover:text-[#2F6BFF] ${foco}`}
            >
              <Icono size={15} aria-hidden="true" /> {label}
            </a>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-[#F7FAFF] text-[#0F1B33] pb-24 lg:pb-0">
      <Encabezado enInicio={false} />

      {/* ───────── Portada ───────── */}
      <header className="bg-gradient-to-b from-[#EEF4FF] to-[#F7FAFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-8">
          <nav aria-label="Ruta" className="text-sm text-[#556070] flex flex-wrap items-center gap-1">
            <Link href="/" className="hover:text-[#2F6BFF]">Inicio</Link>
            <ChevronRight size={14} aria-hidden="true" />
            {conPagina[0] && (
              <>
                <Link href={enlaceServicio(conPagina[0])} className="hover:text-[#2F6BFF]">
                  Talleres de {conPagina[0].label.toLowerCase()}
                </Link>
                <ChevronRight size={14} aria-hidden="true" />
              </>
            )}
            <span className="text-[#0F1B33] font-medium truncate max-w-[16rem]" aria-current="page">{data?.nombre}</span>
          </nav>

          <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
            {/* Foto(s) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => fotos[0] && setFotoAbierta(fotos[0])}
                className={`block w-full aspect-[4/3] rounded-3xl overflow-hidden bg-[#E4ECFB] ${foco}`}
                aria-label={`Ver foto de ${data?.nombre}`}
              >
                <img
                  ref={fotoRef}
                  src={fotos[0] && !fotoFallo ? fotos[0] : "/taller-ilustration.webp"}
                  alt={`${tipo.label} ${data?.nombre}`}
                  className={`w-full h-full ${fotos[0] && !fotoFallo ? "object-cover" : "object-contain p-10"}`}
                  fetchpriority="high"
                  onError={() => setFotoFallo(true)}
                />
              </button>
              {fotos.length > 1 && (
                <span className="absolute bottom-3 right-3 h-9 px-3 rounded-full bg-white/95 text-sm font-medium inline-flex items-center gap-1.5 shadow">
                  <Images size={16} aria-hidden="true" /> {fotos.length} fotos
                </span>
              )}
            </div>

            {/* Datos principales */}
            <div>
              <p className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-white border border-[#DCE5F5] text-sm font-medium text-[#2F6BFF]">
                {esDomicilio ? <Car size={14} aria-hidden="true" /> : <Wrench size={14} aria-hidden="true" />}
                {tipo.label}
              </p>
              <h1 className="mt-3 text-[30px] leading-[1.1] sm:text-[42px] font-bold tracking-[-0.03em] text-balance">{data?.nombre}</h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px]">
                {rating > 0 ? (
                  <a href="#opiniones" className="inline-flex items-center gap-2 hover:underline">
                    <Estrellas valor={rating} />
                    <span className="font-semibold">{String(rating).replace(".", ",")}</span>
                    <span className="text-[#556070]">
                      ({numOpinionesMaps} {numOpinionesMaps === 1 ? "opinión" : "opiniones"} en Google)
                    </span>
                  </a>
                ) : (
                  <span className="text-[#556070]">Sin calificaciones todavía</span>
                )}
                {estado && (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2.5 py-1 ${ESTILO_ESTADO[estado]}`}>
                    {estado === "cita" ? <CalendarClock size={13} aria-hidden="true" /> : <Clock size={13} aria-hidden="true" />}
                    {textoEstado}
                  </span>
                )}
              </div>

              <p className="mt-3 flex items-start gap-2 text-[#3B475C]">
                <MapPin size={18} className="mt-0.5 shrink-0 text-[#407BFF]" aria-hidden="true" />
                {esDomicilio ? "Atiende a domicilio en Bogotá y alrededores" : [data?.direccion, zona(data)].filter(Boolean).join(", ")}
              </p>

              {servicios.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Servicios principales">
                  {servicios.slice(0, 4).map((s) => (
                    <li key={s} className="text-sm text-[#3B475C] bg-white border border-[#E4EAF4] rounded-lg px-2.5 py-1">{s}</li>
                  ))}
                  {servicios.length > 4 && (
                    <li>
                      <a href="#servicios" className="text-sm font-medium text-[#2F6BFF] px-1 py-1 inline-block hover:underline">
                        y {servicios.length - 4} más
                      </a>
                    </li>
                  )}
                </ul>
              )}

              {/* Acciones (escritorio y tableta) */}
              <div className="mt-6 hidden sm:flex flex-wrap gap-2 text-[15px]">
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`h-12 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#1F56D6] ${foco}`}
                >
                  <IconoWhatsapp /> Escribir por WhatsApp
                </a>
                {data?.telefono && (
                  <button
                    type="button"
                    onClick={() => setLlamarAbierto(true)}
                    className={`h-12 px-5 rounded-xl bg-white border border-[#DCE5F5] font-semibold inline-flex items-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
                  >
                    <Phone size={18} aria-hidden="true" /> Llamar
                  </button>
                )}
                {!esDomicilio && (
                  <a
                    href={enlaceComoLlegar(data)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`h-12 px-5 rounded-xl bg-white border border-[#DCE5F5] font-semibold inline-flex items-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
                  >
                    <Navigation size={18} aria-hidden="true" /> Cómo llegar
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ───────── Navegación por secciones ───────── */}
      <nav aria-label="Secciones del perfil" className="sticky top-16 z-30 bg-white/95 backdrop-blur border-y border-[#E4EAF4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {secciones.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`shrink-0 h-12 px-3 inline-flex items-center text-sm font-medium text-[#3B475C] border-b-2 border-transparent hover:text-[#2F6BFF] hover:border-[#407BFF] ${foco}`}
            >
              {s.label}
            </a>
          ))}
        </div>
      </nav>

      {/* ───────── Contenido ───────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
        <div className="space-y-5 sm:space-y-6">
          {/* Pedir precio a varios talleres */}
          <section aria-labelledby="t-cotizar" className="rounded-2xl bg-[#0F1B33] text-white p-5 sm:p-6">
            <h2 id="t-cotizar" className="text-lg sm:text-xl font-semibold">¿Quieres comparar precios antes de decidir?</h2>
            <p className="mt-1.5 text-[15px] text-[#C9D6F2]">
              Cuéntanos qué necesita tu carro y pide precio a {data?.nombre} y a otros talleres que hagan el mismo trabajo, en un solo paso.
            </p>
            {conPagina.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-[#C9D6F2] mb-2">¿Qué necesitas?</p>
                <div className="flex flex-wrap gap-2">
                  {conPagina.slice(0, 5).map((s) => (
                    <Link
                      key={s.id}
                      href={`/cotizar?taller=${encodeURIComponent(data?.userName || "")}&servicio=${encodeURIComponent(s.slug)}`}
                      className={`h-10 px-3.5 rounded-full bg-white/10 border border-white/20 text-sm font-medium inline-flex items-center hover:bg-white hover:text-[#0F1B33] ${foco}`}
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <Link
              href={`/cotizar?taller=${encodeURIComponent(data?.userName || "")}`}
              className={`mt-5 h-12 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center hover:bg-[#407BFF] ${foco}`}
            >
              Pedir precio a varios talleres
            </Link>
          </section>

          {/* Acerca de */}
          {data?.acercanegocio && (
            <Seccion id="acerca" titulo={`Acerca de ${data?.nombre}`}>
              <p className="text-[#3B475C] leading-relaxed whitespace-pre-line">{data.acercanegocio}</p>
            </Seccion>
          )}

          {/* Servicios */}
          {servicios.length > 0 && (
            <Seccion id="servicios" titulo="Servicios">
              <ul className="grid sm:grid-cols-2 gap-2">
                {servicios.map((s) => (
                  <li key={s} className="flex items-center gap-2.5 rounded-xl bg-[#F7FAFF] px-3.5 py-3 text-[15px] text-[#0F1B33]">
                    <span className="w-2 h-2 rounded-full bg-[#407BFF] shrink-0" aria-hidden="true" />
                    {s}
                  </li>
                ))}
              </ul>
              {Array.isArray(data?.marcasAutos) && data.marcasAutos.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-sm font-semibold text-[#556070] mb-2">Marcas que atiende</h3>
                  <p className="text-[15px] text-[#0F1B33]">{data.marcasAutos.join(", ")}</p>
                </div>
              )}
              {conPagina.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#EEF2F8]">
                  <h3 className="text-sm font-semibold text-[#556070] mb-2.5">Compara con otros talleres en Bogotá</h3>
                  <div className="flex flex-wrap gap-2">
                    {conPagina.map((s) => (
                      <Link
                        key={s.id}
                        href={enlaceServicio(s)}
                        className={`h-9 px-3.5 rounded-full border border-[#DCE5F5] text-sm font-medium text-[#3B475C] inline-flex items-center hover:border-[#407BFF] hover:text-[#2F6BFF] ${foco}`}
                      >
                        Talleres de {s.label.toLowerCase()}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </Seccion>
          )}

          {/* Horario */}
          {tieneHorario && (
            <Seccion
              id="horario"
              titulo="Horario"
              accion={
                estado && (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2.5 py-1 ${ESTILO_ESTADO[estado]}`}>
                    {textoEstado}
                  </span>
                )
              }
            >
              <table className="w-full text-[15px]">
                <caption className="sr-only">Horario de atención de {data?.nombre}</caption>
                <tbody>
                  {semana.map((d) => {
                    const hoy = ahora?.dia === d.dia;
                    return (
                      <tr key={d.dia} className={hoy ? "bg-[#EEF4FF]" : ""}>
                        <th scope="row" className={`text-left font-medium py-2.5 pl-3 rounded-l-lg ${hoy ? "text-[#2F6BFF]" : "text-[#3B475C]"}`}>
                          {d.nombre}
                          {hoy && <span className="ml-2 text-xs font-semibold">Hoy</span>}
                        </th>
                        <td className={`text-right py-2.5 pr-3 rounded-r-lg ${d.tipo === "cerrado" ? "text-[#8A96AA]" : "text-[#0F1B33]"} ${hoy ? "font-semibold" : ""}`}>
                          {d.texto}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-3 text-sm text-[#556070]">En festivos el horario puede cambiar. Confirma por WhatsApp antes de ir.</p>
            </Seccion>
          )}

          {/* Contacto (celular y tableta: dentro del contenido) */}
          <div className="lg:hidden">{Contacto}</div>

          {/* Ubicación */}
          <Seccion
            id="ubicacion"
            titulo={esDomicilio ? "Zona de cobertura" : "Ubicación"}
            accion={
              !esDomicilio && (
                <a href={enlaceComoLlegar(data)} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#2F6BFF] hover:underline shrink-0">
                  Cómo llegar
                </a>
              )
            }
          >
            {esDomicilio ? (
              <p className="text-[#3B475C]">{data?.nombre} va hasta donde está tu carro en Bogotá y sus alrededores. Escríbele para confirmar si llega a tu barrio.</p>
            ) : (
              <>
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#EEF4FF] border border-[#E4EAF4]">
                  {data?.ubicacionmaps ? (
                    <iframe
                      title={`Mapa de ${data?.nombre}`}
                      src={data.ubicacionmaps}
                      className="w-full h-full"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  ) : coords ? (
                    <iframe
                      title={`Mapa de ${data?.nombre}`}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords[1] - 0.006}%2C${coords[0] - 0.004}%2C${coords[1] + 0.006}%2C${coords[0] + 0.004}&layer=mapnik&marker=${coords[0]}%2C${coords[1]}`}
                      className="w-full h-full"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-[#556070] text-sm">Mapa no disponible</div>
                  )}
                </div>
                <div className="mt-4 flex items-start gap-3">
                  <MapPin size={20} className="mt-0.5 shrink-0 text-[#407BFF]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">{data?.direccion}</p>
                    <p className="text-sm text-[#556070]">{zona(data)}</p>
                  </div>
                </div>
              </>
            )}
          </Seccion>

          {/* Opiniones */}
          <Seccion
            id="opiniones"
            titulo="Opiniones"
            accion={
              <Link
                href={`/${data?.userName}/crear-resena?ide=${data?.id}`}
                className={`h-9 px-3.5 rounded-xl bg-[#EEF4FF] text-sm font-semibold text-[#2F6BFF] inline-flex items-center gap-1.5 hover:bg-[#E0EAFF] shrink-0 ${foco}`}
              >
                <PenLine size={15} aria-hidden="true" /> Escribir opinión
              </Link>
            }
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F7FAFF] p-4">
                <p className="text-sm text-[#556070]">En Quarks</p>
                {opiniones.length > 0 ? (
                  <p className="mt-1 flex items-center gap-2">
                    <span className="text-2xl font-bold">{promedioQuarks.toFixed(1).replace(".", ",")}</span>
                    <Estrellas valor={promedioQuarks} />
                    <span className="text-sm text-[#556070]">({opiniones.length})</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[15px] text-[#3B475C]">{cargandoOpiniones ? "Cargando…" : "Aún no hay opiniones. Sé el primero."}</p>
                )}
              </div>
              {rating > 0 && (
                <div className="rounded-xl bg-[#F7FAFF] p-4">
                  <p className="text-sm text-[#556070]">En Google Maps</p>
                  <p className="mt-1 flex items-center gap-2">
                    <span className="text-2xl font-bold">{String(rating).replace(".", ",")}</span>
                    <Estrellas valor={rating} />
                    <span className="text-sm text-[#556070]">({numOpinionesMaps})</span>
                  </p>
                  {data?.urltallermaps && (
                    <a href={data.urltallermaps} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-medium text-[#2F6BFF] hover:underline">
                      Leer opiniones en Google
                    </a>
                  )}
                </div>
              )}
            </div>

            {opiniones.length > 0 && (
              <ul className="mt-5 divide-y divide-[#EEF2F8]">
                {(verTodasOpiniones ? opiniones : opiniones.slice(0, 4)).map((o) => (
                  <li key={o.id} className="py-4">
                    <div className="flex items-center gap-3">
                      {o.foto ? (
                        <img src={o.foto} alt="" className="w-10 h-10 rounded-full object-cover bg-[#EEF4FF]" loading="lazy" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-[#EEF4FF] text-[#2F6BFF] font-semibold grid place-items-center" aria-hidden="true">
                          {(o.nombre || "?").charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold leading-tight truncate">{o.nombre || "Conductor"}</p>
                        <p className="text-sm text-[#556070]">
                          {[o.marca && `${o.marca} ${o.referencia || ""}`.trim(), fechaCorta(o.fecha)].filter(Boolean).join(", ")}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 flex items-center gap-2">
                      <Estrellas valor={Number(o.calificacion) || 0} size={14} />
                      <span className="sr-only">{o.calificacion} de 5</span>
                      {o.servicios?.[0] && <span className="text-xs text-[#556070] bg-[#F1F5FC] rounded-md px-2 py-0.5">{o.servicios[0]}</span>}
                    </p>
                    {o.descripcion && <p className="mt-2 text-[15px] text-[#3B475C] leading-relaxed">{o.descripcion}</p>}
                  </li>
                ))}
              </ul>
            )}
            {opiniones.length > 4 && !verTodasOpiniones && (
              <button
                type="button"
                onClick={() => setVerTodasOpiniones(true)}
                className={`mt-2 h-11 w-full rounded-xl border border-[#407BFF] text-[#2F6BFF] text-sm font-semibold hover:bg-[#EEF4FF] ${foco}`}
              >
                Ver las {opiniones.length} opiniones
              </button>
            )}
          </Seccion>

          {/* Solicitudes recientes */}
          {revisiones.length > 0 && (
            <Seccion id="solicitudes" titulo="Lo que han pedido otros conductores">
              <ul className="grid sm:grid-cols-2 gap-3">
                {revisiones.map((r) => (
                  <li key={r.id} className="rounded-xl border border-[#E4EAF4] p-4">
                    <p className="font-semibold">{[r.marca, r.referencia].filter(Boolean).join(" ") || "Vehículo"}</p>
                    {r.servicios?.length > 0 && <p className="text-sm text-[#2F6BFF] mt-0.5">{r.servicios.join(", ")}</p>}
                    {r.descripcion && <p className="mt-2 text-sm text-[#3B475C] line-clamp-3">{r.descripcion}</p>}
                    {r.fecha && <p className="mt-2 text-xs text-[#8A96AA]">{fechaCorta(r.fecha)}</p>}
                  </li>
                ))}
              </ul>
            </Seccion>
          )}

          {/* Preguntas frecuentes */}
          <Seccion id="preguntas" titulo="Preguntas frecuentes">
            <div className="divide-y divide-[#EEF2F8]">
              {preguntas.map((f) => (
                <details key={f.p} className="group py-1">
                  <summary className={`flex items-center justify-between gap-4 cursor-pointer list-none py-3 font-semibold rounded-lg [&::-webkit-details-marker]:hidden ${foco}`}>
                    {f.p}
                    <ChevronDown size={20} className="shrink-0 text-[#407BFF] transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                  </summary>
                  <p className="pb-3 text-[#556070]">{f.r}</p>
                </details>
              ))}
            </div>
          </Seccion>
        </div>

        {/* Columna de contacto (escritorio) */}
        <aside className="hidden lg:block" aria-label="Contacto">
          <div className="sticky top-[136px]">{Contacto}</div>
        </aside>
      </div>

      {/* ───────── Talleres similares ───────── */}
      {similares.length > 0 && (
        <section aria-labelledby="t-similares" className="bg-white border-t border-[#E4EAF4]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-14">
            <h2 id="t-similares" className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em]">
              Otros talleres que te pueden servir
            </h2>
            <p className="mt-2 text-[#556070]">
              Con servicios parecidos{data?.localidad ? ` o en ${nombreLocalidad(data.localidad)}` : ""}. Compara antes de decidir.
            </p>
            <ul className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {similares.map((t, i) => (
                <li key={t.id}>
                  <TallerCard taller={t} numero={i + 1} ahora={ahora} />
                </li>
              ))}
            </ul>
            <Link href="/#talleres" className="mt-8 inline-flex h-11 px-5 rounded-xl border border-[#407BFF] text-[#2F6BFF] text-sm font-semibold items-center hover:bg-[#EEF4FF]">
              Ver todos los talleres
            </Link>
          </div>
        </section>
      )}

      {/* ───────── Barra de contacto fija (celular) ───────── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E4EAF4] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2">
        {data?.telefono && (
          <button
            type="button"
            onClick={() => setLlamarAbierto(true)}
            className={`h-12 w-14 shrink-0 rounded-xl border border-[#DCE5F5] grid place-items-center ${foco}`}
            aria-label={`Llamar a ${data?.nombre}`}
          >
            <Phone size={20} aria-hidden="true" />
          </button>
        )}
        {!esDomicilio && (
          <a
            href={enlaceComoLlegar(data)}
            target="_blank"
            rel="noopener noreferrer"
            className={`h-12 w-14 shrink-0 rounded-xl border border-[#DCE5F5] grid place-items-center ${foco}`}
            aria-label="Cómo llegar"
          >
            <Navigation size={20} aria-hidden="true" />
          </a>
        )}
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={`h-12 flex-1 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center gap-2 ${foco}`}
        >
          <IconoWhatsapp /> Escribir por WhatsApp
        </a>
      </div>

      {/* Foto ampliada */}
      {fotoAbierta && (
        <div role="dialog" aria-modal="true" aria-label="Foto ampliada" className="fixed inset-0 z-[60] bg-[#0F1B33]/90 flex items-center justify-center p-4" onClick={() => setFotoAbierta(null)}>
          <button type="button" onClick={() => setFotoAbierta(null)} className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white grid place-items-center" aria-label="Cerrar">
            <X size={22} aria-hidden="true" />
          </button>
          <img src={fotoAbierta} alt={data?.nombre} className="max-h-[85vh] max-w-full rounded-2xl" onClick={(e) => e.stopPropagation()} />
          {fotos.length > 1 && (
            <div className="absolute bottom-6 inset-x-0 flex justify-center gap-2 px-4 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
              {fotos.map((f) => (
                <button key={f} type="button" onClick={() => setFotoAbierta(f)} className={`w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 ${f === fotoAbierta ? "border-white" : "border-transparent opacity-70"}`}>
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
