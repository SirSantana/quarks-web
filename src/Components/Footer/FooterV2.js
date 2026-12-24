// Footer del sitio (azul y blanco, mismo estilo del home).
// Se usa en todas las páginas: Layout.js, home, perfiles y páginas de servicio.
import Link from "next/link";
import { SERVICIOS_PAGINA, urlServicio } from "@/src/Components/Servicios/serviciosData";

const SERVICIOS_FOOTER = ["taller-mecanico", "cambio-de-aceite", "frenos", "suspension", "motor", "clutch", "alineacion-y-balanceo", "latoneria-y-pintura", "electricos", "cda"];

const COLUMNAS = [
  {
    titulo: "Herramientas",
    enlaces: [
      { href: "/pico-y-placa-hoy", label: "Pico y placa hoy" },
      { href: "/obd2", label: "Códigos OBD2" },
      { href: "/diagnosticos", label: "Diagnósticos" },
      { href: "/repuestos", label: "Repuestos" },
      { href: "/gasolineras", label: "Precio de la gasolina" },
      { href: "/calculadora-de-combustible", label: "Calculadora de combustible" },
      { href: "/calculadora-de-cilindraje-de-un-vehiculo", label: "Calculadora de cilindraje" },
    ],
  },
  {
    titulo: "Aprende",
    enlaces: [
      { href: "/articulos", label: "Artículos" },
      { href: "/blog", label: "Guías para tu carro" },
      { href: "/glosario-terminos", label: "Glosario de autopartes" },
      { href: "/articulos/turbocargador", label: "Turbo interactivo" },
      { href: "/posts", label: "Historias de carros" },
    ],
  },
  {
    titulo: "Quarks",
    enlaces: [
      { href: "/quienessomos", label: "Quiénes somos" },
      { href: "/registro", label: "Registra tu taller" },
      { href: "/terms-of-service", label: "Términos del servicio" },
      { href: "/privacy-policy", label: "Política de privacidad" },
    ],
  },
];

const EN_INGLES = [
  { href: "/glossary-terms", label: "Glossary terms" },
  { href: "/obd2/en", label: "OBD2 codes" },
  { href: "/engine-displacement-calculator", label: "Engine displacement calculator" },
  { href: "/vehicles/en", label: "Vehicles" },
  { href: "/posts#english", label: "Car stories" },
];

const enlace =
  "text-[15px] text-white/90 hover:text-white hover:underline underline-offset-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function Columna({ titulo, children }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-white">{titulo}</h2>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

export default function FooterV2() {
  const servicios = SERVICIOS_FOOTER.map((slug) => SERVICIOS_PAGINA.find((s) => s.slug === slug)).filter(Boolean);

  return (
    <footer className="relative overflow-hidden bg-[#1F56D6] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full bg-white/[0.06]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/3 w-[360px] h-[360px] rounded-full bg-white/[0.04]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 sm:pt-16 pb-8">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2.8fr] lg:gap-16">
          {/* Marca */}
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-xl font-semibold rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <img src="/logo-quarks.svg" alt="" width="40" height="33" className="brightness-0 invert" />
              Quarks
            </Link>
            <p className="mt-4 text-white/90 leading-relaxed">
              Encuentra talleres mecánicos en Bogotá, compara horarios, servicios y opiniones, y escríbeles por WhatsApp sin costo.
            </p>
            <Link
              href="/registro"
              className="mt-6 inline-flex h-11 px-5 items-center rounded-xl bg-white text-[#1F56D6] text-sm font-semibold hover:bg-[#EEF4FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              ¿Tienes un taller? Regístralo
            </Link>
          </div>

          {/* Enlaces */}
          <nav aria-label="Pie de página" className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
            <Columna titulo="Talleres en Bogotá">
              {servicios.map((s) => (
                <li key={s.slug}>
                  <Link href={urlServicio(s.slug)} className={enlace}>
                    {s.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/#servicios" className={`${enlace} font-semibold`}>
                  Ver todos los servicios
                </Link>
              </li>
            </Columna>
            {COLUMNAS.map((c) => (
              <Columna key={c.titulo} titulo={c.titulo}>
                {c.enlaces.map((e) => (
                  <li key={e.href}>
                    <Link href={e.href} className={enlace}>
                      {e.label}
                    </Link>
                  </li>
                ))}
              </Columna>
            ))}
          </nav>
        </div>

        {/* Pie */}
        <div className="mt-14 pt-6 border-t border-white/20 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-sm">
          <p className="text-white/90">
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> Quarks. Hecho en Bogotá, Colombia.
          </p>
          <div lang="en" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-white/90">In English:</span>
            {EN_INGLES.map((e) => (
              <Link key={e.href} href={e.href} className="text-white/90 hover:text-white hover:underline underline-offset-4">
                {e.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
