// Página de entrada del diagnóstico: formulario, cómo funciona y diagnósticos recientes
import Link from "next/link";
import { ChevronRight, Car, Plus, ShieldCheck, Wrench, CircleDollarSign, Search } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import FormularioDiagnostico from "./FormularioDiagnostico";
import { SERVICIOS_PAGINA, urlServicio } from "@/src/Components/Servicios/serviciosData";
import { primeraMayuscula } from "./diagnosticoData";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

export const PREGUNTAS_DIAGNOSTICO = [
  {
    p: "¿El diagnóstico tiene costo?",
    r: "No. Es gratis y no necesitas registrarte. Al final te mostramos talleres de Bogotá que hacen ese trabajo para que les escribas por WhatsApp y pidas una cotización.",
  },
  {
    p: "¿Reemplaza la revisión de un mecánico?",
    r: "No. Es una orientación generada con inteligencia artificial a partir de lo que describes: te ayuda a entender qué puede estar pasando, qué preguntar y cuánto podría costar. El mecánico confirma la causa al revisar el carro.",
  },
  {
    p: "¿Qué pasa con lo que escribo?",
    r: "El diagnóstico queda publicado para que otros conductores con el mismo problema lo encuentren. Si escribes un teléfono o un correo, lo ocultamos antes de guardarlo. No escribas nombres ni placas.",
  },
  {
    p: "¿Cómo obtengo un mejor resultado?",
    r: "Cuenta qué notas (ruido, olor, vibración, luz en el tablero), cuándo pasa (al frenar, en frío, en subida) y desde cuándo. Agregar la marca, el modelo y el año también ayuda.",
  },
];

const SERVICIOS_RAPIDOS = ["taller-mecanico", "frenos", "suspension", "motor", "electricos", "aire-acondicionado", "electronica", "latoneria-y-pintura"]
  .map((s) => SERVICIOS_PAGINA.find((x) => x.slug === s))
  .filter(Boolean);

function TarjetaDiagnostico({ item }) {
  return (
    <Link
      href={`/diagnostico/${item.slug}`}
      className={`group h-full flex flex-col rounded-2xl border border-[#E4EAF4] bg-white p-5 hover:border-[#2F6BFF] hover:shadow-[0_8px_24px_-12px_rgba(47,107,255,0.35)] transition-[border-color,box-shadow] ${foco}`}
    >
      {item.vehiculo && (
        <span className="inline-flex items-center gap-1.5 text-[13px] text-[#556070]">
          <Car size={15} aria-hidden="true" /> {item.vehiculo}
        </span>
      )}
      <h3 className="mt-1.5 text-[16px] font-semibold leading-snug text-[#0F1B33] group-hover:text-[#1F56D6] line-clamp-3">{primeraMayuscula(item.mensaje_usuario)}</h3>
      {item.resumen && <p className="mt-2 text-sm leading-relaxed text-[#556070] line-clamp-3">{item.resumen}</p>}
      {item.servicios?.length > 0 && (
        <div className="mt-auto pt-4 flex flex-wrap gap-1.5">
          {item.servicios.map((s) => (
            <span key={s} className="px-2.5 py-1 rounded-full bg-[#EEF4FF] text-xs text-[#1F56D6]">
              {s}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}

export { TarjetaDiagnostico };

export default function InicioDiagnostico({ recientes = [], total = 0 }) {
  return (
    <>
      <Encabezado enInicio={false} />
      <main>
        {/* ── Formulario ─────────────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#EEF4FF] via-[#F5F8FF] to-white">
          <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#407BFF]/10" />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20 grid lg:grid-cols-[1fr_minmax(0,540px)] gap-10 lg:gap-14 items-start">
            <div className="lg:pt-6">
              <h1 className="text-[32px] sm:text-[44px] leading-[1.1] font-semibold tracking-tight text-[#0F1B33] text-balance">
                ¿Qué le pasa a tu carro?
              </h1>
              <p className="mt-4 max-w-xl text-[17px] sm:text-lg leading-relaxed text-[#3B475C]">
                Describe la falla con tus palabras. En segundos te mostramos las causas más probables, cuánto puede costar la reparación en Bogotá y qué
                talleres te pueden ayudar.
              </p>
              <ul className="mt-7 space-y-3 text-[15px] text-[#0F1B33]">
                {[
                  [Search, "Causas probables y qué revisar primero"],
                  [CircleDollarSign, "Rango de precios de repuestos y mano de obra"],
                  [Wrench, "Talleres de Bogotá que hacen ese trabajo, con WhatsApp"],
                  [ShieldCheck, "Gratis y sin registro"],
                ].map(([Icono, texto]) => (
                  <li key={texto} className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-white border border-[#DCE5F5] text-[#2F6BFF] grid place-items-center shrink-0">
                      <Icono size={16} aria-hidden="true" />
                    </span>
                    {texto}
                  </li>
                ))}
              </ul>
            </div>
            <FormularioDiagnostico />
          </div>
        </section>

        {/* ── Cómo funciona ──────────────────────────────────────────── */}
        <section aria-labelledby="t-como" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <h2 id="t-como" className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">
            Cómo funciona
          </h2>
          <ol className="mt-6 grid md:grid-cols-3 gap-4">
            {[
              ["Cuenta qué notas", "Un ruido, una vibración, una luz en el tablero. Di cuándo pasa y desde cuándo."],
              ["Recibe el diagnóstico", "Causas probables, qué hacer primero y un rango de precios de la reparación."],
              ["Elige un taller", "Te mostramos talleres de Bogotá que hacen ese trabajo. Escríbeles y pide una cotización."],
            ].map(([titulo, texto], i) => (
              <li key={titulo} className="rounded-2xl border border-[#E4EAF4] bg-[#F7FAFF] p-5">
                <span className="w-9 h-9 rounded-full bg-[#2F6BFF] text-white font-semibold grid place-items-center">{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold text-[#0F1B33]">{titulo}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#556070]">{texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Recientes ──────────────────────────────────────────────── */}
        {recientes.length > 0 && (
          <section aria-labelledby="t-recientes" className="bg-[#F5F8FF] border-y border-[#E4EAF4]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="t-recientes" className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">
                    Problemas que otros conductores ya consultaron
                  </h2>
                  <p className="mt-1.5 text-[#556070]">Quizás tu falla ya tiene respuesta.</p>
                </div>
                <Link href="/diagnosticos" className={`inline-flex items-center gap-1 font-semibold text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}>
                  Ver los {total > 0 ? total : ""} diagnósticos <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </div>
              <ul className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {recientes.map((r) => (
                  <li key={r.slug}>
                    <TarjetaDiagnostico item={r} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ── Si ya sabes qué necesitas ─────────────────────────────── */}
        <section aria-labelledby="t-servicios" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <h2 id="t-servicios" className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">
            ¿Ya sabes qué necesita tu carro?
          </h2>
          <p className="mt-1.5 text-[#556070]">Ve directo a los talleres de Bogotá por servicio.</p>
          <ul className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            {SERVICIOS_RAPIDOS.map((s) => (
              <li key={s.slug}>
                <Link
                  href={urlServicio(s.slug)}
                  className={`h-full flex items-center gap-3 rounded-2xl border border-[#E4EAF4] bg-white p-3 text-[15px] font-medium text-[#0F1B33] hover:border-[#2F6BFF] hover:text-[#1F56D6] ${foco}`}
                >
                  <img src={s.icono} alt="" width="40" height="40" className="w-10 h-10 rounded-xl bg-[#EEF4FF] object-contain p-1 shrink-0" />
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Preguntas ──────────────────────────────────────────────── */}
        <section aria-labelledby="t-preguntas" className="max-w-3xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
          <h2 id="t-preguntas" className="text-2xl sm:text-[28px] font-semibold text-[#0F1B33]">
            Preguntas frecuentes
          </h2>
          <div className="mt-5 divide-y divide-[#E4EAF4] border-y border-[#E4EAF4]">
            {PREGUNTAS_DIAGNOSTICO.map((f) => (
              <details key={f.p} className="group py-1">
                <summary
                  className={`flex items-center justify-between gap-4 py-3.5 cursor-pointer list-none text-[16px] font-medium text-[#0F1B33] rounded ${foco} [&::-webkit-details-marker]:hidden`}
                >
                  {f.p}
                  <Plus size={18} className="shrink-0 text-[#2F6BFF] transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="pb-4 text-[15px] leading-relaxed text-[#3B475C]">{f.r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
