// Encabezado compartido por el home y los perfiles de talleres
import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const NAV = [
  { href: "#talleres", label: "Talleres" },
  { href: "/diagnostico", label: "Diagnóstico" },
  { href: "#servicios", label: "Servicios" },
  { href: "#herramientas", label: "Herramientas" },
  { href: "#guias", label: "Guías" },
  { href: "#preguntas", label: "Preguntas" },
];

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]";

export default function Encabezado({ enInicio = true }) {
  const [menu, setMenu] = useState(false);
  // Fuera del home, los enlaces del menú llevan a las secciones del home
  const enlaces = NAV.map((n) => ({ ...n, href: enInicio || !n.href.startsWith("#") ? n.href : `/${n.href}` }));
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-[#E4EAF4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <Link href="/" className={`inline-flex items-center gap-2 text-[#0F1B33] font-semibold text-lg rounded-lg ${foco}`}>
          <img src="/logo-quarks.svg" alt="" width="34" height="28" />
          Quarks
        </Link>
        <nav aria-label="Principal" className="hidden md:flex items-center gap-1">
          {enlaces.map((n) => (
            <a key={n.href} href={n.href} className={`px-3 py-2 rounded-lg text-sm font-medium text-[#3B475C] hover:text-[#2F6BFF] hover:bg-[#F5F8FF] ${foco}`}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/registro"
            className={`hidden sm:inline-flex h-10 px-4 items-center rounded-xl bg-[#2F6BFF] text-white text-sm font-semibold hover:bg-[#1F56D6] ${foco}`}
          >
            Registra tu taller
          </Link>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-expanded={menu}
            aria-controls="menu-movil"
            className={`md:hidden w-10 h-10 rounded-xl grid place-items-center text-[#0F1B33] hover:bg-[#F5F8FF] ${foco}`}
          >
            {menu ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            <span className="sr-only">{menu ? "Cerrar menú" : "Abrir menú"}</span>
          </button>
        </div>
      </div>
      {menu && (
        <nav id="menu-movil" aria-label="Principal" className="md:hidden border-t border-[#E4EAF4] bg-white px-4 py-3">
          {enlaces.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setMenu(false)} className="block px-2 py-3 text-base font-medium text-[#0F1B33] border-b border-[#F1F5FC] last:border-0">
              {n.label}
            </a>
          ))}
          <Link href="/registro" className="mt-3 flex h-12 items-center justify-center rounded-xl bg-[#2F6BFF] text-white font-semibold">
            Registra tu taller
          </Link>
        </nav>
      )}
    </header>
  );
}

