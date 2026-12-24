// Página donde el taller responde una solicitud de cotización desde el enlace que le llegó por WhatsApp.
// En Colombia casi ningún taller da un precio cerrado sin ver el carro, así que hay dos formas de responder:
// un precio aproximado (rango) o lo que cuesta revisar el carro.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client";
import { Check, Search, Tag, PenLine } from "lucide-react";
import { RESPONDER_COTIZACION } from "@/graphql/mutations";
import Encabezado from "@/src/Components/HomeV2/Encabezado";
import { nombreLocalidad } from "@/src/Components/HomeV2/utilsTaller";
import { haceCuanto } from "@/src/Components/PerfilTaller/perfilExtras";
import { DISPONIBILIDAD, disponibilidadLabel, leerPesos, formatearPesosEscritos, resumenRespuesta, carroDe, urgenciaDe } from "./respuestas";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const campo = "w-full h-12 px-4 rounded-xl border border-[#DCE3EF] bg-white text-[16px] text-[#0F1B33] placeholder:text-[#9AA6B8] focus:outline-none focus:border-[#407BFF] focus:ring-4 focus:ring-[#407BFF]/15";
const etiqueta = "block text-[14px] font-medium text-[#0F1B33] mb-2";
const tituloBloque = "block text-[19px] sm:text-[22px] leading-snug font-medium tracking-[-0.018em] text-[#0F1B33]";
const ayuda = "mt-2 text-[15px] leading-relaxed text-[#556070]";
const elegible = (activo) => (activo ? "border-[#2F6BFF] ring-1 ring-[#2F6BFF] bg-white" : "border-[#E4EAF4] bg-white hover:border-[#C5CFDF]");

function CampoPesos({ id, value, onChange, placeholder, describedBy }) {
  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[16px] text-[#556070] pointer-events-none" aria-hidden="true">$</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(formatearPesosEscritos(e.target.value))}
        placeholder={placeholder}
        aria-describedby={describedBy}
        className={`${campo} pl-8 tabular-nums`}
      />
    </div>
  );
}

const desdeRespuesta = (r) => ({
  tipo: r?.tipo || "",
  desde: r?.precioDesde ? formatearPesosEscritos(String(r.precioDesde)) : "",
  hasta: r?.precioHasta ? formatearPesosEscritos(String(r.precioHasta)) : "",
  incluye: r?.incluye || "",
  revision: r?.valorRevision ? formatearPesosEscritos(String(r.valorRevision)) : "",
  revisionGratis: r?.tipo === "revision" && !r?.valorRevision,
  disponibilidad: r?.disponibilidad || "",
  nota: r?.nota || "",
});

export default function ResponderCotizacion({ token, datos }) {
  const { solicitud: s, taller, numTalleres } = datos;
  const [respuesta, setRespuesta] = useState(taller.respuesta || null);
  const [editando, setEditando] = useState(!taller.respuesta);
  const [f, setF] = useState(() => desdeRespuesta(taller.respuesta));
  const [errores, setErrores] = useState({});
  const [errorEnvio, setErrorEnvio] = useState("");
  const [ahora, setAhora] = useState(null);
  const [responder, { loading }] = useMutation(RESPONDER_COTIZACION);

  useEffect(() => setAhora(Date.now()), []);
  const cambiar = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrores((p) => ({ ...p, [k]: null }));
  };

  const cliente = s.nombre || "Un conductor";
  const carro = carroDe(s);
  const otros = Math.max(0, (numTalleres || 1) - 1);

  function validar() {
    const e = {};
    if (!f.tipo) e.tipo = "Elige cómo quieres responder.";
    if (f.tipo === "precio") {
      const d = leerPesos(f.desde);
      const h = leerPesos(f.hasta);
      if (!d) e.desde = "Escribe al menos el precio desde.";
      else if (h !== null && h < d) e.hasta = "El precio hasta debe ser mayor o igual al precio desde.";
    }
    if (f.tipo === "revision" && !f.revisionGratis && !leerPesos(f.revision)) e.revision = "Escribe cuánto cuesta la revisión o marca que es gratis.";
    setErrores(e);
    const primero = Object.keys(e)[0];
    if (primero) requestAnimationFrame(() => document.getElementById(`campo-${primero}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    return !primero;
  }

  async function enviar(ev) {
    ev.preventDefault();
    setErrorEnvio("");
    if (!validar()) return;
    const input =
      f.tipo === "precio"
        ? { tipo: "precio", precioDesde: leerPesos(f.desde), precioHasta: leerPesos(f.hasta), incluye: f.incluye.trim(), disponibilidad: f.disponibilidad, nota: f.nota.trim() }
        : { tipo: "revision", valorRevision: f.revisionGratis ? 0 : leerPesos(f.revision), disponibilidad: f.disponibilidad, nota: f.nota.trim() };
    try {
      const { data } = await responder({ variables: { token, input } });
      setRespuesta(data.responderCotizacion);
      setEditando(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const mensaje = error?.graphQLErrors?.[0]?.message;
      setErrorEnvio(mensaje || "No pudimos guardar tu respuesta. Revisa tu conexión y vuelve a intentarlo.");
    }
  }

  const detalles = [
    { label: "Trabajo", valor: s.trabajos?.length ? s.trabajos.join(", ") : s.servicio },
    { label: "Carro", valor: [carro, s.kilometraje && `${s.kilometraje} km`].filter(Boolean).join(", ") },
    { label: "Lo que cuenta", valor: s.detalle },
    { label: "Zona", valor: s.localidad ? nombreLocalidad(s.localidad) : "" },
    { label: "Para cuándo", valor: urgenciaDe(s) },
  ].filter((d) => d.valor);

  return (
    <div className="bg-white text-[#0F1B33] min-h-screen">
      <Encabezado enInicio={false} />

      <header className="bg-[#F5F8FF]">
        <div className="max-w-[760px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <p className="text-[14px] text-[#556070]">
            Solicitud para {taller.nombre}
            {ahora && s.fecha ? `, ${haceCuanto(s.fecha, ahora)}` : ""}
          </p>
          <h1 className="mt-2 text-[28px] sm:text-[38px] leading-[1.12] font-semibold tracking-[-0.03em] text-balance">
            {cliente} necesita {s.servicio.toLowerCase()}
            {carro ? ` para su ${carro}` : ""}
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-[#556070] max-w-[600px]">
            {otros > 0 ? `También le pidió precio a ${otros} ${otros === 1 ? "taller" : "talleres"} más. ` : ""}
            Respóndele con un precio aproximado o con lo que cuesta revisar el carro. No te compromete a nada.
          </p>
        </div>
      </header>

      <main className="max-w-[760px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-20">
        {/* Lo que pidió */}
        <section aria-labelledby="t-pedido">
          <h2 id="t-pedido" className={tituloBloque}>Lo que necesita</h2>
          <dl className="mt-5">
            {detalles.map((d) => (
              <div key={d.label} className="py-3.5 border-t border-[#F0F3F9] first:border-t-0 first:pt-0 sm:grid sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6">
                <dt className="text-[14px] text-[#556070]">{d.label}</dt>
                <dd className="mt-0.5 sm:mt-0 text-[16px] leading-relaxed text-[#0F1B33] whitespace-pre-line">{d.valor}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Respuesta enviada */}
        {respuesta && !editando && (
          <section className="mt-14 rounded-[20px] bg-[#F5F8FF] px-5 py-6 sm:px-8 sm:py-7" aria-live="polite">
            <p className="flex items-center gap-2.5 text-[15px] font-medium text-[#12805C]">
              <span className="w-6 h-6 rounded-full bg-[#DDF3E8] grid place-items-center" aria-hidden="true">
                <Check size={14} strokeWidth={3} />
              </span>
              {cliente === "Un conductor" ? "El conductor" : cliente} ya puede ver tu respuesta
            </p>
            <p className="mt-4 text-[26px] sm:text-[30px] leading-tight font-medium tracking-[-0.02em] text-[#0F1B33]">{resumenRespuesta(respuesta)}</p>
            <ul className="mt-3 grid gap-1.5 text-[15px] text-[#3B475C]">
              {respuesta.disponibilidad && <li>Lo puedes recibir: {disponibilidadLabel(respuesta.disponibilidad).toLowerCase()}</li>}
              {respuesta.incluye && <li>Incluye: {respuesta.incluye}</li>}
              {respuesta.nota && <li>{respuesta.nota}</li>}
            </ul>
            <button
              type="button"
              onClick={() => {
                setF(desdeRespuesta(respuesta));
                setEditando(true);
              }}
              className={`mt-6 h-11 px-5 rounded-[12px] bg-white border border-[#D5DEEE] text-[14.5px] font-medium inline-flex items-center gap-2 hover:border-[#C5CFDF] ${foco}`}
            >
              <PenLine size={16} aria-hidden="true" /> Cambiar mi respuesta
            </button>
            <p className="mt-6 pt-5 border-t border-[#E4EAF4] text-[14.5px] leading-relaxed text-[#556070]">
              Si le interesa, te escribirá por WhatsApp para agendar. Tu respuesta aparece junto a la de los otros talleres que eligió.
            </p>
          </section>
        )}

        {/* Formulario */}
        {editando && (
          <form onSubmit={enviar} noValidate className="mt-14">
            <fieldset id="campo-tipo">
              <legend className={tituloBloque}>¿Cómo quieres responder?</legend>
              <div className="mt-6 grid sm:grid-cols-2 gap-3">
                {[
                  { id: "precio", titulo: "Doy un precio aproximado", texto: "Un rango desde y hasta. El valor final lo confirmas al ver el carro.", Icono: Tag },
                  { id: "revision", titulo: "Necesito revisar el carro", texto: "Dile cuánto cuesta la revisión o si es gratis.", Icono: Search },
                ].map(({ id, titulo, texto, Icono }) => {
                  const activo = f.tipo === id;
                  return (
                    <label
                      key={id}
                      className={`relative p-4 sm:p-5 rounded-2xl border cursor-pointer transition-colors motion-reduce:transition-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#2F6BFF] ${elegible(activo)}`}
                    >
                      <input type="radio" name="tipo" value={id} checked={activo} onChange={() => cambiar("tipo", id)} className="sr-only" />
                      <Icono size={22} className={activo ? "text-[#2F6BFF]" : "text-[#556070]"} aria-hidden="true" />
                      <span className="mt-3 block text-[16px] font-medium text-[#0F1B33]">{titulo}</span>
                      <span className="mt-1 block text-[14px] leading-relaxed text-[#556070]">{texto}</span>
                      {activo && (
                        <span className="absolute top-4 right-4 w-5 h-5 rounded-full bg-[#2F6BFF] text-white grid place-items-center" aria-hidden="true">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              {errores.tipo && <p role="alert" className="mt-2 text-[14px] text-[#B42318]">{errores.tipo}</p>}
            </fieldset>

            {f.tipo === "precio" && (
              <div className="mt-10">
                <div className="grid grid-cols-2 gap-4">
                  <div id="campo-desde" className="min-w-0">
                    <label htmlFor="desde" className={etiqueta}>Desde</label>
                    <CampoPesos id="desde" value={f.desde} onChange={(v) => cambiar("desde", v)} placeholder="150.000" />
                    {errores.desde && <p role="alert" className="mt-2 text-[14px] text-[#B42318]">{errores.desde}</p>}
                  </div>
                  <div id="campo-hasta" className="min-w-0">
                    <label htmlFor="hasta" className={etiqueta}>
                      Hasta <span className="font-normal text-[#556070]">(opcional)</span>
                    </label>
                    <CampoPesos id="hasta" value={f.hasta} onChange={(v) => cambiar("hasta", v)} placeholder="250.000" />
                    {errores.hasta && <p role="alert" className="mt-2 text-[14px] text-[#B42318]">{errores.hasta}</p>}
                  </div>
                </div>
                <div className="mt-6">
                  <label htmlFor="incluye" className={etiqueta}>
                    ¿Qué incluye? <span className="font-normal text-[#556070]">(opcional)</span>
                  </label>
                  <textarea
                    id="incluye"
                    rows={3}
                    maxLength={600}
                    value={f.incluye}
                    onChange={(e) => cambiar("incluye", e.target.value)}
                    placeholder="Ej.: pastillas de marca reconocida y mano de obra. Garantía de 3 meses."
                    className={`${campo} h-auto py-3 leading-relaxed resize-y`}
                  />
                </div>
              </div>
            )}

            {f.tipo === "revision" && (
              <div className="mt-10" id="campo-revision">
                <label htmlFor="revision" className={etiqueta}>¿Cuánto cuesta la revisión?</label>
                <div className="max-w-[320px]">
                  {!f.revisionGratis && <CampoPesos id="revision" value={f.revision} onChange={(v) => cambiar("revision", v)} placeholder="50.000" />}
                </div>
                <label className={`${f.revisionGratis ? "" : "mt-4"} flex items-center gap-3 text-[15px] text-[#3B475C] cursor-pointer`}>
                  <input
                    type="checkbox"
                    checked={f.revisionGratis}
                    onChange={(e) => {
                      cambiar("revisionGratis", e.target.checked);
                      setErrores((p) => ({ ...p, revision: null }));
                    }}
                    className="accent-[#2F6BFF] w-5 h-5 shrink-0"
                  />
                  La revisión es gratis
                </label>
                {errores.revision && <p role="alert" className="mt-2 text-[14px] text-[#B42318]">{errores.revision}</p>}
              </div>
            )}

            {f.tipo && (
              <>
                <fieldset className="mt-12">
                  <legend className={tituloBloque}>¿Cuándo lo puedes recibir?</legend>
                  <p className={ayuda}>Opcional, pero ayuda a que te elija.</p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    {DISPONIBILIDAD.map((d) => {
                      const activo = f.disponibilidad === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          aria-pressed={activo}
                          onClick={() => cambiar("disponibilidad", activo ? "" : d.id)}
                          className={`h-10 px-4 rounded-full border text-[14px] inline-flex items-center gap-1.5 transition-colors motion-reduce:transition-none ${foco} ${
                            activo ? "border-[#2F6BFF] bg-[#2F6BFF] text-white font-medium" : "border-[#DCE3EF] bg-white text-[#3B475C] hover:border-[#C5CFDF] hover:text-[#0F1B33]"
                          }`}
                        >
                          {activo && <Check size={14} aria-hidden="true" />}
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="mt-10">
                  <label htmlFor="nota" className={etiqueta}>
                    ¿Algo más que quieras decirle? <span className="font-normal text-[#556070]">(opcional)</span>
                  </label>
                  <textarea
                    id="nota"
                    rows={3}
                    maxLength={600}
                    value={f.nota}
                    onChange={(e) => cambiar("nota", e.target.value)}
                    placeholder="Ej.: por el ruido que describe, puede ser solo cambio de pastillas, pero toca ver los discos."
                    className={`${campo} h-auto py-3 leading-relaxed resize-y`}
                  />
                </div>
              </>
            )}

            {errorEnvio && (
              <p role="alert" className="mt-8 text-[15px] text-[#B42318]">
                {errorEnvio}
              </p>
            )}

            <div className="mt-12 pt-8 border-t border-[#F0F3F9] flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className={`h-12 px-7 rounded-[14px] bg-[#2F6BFF] text-white text-[15px] font-medium hover:bg-[#1F56D6] disabled:opacity-60 disabled:cursor-wait shadow-[0_6px_18px_-8px_rgba(47,107,255,0.6)] ${foco}`}
              >
                {loading ? "Enviando…" : respuesta ? "Guardar cambios" : "Enviar respuesta"}
              </button>
              {respuesta && (
                <button
                  type="button"
                  onClick={() => setEditando(false)}
                  className={`h-12 px-5 rounded-[14px] border border-[#D5DEEE] text-[15px] font-medium hover:border-[#C5CFDF] ${foco}`}
                >
                  Cancelar
                </button>
              )}
            </div>
            <p className="mt-4 text-[13.5px] leading-relaxed text-[#556070]">
              Tu respuesta solo la ve {cliente === "Un conductor" ? "el conductor" : cliente}. Puedes cambiarla después desde este mismo enlace.
            </p>
          </form>
        )}

        <p className="mt-16 pt-8 border-t border-[#E8EDF5] text-[15px] text-[#556070]">
          ¿Quieres recibir más solicitudes como esta?{" "}
          <Link href="/login" className={`font-medium text-[#2F6BFF] hover:underline underline-offset-4 ${foco}`}>
            Administra el perfil de {taller.nombre}
          </Link>
        </p>
      </main>
    </div>
  );
}
