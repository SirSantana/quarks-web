import FooterV2 from "@/src/Components/Footer/FooterV2";
import CatalogoRepuestos from "@/src/Components/Repuestos/CatalogoRepuestos";
import SeoRepuestos from "@/src/Components/Repuestos/SeoRepuestos";

const unir = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} y ${l[l.length - 1]}` : l[0] || "");

export default function CategoriaRepuestos({ lista, categorias, categoria, marcas }) {
  const paraMarcas = marcas.length ? ` para ${unir(marcas)}` : "";
  return (
    <>
      <SeoRepuestos
        title={`${categoria.label}${paraMarcas}: precios | Quarks`}
        description={`${lista.length} referencias de ${categoria.label.toLowerCase()}${paraMarcas}. Envío a toda Colombia en 48 horas, todos los medios de pago y garantía por defectos de fábrica.`}
        ruta={`/repuestos/${categoria.slug}`}
        migas={[
          { name: "Repuestos", ruta: "/repuestos" },
          { name: categoria.label, ruta: `/repuestos/${categoria.slug}` },
        ]}
        lista={lista}
      />
      <CatalogoRepuestos
        lista={lista}
        categorias={categorias}
        categoria={categoria}
        titulo={categoria.label}
        intro={`${lista.length} ${lista.length === 1 ? "referencia" : "referencias"} de ${categoria.label.toLowerCase()}${paraMarcas}. Filtra por el modelo de tu carro o busca por la referencia de la pieza.`}
      />
      <FooterV2 />
    </>
  );
}

export async function getStaticPaths() {
  const { categoriasRepuestos } = await import("@/src/Components/Repuestos/catalogo");
  return { paths: categoriasRepuestos().map((c) => ({ params: { categoria: c.slug } })), fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const { todosLosRepuestos, categoriasRepuestos, categoriaDesdeSlugViejo, resumen } = await import("@/src/Components/Repuestos/catalogo");
  const { compactar } = await import("@/src/Components/Repuestos/repuestosUtils");
  const categorias = categoriasRepuestos();
  const categoria = categorias.find((c) => c.slug === params.categoria);

  if (!categoria) {
    // Antes había categorías separadas para Mazda (/repuestos/tijeras-inferiores-mazda)
    const vieja = categoriaDesdeSlugViejo(params.categoria);
    if (vieja) return { redirect: { destination: `/repuestos/${vieja.categoria}/${vieja.marca}`, permanent: true } };
    return { notFound: true };
  }

  const productos = todosLosRepuestos().filter((p) => p.categoria.slug === categoria.slug);
  const marcas = [...new Set(productos.map((p) => p.marca).filter(Boolean))];
  return {
    props: {
      lista: productos.map((p) => compactar(resumen(p))),
      categorias,
      categoria: { slug: categoria.slug, label: categoria.label, servicio: categoria.servicio },
      marcas,
    },
  };
}
