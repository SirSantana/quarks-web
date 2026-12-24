// Página donde la persona ve lo que le respondieron los talleres a su solicitud de cotización.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Check, Star, MapPin, RefreshCw, Clock } from "lucide-react";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { nombreLocalidad } from "@/src/Components/HomeV2/utilsTaller";
import { haceCuanto } from "@/src/Components/PerfilTaller/perfilExtras";
import { disponibilidadLabel, resumenRespuesta, carroDe, whatsappTaller } from "./respuestas";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const tituloBloque = "text-[19px] sm:text-[22px] leading-snug font-medium tracking-[-0.018em] text-[#0F1B33]";

function WhatsappIcono({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" />
    </svg>
  );
}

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

export default function MisCotizaciones({ datos }) {
  const router = useRouter();
  const { solicitud: s, talleres } = datos;
  const [ahora, setAhora] = useState(null);
  const [actualizando, setActualizando] = useState(false);
  useEffect(() => setAhora(Date.now()), [datos]);

  const carro = carroDe(s);
  const trabajo = s.trabajos?.length ? s.trabajos.join(", ") : s.servicio;
  const respondieron = talleres.filter((t) => t.respuesta);
  // Primero los que respondieron (los de precio, del más barato al más caro), luego los que faltan
  const ordenados = [...talleres].sort((a, b) => {
    if (!!a.respuesta !== !!b.respuesta) return a.respuesta ? -1 : 1;
    const va = a.respuesta?.tipo === "precio" ? a.respuesta.precioDesde : Infinity;
    const vb = b.respuesta?.tipo === "precio" ? b.respuesta.precioDesde : Infinity;
    return va - vb;
  });

  const actualizar = async () => {
    setActualizando(true);
    await router.replace(router.asPath, undefined, { scroll: false });
    setActualizando(false);
  };

  const mensajeAgendar = (t) =>
    t.respuesta
      ? `Hola, ${t.nombre}. Vi tu respuesta en Quarks (${resumenRespuesta(t.respuesta).toLowerCase()}) para ${trabajo.toLowerCase()}${carro ? ` de mi ${carro}` : ""}. ¿Cuándo me puedes atender?`
      : `Hola, ${t.nombre}. Te pedí precio por Quarks para ${trabajo.toLowerCase()}${carro ? ` de mi ${carro}` : ""}. ¿Me puedes dar un valor aproximado?`;

  return (
    <div className="bg-white text-[#0F1B33] min-h-screen">
      <Encabezado enInicio={false} />

      <header className="bg-[#F5F8FF]">
        <div className="max-w-[820px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <p className="text-[14px] text-[#556070]">
            Tu solicitud{ahora && s.fecha ? `, ${haceCuanto(s.fecha, ahora)}` : ""}
          </p>
          <h1 className="mt-2 text-[28px] sm:text-[38px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance">
            {s.servicio}
            {carro ? ` para tu ${carro}` : ""}
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-[#556070]">
            {[trabajo !== s.servicio && trabajo, s.localidad && nombreLocalidad(s.localidad)].filter(Boolean).join(", ")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <p className="text-[15px] font-medium text-[#0F1B33]">
              {respondieron.length} de {talleres.length} {talleres.length === 1 ? "taller respondió" : "talleres respondieron"}
            </p>
            <button
              type="button"
              onClick={actualizar}
              disabled={actualizando}
              className={`inline-flex items-center gap-1.5 text-[15px] font-medium text-[#2F6BFF] hover:underline underline-offset-4 disabled:opacity-60 ${foco}`}
            >
              <RefreshCw size={15} className={actualizando ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden="true" />
              {actualizando ? "Buscando respuestas…" : "Ver si hay respuestas nuevas"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[820px] mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
        <ul>
          {ordenados.map((t) => {
            const r = t.respuesta;
            const wa = whatsappTaller(t, mensajeAgendar(t));
            return (
              <li key={t.id} className="py-7 border-b border-[#E8EDF5] first:border-t">
                <div className="flex items-start gap-4">
                  <FotoTaller src={t.fotoperfil} className="w-14 h-14 sm:w-16 sm:h-16 rounded-[14px] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Link href={`/${t.userName}`} className="font-medium text-[16px] sm:text-[17px] text-[#0F1B33] hover:text-[#2F6BFF]">
                      {t.nombre}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3.5 gap-y-0.5 text-[13.5px] text-[#556070]">
                      {t.localidad && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} aria-hidden="true" /> {nombreLocalidad(t.localidad)}
                        </span>
                      )}
                      {t.promediocalificacionesmaps ? (
                        <span className="inline-flex items-center gap-1">
                          <Star size={13} className="fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
                          {Number(t.promediocalificacionesmaps).toFixed(1).replace(".", ",")} en Google
                        </span>
                      ) : null}
                    </p>

                    {r ? (
                      <div className="mt-4">
                        <p className="text-[24px] sm:text-[28px] leading-tight font-medium tracking-[-0.02em] text-[#0F1B33]">{resumenRespuesta(r)}</p>
                        <p className="mt-1 text-[14px] text-[#556070]">
                          {r.tipo === "precio" ? "Precio aproximado. El valor final lo confirma al ver el carro." : "Quiere revisar el carro antes de darte un precio."}
                        </p>
                        <ul className="mt-3 grid gap-1.5 text-[15px] leading-relaxed text-[#3B475C]">
                          {r.disponibilidad && (
                            <li className="flex items-center gap-2">
                              <Clock size={15} className="text-[#556070] shrink-0" aria-hidden="true" /> Te puede recibir: {disponibilidadLabel(r.disponibilidad).toLowerCase()}
                            </li>
                          )}
                          {r.incluye && <li>Incluye: {r.incluye}</li>}
                          {r.nota && <li className="text-[#556070]">&ldquo;{r.nota}&rdquo;</li>}
                        </ul>
                        {ahora && r.fecha && <p className="mt-2 text-[13px] text-[#556070]">Respondió {haceCuanto(r.fecha, ahora)}</p>}
                      </div>
                    ) : (
                      <p className="mt-3 text-[15px] leading-relaxed text-[#556070]">Todavía no responde aquí. Puede que te haya escrito directamente por WhatsApp.</p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2.5">
                      {wa && (
                        <a
                          href={wa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`h-11 px-4 rounded-[12px] text-[14.5px] font-medium inline-flex items-center gap-2 ${foco} ${
                            r ? "bg-[#2F6BFF] text-white hover:bg-[#1F56D6]" : "bg-white border border-[#D5DEEE] text-[#0F1B33] hover:border-[#C5CFDF]"
                          }`}
                        >
                          <WhatsappIcono /> {r ? "Escribir para agendar" : "Escribirle por WhatsApp"}
                        </a>
                      )}
                      <Link
                        href={`/${t.userName}`}
                        className={`h-11 px-4 rounded-[12px] border border-[#D5DEEE] text-[14.5px] font-medium inline-flex items-center hover:border-[#C5CFDF] ${foco}`}
                      >
                        Ver perfil
                      </Link>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="mt-14" aria-labelledby="t-comparar">
          <h2 id="t-comparar" className={tituloBloque}>Antes de elegir</h2>
          <ul className="mt-5 grid gap-4 text-[16px] leading-relaxed text-[#3B475C]">
            {[
              "Los precios son aproximados: pide que te confirmen el valor final antes de empezar el trabajo.",
              "Pregunta si el repuesto es original, homologado o genérico, y cuánta garantía dan.",
              "Si uno pide revisar el carro primero, pregunta si ese valor se descuenta del arreglo.",
            ].map((c) => (
              <li key={c} className="flex gap-3">
                <Check size={18} className="mt-1 text-[#2F6BFF] shrink-0" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-14 pt-8 border-t border-[#E8EDF5] text-[14px] leading-relaxed text-[#556070]">
          Guarda este enlace para volver a ver las respuestas. Cualquiera que lo tenga puede verlas, así que no lo compartas.
        </p>
      </main>
    </div>
  );
}
