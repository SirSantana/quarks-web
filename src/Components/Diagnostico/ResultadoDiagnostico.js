// Página de un diagnóstico: qué puede estar pasando, cuánto cuesta y qué talleres lo atienden
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Car,
  ChevronRight,
  AlertTriangle,
  Loader2,
  RotateCcw,
  Search,
  Wrench,
  CircleDollarSign,
  ListChecks,
  MessageCircleQuestion,
  Plus,
  ArrowRight,
} from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import TallerCard from "@/src/Components/HomeV2/TallerCard";
import { ahoraEnBogota } from "@/src/Components/HomeV2/utilsTaller";
import { urlServicio } from "@/src/Components/Servicios/serviciosData";
import { parsearPrecios, pesos, vehiculoDe, primeraMayuscula } from "./diagnosticoData";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const ESPERA_MAXIMA = 90_000;

// ─── Mientras la IA trabaja ────────────────────────────────────────────────
function Analizando({ problema, estado, onReintentar }) {
  const fallo = estado === "error" || estado === "lento";
  return (
    <main className="min-h-[70vh] bg-[#F5F8FF] px-4 py-16 sm:py-24">
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-[#E4EAF4] p-6 sm:p-8 text-center">
        {fallo ? (
          <AlertTriangle size={36} className="mx-auto text-[#D97706]" aria-hidden="true" />
        ) : (
          <Loader2 size={36} className="mx-auto text-[#2F6BFF] animate-spin" aria-hidden="true" />
        )}
        <h1 className="mt-5 text-2xl font-semibold text-[#0F1B33]" aria-live="polite">
          {estado === "error"
            ? "No pudimos terminar el diagnóstico"
            : estado === "lento"
            ? "Está tardando más de lo normal"
            : "Estamos analizando tu carro"}
        </h1>
        <p className="mt-2 text-[#556070]">
          {fallo ? "Puede ser un problema momentáneo. Inténtalo de nuevo." : "Suele tardar entre 10 y 30 segundos. No cierres esta página."}
        </p>
        {problema && (
          <blockquote className="mt-6 rounded-xl bg-[#F7FAFF] border border-[#E4EAF4] px-4 py-3 text-left text-[15px] text-[#3B475C]">
            {primeraMayuscula(problema)}
          </blockquote>
        )}
        {fallo && (
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              onClick={onReintentar}
              className={`h-11 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F56D6] ${foco}`}
            >
              <RotateCcw size={18} aria-hidden="true" /> Intentar de nuevo
            </button>
            <Link href="/diagnostico" className={`h-11 px-5 rounded-xl border border-[#DCE5F5] text-[#0F1B33] font-semibold inline-flex items-center justify-center hover:bg-[#F5F8FF] ${foco}`}>
              Escribir otro problema
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

// Encabezado de cada bloque del diagnóstico
function Titulo({ icono: Icono, children, id }) {
  return (
    <h2 id={id} className="flex items-center gap-2.5 text-xl sm:text-[22px] font-semibold text-[#0F1B33] scroll-mt-24">
      <span className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#2F6BFF] grid place-items-center shrink-0">
        <Icono size={18} aria-hidden="true" />
      </span>
      {children}
    </h2>
  );
}

export default function ResultadoDiagnostico({ datos: iniciales, slug, relacionados = [] }) {
  const [datos, setDatos] = useState(iniciales);
  const [estado, setEstado] = useState(iniciales.diagnostico.status);
  const [ahora, setAhora] = useState(null);
  const intento = useRef(0);

  useEffect(() => {
    setAhora(ahoraEnBogota());
    const id = setInterval(() => setAhora(ahoraEnBogota()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Si el diagnóstico no está listo: se pide el análisis y se consulta hasta que termine
  useEffect(() => {
    if (estado === "done" || estado === "lento") return;
    if (estado === "error" && intento.current === 0) return;
    let activo = true;
    const inicio = Date.now();
    fetch("/api/diagnostico/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    }).catch(() => {});

    const consultar = async () => {
      if (!activo) return;
      try {
        const res = await fetch(`/api/diagnostico/${encodeURIComponent(slug)}`, { cache: "no-store" });
        if (res.ok) {
          const nuevos = await res.json();
          const s = nuevos.diagnostico?.status;
          if (s === "done") {
            setDatos(nuevos);
            setEstado("done");
            return;
          }
          if (s === "error" && Date.now() - inicio > 5000) {
            setEstado("error");
            return;
          }
        }
      } catch {}
      if (Date.now() - inicio > ESPERA_MAXIMA) setEstado("lento");
      else setTimeout(consultar, 2500);
    };
    const t = setTimeout(consultar, 2500);
    return () => {
      activo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, estado === "done", intento.current]);

  const reintentar = () => {
    intento.current += 1;
    setEstado("pending");
  };

  const d = datos.diagnostico;

  if (estado !== "done") {
    return (
      <>
        <Encabezado enInicio={false} />
        <Analizando problema={d.mensaje_usuario} estado={estado === "error" && intento.current === 0 ? "error" : estado} onReintentar={reintentar} />
      </>
    );
  }

  const problema = primeraMayuscula(d.mensaje_usuario);
  const vehiculo = vehiculoDe(d);
  const precios = parsearPrecios(d.precios);
  const servicios = datos.servicios || [];
  const talleres = datos.talleres || [];
  const principal = servicios[0];

  return (
    <>
      <Encabezado enInicio={false} />
      <main className="bg-white">
        {/* ── Encabezado del diagnóstico ─────────────────────────────── */}
        <section className="bg-gradient-to-b from-[#EEF4FF] to-white border-b border-[#E4EAF4]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-10 sm:pb-12">
            <nav aria-label="Ruta" className="text-sm text-[#556070]">
              <ol className="flex flex-wrap items-center gap-1">
                <li>
                  <Link href="/" className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                    Inicio
                  </Link>
                </li>
                <ChevronRight size={14} aria-hidden="true" />
                <li>
                  <Link href="/diagnosticos" className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                    Diagnósticos
                  </Link>
                </li>
              </ol>
            </nav>
            <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DCE5F5] px-3 py-1 text-[13px] font-medium text-[#1F56D6]">
              <Wrench size={14} aria-hidden="true" /> Diagnóstico orientativo
            </p>
            <h1 className="mt-3 max-w-3xl text-[26px] sm:text-[34px] leading-tight font-semibold text-[#0F1B33] text-balance">{problema}</h1>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-[#3B475C]">
              {vehiculo && (
                <span className="inline-flex items-center gap-2">
                  <Car size={18} className="text-[#2F6BFF]" aria-hidden="true" /> {vehiculo}
                </span>
              )}
              {precios.items.length > 0 && (
                <span className="inline-flex items-center gap-2">
                  <CircleDollarSign size={18} className="text-[#2F6BFF]" aria-hidden="true" />
                  Reparación estimada: <strong className="font-semibold text-[#0F1B33]">{pesos(precios.min)} – {pesos(precios.max)}</strong>
                </span>
              )}
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <a
                href="#talleres"
                className={`h-12 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F56D6] ${foco}`}
              >
                <Search size={18} aria-hidden="true" /> Ver talleres que lo arreglan
              </a>
              <Link
                href="/diagnostico"
                className={`h-12 px-5 rounded-xl bg-white border border-[#DCE5F5] text-[#0F1B33] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F5F8FF] ${foco}`}
              >
                <Plus size={18} aria-hidden="true" /> Nuevo diagnóstico
              </Link>
            </div>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid lg:grid-cols-[minmax(0,1fr)_320px] gap-10 lg:gap-14">
          <article className="min-w-0 space-y-12">
            {/* Qué puede estar pasando */}
            <section aria-labelledby="t-diagnostico">
              <Titulo icono={Wrench} id="t-diagnostico">
                Qué puede estar pasando
              </Titulo>
              <p className="mt-4 text-[17px] leading-[1.75] text-[#3B475C]">{d.diagnostico}</p>
            </section>

            {d.causas.length > 0 && (
              <section aria-labelledby="t-causas">
                <Titulo icono={Search} id="t-causas">
                  Causas probables
                </Titulo>
                <ul className="mt-4 grid sm:grid-cols-2 gap-2.5">
                  {d.causas.map((c) => (
                    <li key={c} className="flex gap-3 rounded-xl border border-[#E4EAF4] bg-[#F7FAFF] px-4 py-3 text-[15px] text-[#0F1B33]">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#2F6BFF] shrink-0" aria-hidden="true" />
                      {c}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {d.soluciones.length > 0 && (
              <section aria-labelledby="t-soluciones">
                <Titulo icono={ListChecks} id="t-soluciones">
                  Qué hacer, en este orden
                </Titulo>
                <ol className="mt-4 space-y-3">
                  {d.soluciones.map((s, i) => (
                    <li key={s} className="flex gap-3.5 text-[16px] leading-relaxed text-[#3B475C]">
                      <span className="w-7 h-7 rounded-full bg-[#2F6BFF] text-white text-sm font-semibold grid place-items-center shrink-0">{i + 1}</span>
                      <span className="pt-0.5">{s}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {precios.items.length > 0 && (
              <section aria-labelledby="t-precios">
                <Titulo icono={CircleDollarSign} id="t-precios">
                  Cuánto puede costar
                </Titulo>
                <div className="mt-4 rounded-2xl border border-[#E4EAF4] overflow-hidden">
                  <table className="w-full text-left text-[15px]">
                    <caption className="sr-only">Costos estimados de reparación en pesos colombianos</caption>
                    <thead className="bg-[#F5F8FF] text-sm text-[#556070]">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Trabajo o repuesto
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium text-right">
                          Rango (COP)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {precios.items.map((p) => (
                        <tr key={p.item} className="border-t border-[#EEF2F8]">
                          <td className="px-4 py-3 text-[#0F1B33]">{p.item}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap font-medium text-[#0F1B33] tabular-nums">
                            {pesos(p.min)} – {pesos(p.max)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-sm text-[#556070]">
                  Son valores de referencia en {d.city || "Bogotá"}: el precio final depende del taller, los repuestos y lo que encuentren al revisar. No todos los trabajos
                  suelen ser necesarios; pide una cotización antes de autorizar.
                </p>
              </section>
            )}

            {/* Talleres */}
            <section aria-labelledby="t-talleres" id="talleres" className="scroll-mt-24">
              <Titulo icono={Car} id="t-talleres">
                Talleres que pueden ayudarte
              </Titulo>
              {servicios.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {servicios.map((s) => (
                    <Link
                      key={s.slug}
                      href={urlServicio(s.slug)}
                      className={`inline-flex items-center gap-2 h-10 pl-1.5 pr-3.5 rounded-full border border-[#DCE5F5] bg-white text-sm font-medium text-[#0F1B33] hover:border-[#2F6BFF] hover:text-[#1F56D6] ${foco}`}
                    >
                      <img src={s.icono} alt="" width="28" height="28" className="w-7 h-7 rounded-full bg-[#EEF4FF] object-contain p-0.5" />
                      {s.label}
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              )}
              {talleres.length > 0 ? (
                <>
                  <ul className="mt-5 grid sm:grid-cols-2 gap-4">
                    {talleres.map((t, i) => (
                      <li key={t.id}>
                        <TallerCard taller={t} numero={i + 1} ahora={ahora} servicioActivo={principal} />
                      </li>
                    ))}
                  </ul>
                  {principal && (
                    <Link
                      href={urlServicio(principal.slug)}
                      className={`mt-5 inline-flex items-center gap-1.5 font-semibold text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}
                    >
                      Ver todos los talleres de {principal.label.toLowerCase()} en Bogotá <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  )}
                </>
              ) : (
                <p className="mt-4 text-[#556070]">
                  Elige uno de los servicios de arriba para ver los talleres de Bogotá que lo ofrecen, con su horario y WhatsApp.
                </p>
              )}
            </section>

            {d.faqs.length > 0 && (
              <section aria-labelledby="t-preguntas">
                <Titulo icono={MessageCircleQuestion} id="t-preguntas">
                  Preguntas frecuentes
                </Titulo>
                <div className="mt-4 divide-y divide-[#E4EAF4] border-y border-[#E4EAF4]">
                  {d.faqs.map((f) => (
                    <details key={f.q} className="group py-1">
                      <summary
                        className={`flex items-center justify-between gap-4 py-3 cursor-pointer list-none text-[16px] font-medium text-[#0F1B33] rounded ${foco} [&::-webkit-details-marker]:hidden`}
                      >
                        {f.q}
                        <Plus size={18} className="shrink-0 text-[#2F6BFF] transition-transform group-open:rotate-45" aria-hidden="true" />
                      </summary>
                      <p className="pb-4 text-[15px] leading-relaxed text-[#3B475C]">{f.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            <aside className="flex gap-3 rounded-2xl bg-[#FFF8EB] border border-[#FCE3B4] p-4 text-[15px] text-[#5C4210]">
              <AlertTriangle size={20} className="shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
              <p>
                <strong className="font-semibold">Este diagnóstico es orientativo y lo genera una inteligencia artificial.</strong> Confírmalo con un mecánico antes de
                cambiar piezas. Si el carro pierde frenos, se recalienta, huele a gasolina o sale humo, no lo sigas manejando y pide ayuda.
              </p>
            </aside>
          </article>

          {/* ── Resumen lateral ─────────────────────────────────────── */}
          <aside className="lg:sticky lg:top-24 self-start space-y-4">
            <div className="rounded-2xl border border-[#E4EAF4] p-5">
              <h2 className="text-base font-semibold text-[#0F1B33]">Resumen</h2>
              <dl className="mt-3 text-[15px]">
                {vehiculo && (
                  <div className="flex justify-between gap-4 py-2 border-b border-[#EEF2F8]">
                    <dt className="text-[#556070]">Vehículo</dt>
                    <dd className="font-medium text-[#0F1B33] text-right">{vehiculo}</dd>
                  </div>
                )}
                {d.causas.length > 0 && (
                  <div className="flex justify-between gap-4 py-2 border-b border-[#EEF2F8]">
                    <dt className="text-[#556070]">Causas posibles</dt>
                    <dd className="font-medium text-[#0F1B33]">{d.causas.length}</dd>
                  </div>
                )}
                {precios.items.length > 0 && (
                  <div className="py-2">
                    <dt className="text-[#556070]">Costo estimado</dt>
                    <dd className="mt-1 text-[22px] font-semibold text-[#1F56D6] tabular-nums">
                      {pesos(precios.min)} – {pesos(precios.max)}
                    </dd>
                  </div>
                )}
              </dl>
              {principal && (
                <Link
                  href={urlServicio(principal.slug)}
                  className={`mt-4 h-11 w-full rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F56D6] ${foco}`}
                >
                  Talleres de {principal.label.toLowerCase()}
                </Link>
              )}
            </div>

            {relacionados.length > 0 && (
              <div className="rounded-2xl border border-[#E4EAF4] p-5">
                <h2 className="text-base font-semibold text-[#0F1B33]">Otros diagnósticos</h2>
                <ul className="mt-2">
                  {relacionados.map((r) => (
                    <li key={r.slug} className="border-b border-[#EEF2F8] last:border-0">
                      <Link href={`/diagnostico/${r.slug}`} className={`block py-2.5 text-[14px] leading-snug text-[#3B475C] hover:text-[#1F56D6] rounded ${foco}`}>
                        {primeraMayuscula(r.mensaje_usuario)}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/diagnosticos" className={`mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}>
                  Ver todos <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
