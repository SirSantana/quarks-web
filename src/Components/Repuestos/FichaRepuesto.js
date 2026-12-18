// Página de un repuesto: foto, precio, compra por WhatsApp, ficha y repuestos relacionados
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Minus, Plus, MessageCircle, HelpCircle, Copy, Check } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { urlServicio } from "@/src/Components/Servicios/serviciosData";
import { SITE_URL } from "@/src/Components/HomeV2/utilsTaller";
import { ImagenRepuesto, Precio, TileRepuesto, Condiciones, PREGUNTAS_REPUESTOS, foco } from "./RepuestoUI";
import { enlaceWhatsappRepuesto, pesos, slugify } from "./repuestosUtils";

function Copiable({ valor }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(valor).then(() => {
          setCopiado(true);
          setTimeout(() => setCopiado(false), 1500);
        });
      }}
      className={`inline-flex items-center gap-1.5 font-medium text-[#0F1B33] hover:text-[#1F56D6] rounded tabular-nums ${foco}`}
    >
      {valor}
      {copiado ? <Check size={14} className="text-[#0E8A4F]" aria-hidden="true" /> : <Copy size={14} className="text-[#8A94A6]" aria-hidden="true" />}
      <span className="sr-only">{copiado ? "Copiado" : "Copiar"}</span>
    </button>
  );
}

function Relacionados({ titulo, items, enlace }) {
  if (!items.length) return null;
  return (
    <section className="mt-16" aria-label={titulo}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-semibold text-[#0F1B33]">{titulo}</h2>
        {enlace && (
          <Link href={enlace.href} className={`inline-flex items-center gap-1 text-[15px] font-semibold text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}>
            {enlace.texto} <ChevronRight size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
      <ul className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-9">
        {items.map((r) => (
          <li key={r.slug}>
            <TileRepuesto r={r} catLabel={r.catLabel} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function FichaRepuesto({ p, servicio, mismoModelo, mismaCategoria }) {
  const [foto, setFoto] = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const url = `${SITE_URL}/repuesto/${p.slug}`;
  const fotos = p.imagenes.length ? p.imagenes : [null];
  const compat = [p.marca, p.modelos.join(", ")].filter(Boolean).join(" ");
  const total = p.precio ? p.precio * cantidad : null;
  const marcaSlug = p.marca ? slugify(p.marca) : null;

  const ficha = [
    ["Categoría", p.categoria.label],
    compat && ["Compatible con", compat],
    p.fabricante && ["Fabricante", p.fabricante],
    p.codigo && ["Código", <Copiable key="c" valor={p.codigo} />],
    p.referencia && ["Referencia", <Copiable key="r" valor={p.referencia} />],
  ].filter(Boolean);

  return (
    <>
      <Encabezado enInicio={false} />
      <main className="bg-white pb-24 lg:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
          <nav aria-label="Ruta" className="text-sm text-[#556070]">
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link href="/repuestos" className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                  Repuestos
                </Link>
              </li>
              <ChevronRight size={14} aria-hidden="true" />
              <li>
                <Link href={`/repuestos/${p.categoria.slug}`} className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                  {p.categoria.label}
                </Link>
              </li>
              {p.marca && (
                <>
                  <ChevronRight size={14} aria-hidden="true" />
                  <li>
                    <Link href={`/repuestos/${p.categoria.slug}/${marcaSlug}`} className={`hover:text-[#2F6BFF] rounded ${foco}`}>
                      {p.marca}
                    </Link>
                  </li>
                </>
              )}
            </ol>
          </nav>

          {/* ── Foto y compra ─────────────────────────────────────── */}
          <div className="mt-6 grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-8 lg:gap-14">
            <div>
              <ImagenRepuesto src={fotos[foto]} alt={p.nombre} categoria={p.categoria.label} grande prioridad className="aspect-square rounded-3xl" />
              {fotos.length > 1 && (
                <div className="mt-3 flex gap-2.5 overflow-x-auto" role="group" aria-label="Fotos del repuesto">
                  {fotos.map((f, i) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFoto(i)}
                      aria-pressed={foto === i}
                      aria-label={`Ver foto ${i + 1}`}
                      className={`w-20 shrink-0 rounded-xl ${foco} ${foto === i ? "ring-2 ring-[#2F6BFF]" : "opacity-75 hover:opacity-100"}`}
                    >
                      <ImagenRepuesto src={f} alt="" className="aspect-square rounded-xl" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:pt-4">
              <Link href={`/repuestos/${p.categoria.slug}`} className={`text-[15px] text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}>
                {p.categoria.label}
              </Link>
              <h1 className="mt-1.5 text-[28px] sm:text-[36px] leading-tight font-semibold tracking-tight text-[#0F1B33] text-balance">{p.nombre}</h1>
              {compat && (
                <p className="mt-2 text-[16px] text-[#3B475C]">
                  Para <strong className="font-semibold text-[#0F1B33]">{compat}</strong>
                  {p.fabricante ? ` · Marca ${p.fabricante}` : ""}
                </p>
              )}

              <div className="mt-7">
                <Precio precio={p.precio} precioAntes={p.precioAntes} descuento={p.descuento} grande />
                {p.precio && <p className="mt-2 text-sm text-[#556070]">Precio por unidad. El valor del envío te lo confirmamos por WhatsApp.</p>}
              </div>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                {p.precio && (
                  <div className="inline-flex items-center h-14 rounded-2xl bg-[#F2F6FD] self-start" role="group" aria-label="Cantidad">
                    <button
                      type="button"
                      onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                      disabled={cantidad <= 1}
                      className={`w-12 h-14 grid place-items-center text-[#0F1B33] disabled:text-[#B4BFD3] rounded-l-2xl ${foco}`}
                    >
                      <Minus size={18} aria-hidden="true" />
                      <span className="sr-only">Quitar uno</span>
                    </button>
                    <span className="w-8 text-center text-lg font-semibold tabular-nums" aria-live="polite">
                      {cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCantidad((c) => Math.min(20, c + 1))}
                      className={`w-12 h-14 grid place-items-center text-[#0F1B33] rounded-r-2xl ${foco}`}
                    >
                      <Plus size={18} aria-hidden="true" />
                      <span className="sr-only">Agregar uno</span>
                    </button>
                  </div>
                )}
                <a
                  href={enlaceWhatsappRepuesto(p, { cantidad, url })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 h-14 px-6 rounded-2xl bg-[#2F6BFF] text-white text-[17px] font-semibold inline-flex items-center justify-center gap-2.5 hover:bg-[#1F56D6] ${foco}`}
                >
                  <MessageCircle size={20} aria-hidden="true" />
                  {p.precio ? `Comprar por WhatsApp · ${pesos(total)}` : "Consultar precio por WhatsApp"}
                </a>
              </div>
              <a
                href={enlaceWhatsappRepuesto(p, { tipo: "compatibilidad", url })}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-3 inline-flex items-center gap-2 text-[15px] font-medium text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}
              >
                <HelpCircle size={18} aria-hidden="true" /> ¿No sabes si le sirve a tu carro? Pregúntanos
              </a>

              <div className="mt-8 pt-7 border-t border-[#EEF2F8]">
                <Condiciones columnas />
              </div>
            </div>
          </div>

          {/* ── Ficha y detalle ───────────────────────────────────── */}
          <div className="mt-16 grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-12 lg:gap-14">
            <section aria-labelledby="t-ficha">
              <h2 id="t-ficha" className="text-xl sm:text-2xl font-semibold text-[#0F1B33]">
                Ficha técnica
              </h2>
              <dl className="mt-4">
                {ficha.map(([k, v]) => (
                  <div key={k} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6 py-3.5 border-b border-[#EEF2F8] last:border-0">
                    <dt className="sm:w-40 shrink-0 text-[14px] text-[#556070]">{k}</dt>
                    <dd className="text-[15px] text-[#0F1B33]">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 rounded-2xl bg-[#F5F8FF] p-5">
                <h3 className="font-semibold text-[#0F1B33]">Antes de comprar</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#3B475C]">
                  Compara la referencia {p.referencia ? <strong className="font-semibold">{p.referencia}</strong> : ""} con la de la pieza que vas a cambiar. Si tu carro tiene
                  otra versión de motor o de año, escríbenos y te confirmamos antes de enviarlo.
                </p>
              </div>
            </section>

            <div className="space-y-12">
              {servicio && (
                <section aria-labelledby="t-instalar">
                  <h2 id="t-instalar" className="text-xl sm:text-2xl font-semibold text-[#0F1B33]">
                    ¿Quién lo instala?
                  </h2>
                  <p className="mt-2 text-[15px] text-[#556070]">Talleres en Bogotá que hacen este trabajo, con horario y WhatsApp.</p>
                  <Link href={urlServicio(servicio.slug)} className={`group mt-4 flex items-center gap-4 rounded-2xl bg-[#F5F8FF] p-4 hover:bg-[#EEF4FF] ${foco}`}>
                    <img src={servicio.icono} alt="" width="48" height="48" className="w-12 h-12 rounded-xl bg-white object-contain p-1.5" />
                    <span className="flex-1">
                      <span className="block font-semibold text-[#0F1B33] group-hover:text-[#1F56D6]">Talleres de {servicio.label.toLowerCase()}</span>
                      <span className="block text-sm text-[#556070]">Compara y escríbeles sin costo</span>
                    </span>
                    <ChevronRight size={20} className="text-[#2F6BFF]" aria-hidden="true" />
                  </Link>
                </section>
              )}

              <section aria-labelledby="t-preguntas">
                <h2 id="t-preguntas" className="text-xl sm:text-2xl font-semibold text-[#0F1B33]">
                  Preguntas frecuentes
                </h2>
                <div className="mt-2 divide-y divide-[#E4EAF4]">
                  {PREGUNTAS_REPUESTOS.map((f) => (
                    <details key={f.p} className="group">
                      <summary
                        className={`flex items-center justify-between gap-4 py-4 cursor-pointer list-none text-[16px] font-medium text-[#0F1B33] rounded ${foco} [&::-webkit-details-marker]:hidden`}
                      >
                        {f.p}
                        <Plus size={18} className="shrink-0 text-[#2F6BFF] transition-transform group-open:rotate-45" aria-hidden="true" />
                      </summary>
                      <p className="pb-4 -mt-1 text-[15px] leading-relaxed text-[#3B475C]">{f.r}</p>
                    </details>
                  ))}
                </div>
              </section>
            </div>
          </div>

          <Relacionados
            titulo={mismoModelo.modelo ? `Más repuestos para ${mismoModelo.modelo}` : "Más repuestos"}
            items={mismoModelo.items}
          />
          <div className="pb-16">
            <Relacionados
              titulo={`Más ${p.categoria.label.toLowerCase()}`}
              items={mismaCategoria}
              enlace={{ href: `/repuestos/${p.categoria.slug}`, texto: "Ver todos" }}
            />
          </div>
        </div>

        {/* Compra siempre a mano en el celular */}
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur border-t border-[#E4EAF4] px-4 py-3 flex items-center gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#556070] truncate">{p.nombre}</p>
            <p className="font-semibold text-[#0F1B33] tabular-nums">{p.precio ? pesos(total) : "Consultar precio"}</p>
          </div>
          <a
            href={enlaceWhatsappRepuesto(p, { cantidad, url })}
            target="_blank"
            rel="noopener noreferrer"
            className={`ml-auto h-12 px-5 rounded-xl bg-[#2F6BFF] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#1F56D6] ${foco}`}
          >
            <MessageCircle size={18} aria-hidden="true" /> {p.precio ? "Comprar" : "Consultar"}
          </a>
        </div>
      </main>
    </>
  );
}
