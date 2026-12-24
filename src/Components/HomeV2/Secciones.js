// Secciones informativas del home: servicios, localidades, herramientas, guías,
// cómo funciona, preguntas frecuentes y registro de talleres.
import Link from "next/link";
import { CalendarDays, ScanLine, Stethoscope, Package, Fuel, BookOpen, ChevronDown, Search, Clock, MessageCircle } from "lucide-react";
import {
  SERVICIOS,
  localidadesDe,
  GUIAS,
  HERRAMIENTAS,
  FAQS,
  nombreLocalidad,
  tallerTieneServicio,
} from "./homeData";

const ICONOS = { calendar: CalendarDays, scan: ScanLine, stethoscope: Stethoscope, package: Package, fuel: Fuel, book: BookOpen };


function Encabezado({ id, titulo, texto, centrado = false }) {
  return (
    <div className={`max-w-2xl ${centrado ? "mx-auto text-center" : ""}`}>
      <h2 id={id} className="text-2xl sm:text-[32px] sm:leading-tight font-bold tracking-[-0.02em] text-[#0F1B33]">
        {titulo}
      </h2>
      {texto && <p className="mt-3 text-base sm:text-lg text-[#556070]">{texto}</p>}
    </div>
  );
}

// ───────── Servicios (enlaces a las páginas de cada servicio: SEO interno) ─────────
export function SeccionServicios({ talleres = [] }) {
  const CONTEO_SERVICIO = Object.fromEntries(SERVICIOS.map((s) => [s.id, talleres.filter((t) => tallerTieneServicio(t, s.id)).length]));
  return (
    <section id="servicios" aria-labelledby="t-servicios" className="bg-white scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Encabezado
          id="t-servicios"
          titulo="Talleres por servicio en Bogotá"
          texto="Elige lo que necesita tu carro y compara los talleres que lo ofrecen: horarios, ubicación y calificaciones."
        />
        <ul className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {SERVICIOS.map((s) => (
            <li key={s.id}>
              <Link
                href={`/explore/talleres/carro/${s.slug}/bogota`}
                className="group h-full flex items-center gap-2.5 sm:gap-4 rounded-2xl border border-[#E4EAF4] bg-white p-3 sm:p-4 hover:border-[#407BFF] hover:bg-[#F7FAFF] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
              >
                <span className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#EEF4FF] grid place-items-center">
                  <img src={s.icono} alt="" width="28" height="28" loading="lazy" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] sm:text-[15px] font-semibold text-[#0F1B33] leading-snug hyphens-auto [overflow-wrap:anywhere] sm:[overflow-wrap:normal] group-hover:text-[#2F6BFF]">
                    {/* En celular se muestra solo el servicio; el texto completo queda para lectores y buscadores */}
                    <span className="sr-only sm:not-sr-only">Talleres de </span>
                    <span className="sm:hidden">{s.label}</span>
                    <span className="hidden sm:inline">{s.label.toLowerCase()}</span>
                  </span>
                  <span className="block text-xs sm:text-sm text-[#556070] mt-0.5">
                    {CONTEO_SERVICIO[s.id]} {CONTEO_SERVICIO[s.id] === 1 ? "taller" : "talleres"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ───────── Localidades (filtran la lista de arriba) ─────────
export function SeccionLocalidades({ talleres = [], onElegir }) {
  const LOCALIDADES = localidadesDe(talleres);
  const CONTEO_LOCALIDAD = Object.fromEntries(LOCALIDADES.map((l) => [l, talleres.filter((t) => t.localidad === l).length]));
  return (
    <section aria-labelledby="t-localidades" className="bg-[#F5F8FF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 md:flex md:items-center md:justify-between gap-10">
        <Encabezado
          id="t-localidades"
          titulo="Talleres mecánicos por localidad"
          texto="Encuentra un taller cerca de tu casa o tu trabajo."
        />
        <ul className="mt-6 md:mt-0 flex flex-wrap gap-2 md:max-w-xl md:justify-end">
          {LOCALIDADES.map((l) => (
            <li key={l}>
              <button
                type="button"
                onClick={() => onElegir(l)}
                className="h-11 px-4 rounded-full bg-white border border-[#DCE5F5] text-sm font-medium text-[#0F1B33] inline-flex items-center gap-2 hover:border-[#407BFF] hover:text-[#2F6BFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
              >
                {nombreLocalidad(l)}
                <span className="text-xs text-[#556070] bg-[#F1F5FC] rounded-full px-2 py-0.5">{CONTEO_LOCALIDAD[l]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ───────── Cómo funciona ─────────
const PASOS = [
  { icono: Search, t: "Busca lo que necesitas", d: "Escribe el servicio o el problema, elige tu localidad o usa tu ubicación." },
  { icono: Clock, t: "Compara antes de ir", d: "Revisa quién está abierto, qué servicios ofrece y cómo lo califican otros conductores." },
  { icono: MessageCircle, t: "Escríbele al taller", d: "Pide información o una cotización por WhatsApp, sin registrarte." },
];

export function SeccionComoFunciona() {
  return (
    <section aria-labelledby="t-como" className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Encabezado id="t-como" titulo="Así encuentras tu taller en Quarks" centrado />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {PASOS.map(({ icono: Icono, t, d }, i) => (
            <li key={t} className="relative rounded-2xl bg-[#F5F8FF] p-6 sm:p-7">
              <span className="absolute top-6 right-6 text-sm font-semibold text-[#407BFF]" aria-hidden="true">
                Paso {i + 1}
              </span>
              <span className="w-12 h-12 rounded-xl bg-[#407BFF] text-white grid place-items-center">
                <Icono size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-[#0F1B33]">{t}</h3>
              <p className="mt-2 text-[#556070]">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ───────── Herramientas gratuitas del sitio ─────────
export function SeccionHerramientas() {
  return (
    <section id="herramientas" aria-labelledby="t-herramientas" className="bg-[#F5F8FF] scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Encabezado
          id="t-herramientas"
          titulo="Herramientas gratis para conductores"
          texto="Resuelve dudas del día a día antes de ir al taller."
        />
        <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {HERRAMIENTAS.map((h) => {
            const Icono = ICONOS[h.icono];
            return (
              <li key={h.href}>
                <Link
                  href={h.href}
                  className="group h-full flex gap-4 rounded-2xl bg-white border border-[#E4EAF4] p-5 hover:border-[#407BFF] hover:shadow-[0_8px_24px_-12px_rgba(64,123,255,0.35)] transition-[border-color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
                >
                  <span className="shrink-0 w-11 h-11 rounded-xl bg-[#EEF4FF] text-[#407BFF] grid place-items-center">
                    <Icono size={22} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold text-[#0F1B33] group-hover:text-[#2F6BFF]">{h.titulo}</span>
                    <span className="block mt-1 text-sm text-[#556070]">{h.texto}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ───────── Guías del blog ─────────
export function SeccionGuias() {
  return (
    <section id="guias" aria-labelledby="t-guias" className="bg-white scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <Encabezado id="t-guias" titulo="Guías para entender tu carro" texto="Aprende a reconocer fallas comunes y llega al taller sabiendo qué preguntar." />
          <div className="shrink-0 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            <Link href="/blog" className="text-[#2F6BFF] hover:underline">
              Ver todas las guías
            </Link>
            <Link href="/posts" className="text-[#2F6BFF] hover:underline">
              Historias de carros y camiones
            </Link>
          </div>
        </div>
        <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {GUIAS.map((g) => (
            <li key={g.slug}>
              <Link href={`/blog/${g.slug}`} className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]">
                <span className="block aspect-[16/10] rounded-2xl overflow-hidden bg-[#EEF4FF]">
                  <img
                    src={g.imagen}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 motion-reduce:transition-none"
                  />
                </span>
                <h3 className="mt-4 font-semibold text-[#0F1B33] leading-snug group-hover:text-[#2F6BFF]">{g.titulo}</h3>
                <p className="mt-1.5 text-sm text-[#556070]">{g.resumen}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ───────── Preguntas frecuentes (el JSON-LD está en pages/index.js) ─────────
export function SeccionPreguntas() {
  return (
    <section id="preguntas" aria-labelledby="t-preguntas" className="bg-[#F5F8FF] scroll-mt-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <Encabezado id="t-preguntas" titulo="Preguntas frecuentes" centrado />
        <div className="mt-10 space-y-3">
          {FAQS.map((f) => (
            <details key={f.p} className="group rounded-2xl bg-white border border-[#E4EAF4] open:border-[#BFD3FF]">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 sm:px-6 sm:py-5 font-semibold text-[#0F1B33] rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF] [&::-webkit-details-marker]:hidden">
                {f.p}
                <ChevronDown size={20} className="shrink-0 text-[#407BFF] transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-5 sm:px-6 -mt-1 text-[#556070]">{f.r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ───────── Registro de talleres ─────────
export function SeccionTalleres() {
  return (
    <section aria-labelledby="t-registro" className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-[#2F6BFF] px-6 py-10 sm:px-12 sm:py-14 md:flex md:items-center md:justify-between gap-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute right-24 -bottom-32 w-72 h-72 rounded-full bg-white/5" />
          <div className="relative max-w-xl">
            <h2 id="t-registro" className="text-2xl sm:text-[32px] sm:leading-tight font-bold tracking-[-0.02em] text-white">
              ¿Tienes un taller en Bogotá?
            </h2>
            <p className="mt-3 text-white/90 text-base sm:text-lg">
              Crea el perfil de tu taller con tus servicios, horario y ubicación, y recibe mensajes de conductores que buscan lo que haces.
            </p>
          </div>
          <Link
            href="/registro"
            className="relative mt-8 md:mt-0 shrink-0 inline-flex h-12 px-7 items-center rounded-xl bg-white text-[#2F6BFF] font-semibold hover:bg-[#EEF4FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Registrar mi taller
          </Link>
        </div>
      </div>
    </section>
  );
}
