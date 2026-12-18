import FooterV2 from "@/src/Components/Footer/FooterV2";
import CatalogoRepuestos from "@/src/Components/Repuestos/CatalogoRepuestos";
import SeoRepuestos from "@/src/Components/Repuestos/SeoRepuestos";

export default function MarcaRepuestos({ lista, categorias, categoria, marca, marcaSlug }) {
  return (
    <>
      <SeoRepuestos
        title={`${categoria.label} para ${marca}: precios | Quarks`}
        description={`${lista.length} referencias de ${categoria.label.toLowerCase()} para ${marca}. Envío a toda Colombia en 48 horas, todos los medios de pago y garantía por defectos de fábrica.`}
        ruta={`/repuestos/${categoria.slug}/${marcaSlug}`}
        migas={[
          { name: "Repuestos", ruta: "/repuestos" },
          { name: categoria.label, ruta: `/repuestos/${categoria.slug}` },
          { name: marca, ruta: `/repuestos/${categoria.slug}/${marcaSlug}` },
        ]}
        lista={lista}
      />
      <CatalogoRepuestos
        lista={lista}
        categorias={categorias}
        categoria={categoria}
        marcaFija={marca}
        titulo={`${categoria.label} para ${marca}`}
        intro={`${lista.length} ${lista.length === 1 ? "referencia" : "referencias"} de ${categoria.label.toLowerCase()} para ${marca}. Filtra por modelo o busca por la referencia de la pieza.`}
      />
      <FooterV2 />
    </>
  );
}

export async function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const { todosLosRepuestos, categoriasRepuestos, categoriaDesdeSlugViejo, resumen } = await import("@/src/Components/Repuestos/catalogo");
  const { compactar, slugify } = await import("@/src/Components/Repuestos/repuestosUtils");
  const categorias = categoriasRepuestos();
  let categoria = categorias.find((c) => c.slug === params.categoria);

  if (!categoria) {
    const vieja = categoriaDesdeSlugViejo(params.categoria);
    if (vieja) return { redirect: { destination: `/repuestos/${vieja.categoria}/${params.marca}`, permanent: true } };
    return { notFound: true };
  }

  const productos = todosLosRepuestos().filter((p) => p.categoria.slug === categoria.slug && p.marca && slugify(p.marca) === params.marca);
  if (!productos.length) return { notFound: true, revalidate: 86400 };

  return {
    props: {
      lista: productos.map((p) => compactar(resumen(p))),
      categorias,
      categoria: { slug: categoria.slug, label: categoria.label, servicio: categoria.servicio },
      marca: productos[0].marca,
      marcaSlug: params.marca,
    },
  };
}
