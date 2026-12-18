import FooterV2 from "@/src/Components/Footer/FooterV2";
import CatalogoRepuestos from "@/src/Components/Repuestos/CatalogoRepuestos";
import SeoRepuestos from "@/src/Components/Repuestos/SeoRepuestos";

export default function RepuestosPage({ lista, categorias, total, marcas }) {
  return (
    <>
      <SeoRepuestos
        title="Repuestos para carros en Colombia: Chevrolet, Mazda, Renault y más | Quarks"
        description={`${total} repuestos de suspensión, dirección, frenos y motor para Chevrolet, Mazda, Renault, Ford, Hyundai, Kia, Toyota y más. Envío a toda Colombia en 48 horas, todos los medios de pago y garantía por defectos de fábrica.`}
        ruta="/repuestos"
        migas={[{ name: "Repuestos", ruta: "/repuestos" }]}
        lista={lista}
        conPreguntas
      />
      <CatalogoRepuestos
        lista={lista}
        categorias={categorias}
        total={total}
        marcasDisponibles={marcas}
        titulo="Repuestos para tu carro"
        intro="Suspensión, dirección, frenos, motor y tensores para Chevrolet, Mazda, Renault, Ford, Hyundai, Kia, Toyota y más. Busca por el modelo de tu carro o por la referencia de la pieza."
      />
      <FooterV2 />
    </>
  );
}

export async function getStaticProps() {
  const { todosLosRepuestos, categoriasRepuestos, resumen } = await import("@/src/Components/Repuestos/catalogo");
  const { compactar } = await import("@/src/Components/Repuestos/repuestosUtils");
  // Solo los primeros 48 viajan con la página; el resto lo pide el navegador a /api/repuestos/lista
  const todos = todosLosRepuestos();
  const cuenta = {};
  todos.forEach((p) => p.marca && (cuenta[p.marca] = (cuenta[p.marca] || 0) + 1));
  return {
    props: {
      lista: todos.slice(0, 48).map((p) => compactar(resumen(p))),
      total: todos.length,
      marcas: Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([m]) => m),
      categorias: categoriasRepuestos(),
    },
  };
}
