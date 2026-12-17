// Formulario para describir la falla del carro. Crea el diagnóstico y lleva a su página.
import { useId, useState } from "react";
import { useRouter } from "next/router";
import { Loader2, Sparkles, ChevronDown } from "lucide-react";
import { EJEMPLOS, MARCAS } from "./diagnosticoData";

const MIN = 15;
const MAX = 400;
const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";
const campo =
  "w-full h-11 rounded-xl border border-[#DCE5F5] bg-white px-3 text-[15px] text-[#0F1B33] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#2F6BFF] focus:ring-4 focus:ring-[#2F6BFF]/15";

export default function FormularioDiagnostico({ compacto = false, ejemplos = true }) {
  const router = useRouter();
  const id = useId();
  const [problema, setProblema] = useState("");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [anio, setAnio] = useState("");
  const [verVehiculo, setVerVehiculo] = useState(!compacto);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const texto = problema.trim();
  const listo = texto.length >= MIN && !enviando;

  async function enviar(e) {
    e.preventDefault();
    if (texto.length < MIN) {
      setError(`Cuéntanos un poco más: escribe al menos ${MIN} caracteres.`);
      return;
    }
    setError("");
    setEnviando(true);
    const vehiculo = [marca !== "Otra" ? marca : "", modelo.trim(), anio].filter(Boolean).join(" ");
    try {
      const res = await fetch("/api/asistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: vehiculo ? `${texto} ${vehiculo}` : texto }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.slug) throw new Error(data.error || "No pudimos crear el diagnóstico. Intenta de nuevo.");
      router.push(`/diagnostico/${data.slug}`);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  const anioActual = new Date().getFullYear();

  return (
    <form onSubmit={enviar} noValidate className="bg-white rounded-2xl border border-[#E4EAF4] shadow-[0_12px_40px_-12px_rgba(15,27,51,0.18)] p-4 sm:p-5">
      <label htmlFor={`${id}-problema`} className="block text-sm font-semibold text-[#0F1B33]">
        Describe el problema
      </label>
      <p id={`${id}-ayuda`} className="mt-0.5 text-sm text-[#556070]">
        Qué notas, cuándo pasa y desde cuándo. Entre más detalle, mejor.
      </p>
      <div className="relative mt-3">
        <textarea
          id={`${id}-problema`}
          value={problema}
          onChange={(e) => setProblema(e.target.value.slice(0, MAX))}
          aria-describedby={`${id}-ayuda ${id}-contador`}
          aria-invalid={Boolean(error) || undefined}
          rows={compacto ? 3 : 4}
          placeholder="Ej: cuando freno suena un chillido en la llanta delantera, empezó hace una semana"
          className="w-full resize-none rounded-xl border border-[#DCE5F5] bg-[#F7FAFF] px-4 py-3 text-base leading-relaxed text-[#0F1B33] placeholder:text-[#8A94A6] focus:outline-none focus:bg-white focus:border-[#2F6BFF] focus:ring-4 focus:ring-[#2F6BFF]/15"
        />
        <span id={`${id}-contador`} className="absolute bottom-2.5 right-3 text-xs tabular-nums text-[#6B7588]" aria-live="polite">
          {problema.length}/{MAX}
        </span>
      </div>

      {ejemplos && !texto && (
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Ejemplos">
          {EJEMPLOS.map((ej) => (
            <button
              key={ej}
              type="button"
              onClick={() => setProblema(ej)}
              className={`px-3 py-1.5 rounded-full bg-[#EEF4FF] text-[13px] text-[#1F56D6] hover:bg-[#DCE8FF] ${foco}`}
            >
              {ej}
            </button>
          ))}
        </div>
      )}

      {compacto && !verVehiculo ? (
        <button
          type="button"
          onClick={() => setVerVehiculo(true)}
          className={`mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#2F6BFF] hover:text-[#1F56D6] rounded ${foco}`}
        >
          Agregar marca, modelo y año <ChevronDown size={16} aria-hidden="true" />
        </button>
      ) : (
        <fieldset className="mt-4">
          <legend className="text-sm font-semibold text-[#0F1B33]">
            Tu carro <span className="font-normal text-[#556070]">(opcional, mejora el resultado)</span>
          </legend>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-[1.2fr_1.4fr_0.9fr] gap-2">
            <select aria-label="Marca" value={marca} onChange={(e) => setMarca(e.target.value)} className={`${campo} col-span-2 sm:col-span-1`}>
              <option value="">Marca</option>
              {MARCAS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input aria-label="Modelo" value={modelo} onChange={(e) => setModelo(e.target.value.slice(0, 40))} placeholder="Modelo (ej. Spark)" className={campo} />
            <input
              aria-label="Año"
              value={anio}
              onChange={(e) => setAnio(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              placeholder="Año"
              className={campo}
              list={`${id}-anios`}
            />
            <datalist id={`${id}-anios`}>
              {Array.from({ length: 30 }, (_, i) => anioActual + 1 - i).map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </div>
        </fieldset>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-[#FFF1F1] border border-[#FFD6D6] px-3 py-2 text-sm text-[#B42318]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!listo}
        className={`mt-4 w-full h-12 rounded-xl inline-flex items-center justify-center gap-2 text-base font-semibold transition-colors ${foco} ${
          listo ? "bg-[#2F6BFF] text-white hover:bg-[#1F56D6]" : "bg-[#EEF2F8] text-[#8A94A6] cursor-not-allowed"
        }`}
      >
        {enviando ? (
          <>
            <Loader2 size={20} className="animate-spin" aria-hidden="true" /> Creando diagnóstico…
          </>
        ) : (
          <>
            <Sparkles size={18} aria-hidden="true" /> Analizar problema
          </>
        )}
      </button>
      <p className="mt-2.5 text-center text-xs text-[#6B7588]">Gratis y sin registro. El resultado queda publicado sin tus datos personales.</p>
    </form>
  );
}
