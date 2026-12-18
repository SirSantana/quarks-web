import Head from "next/head";
import FooterV2 from "@/src/Components/Footer/FooterV2";
import FichaRepuesto from "@/src/Components/Repuestos/FichaRepuesto";
import { SITE_URL } from "@/src/Components/HomeV2/utilsTaller";
import { pesos } from "@/src/Components/Repuestos/repuestosUtils";

export default function RepuestoPage({ p, servicio, mismoModelo, mismaCategoria }) {
  const url = `${SITE_URL}/repuesto/${p.slug}`;
  const compat = [p.marca, p.modelos.join(", ")].filter(Boolean).join(" ");
  const title = `${p.nombre}${p.precio ? ` | ${pesos(p.precio)}` : ""} | Quarks`;
  const description = [
    `${p.nombre}${p.fabricante ? ` marca ${p.fabricante}` : ""}${compat ? ` para ${compat}` : ""}.`,
    p.referencia ? `Referencia ${p.referencia}.` : "",
    p.precio ? `Precio ${pesos(p.precio)}.` : "",
    "Envío a toda Colombia en 48 horas y garantía por defectos de fábrica.",
  ]
    .filter(Boolean)
    .join(" ");
  const imagen = p.imagenes[0] || `${SITE_URL}/og-image.jpg`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: p.nombre,
        description,
        url,
        ...(p.imagenes.length ? { image: p.imagenes } : {}),
        ...(p.codigo ? { sku: p.codigo } : {}),
        ...(p.referencia ? { mpn: p.referencia } : {}),
        ...(p.fabricante ? { brand: { "@type": "Brand", name: p.fabricante } } : {}),
        category: p.categoria.label,
        ...(p.precio
          ? {
              offers: {
                "@type": "Offer",
                url,
                priceCurrency: "COP",
                price: String(p.precio),
                seller: { "@type": "Organization", name: "Quarks" },
                shippingDetails: {
                  "@type": "OfferShippingDetails",
                  shippingDestination: { "@type": "DefinedRegion", addressCountry: "CO" },
                  deliveryTime: {
                    "@type": "ShippingDeliveryTime",
                    transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 2, unitCode: "DAY" },
                  },
                },
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Repuestos", item: `${SITE_URL}/repuestos` },
          { "@type": "ListItem", position: 2, name: p.categoria.label, item: `${SITE_URL}/repuestos/${p.categoria.slug}` },
          { "@type": "ListItem", position: 3, name: p.nombre, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description} />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <link rel="canonical" href={url} />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <meta property="og:type" content="product" />
        <meta property="og:site_name" content="Quarks" />
        <meta property="og:locale" content="es_CO" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} key="title" />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={imagen} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <FichaRepuesto key={p.slug} p={p} servicio={servicio} mismoModelo={mismoModelo} mismaCategoria={mismaCategoria} />
      <FooterV2 />
    </>
  );
}

export async function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export async function getStaticProps({ params }) {
  const partes = params?.slug || [];
  if (partes.length !== 1) return { notFound: true };

  const { todosLosRepuestos, repuestoPorSlug, resumen } = await import("@/src/Components/Repuestos/catalogo");
  const { SERVICIOS_PAGINA } = await import("@/src/Components/Servicios/serviciosData");

  const p = repuestoPorSlug(partes[0]);
  if (!p) return { notFound: true };

  const todos = todosLosRepuestos();
  const conEtiqueta = (x) => ({ ...resumen(x), catLabel: x.categoria.label });
  const modelo = p.modelos[0] || null;
  const mismoModelo = modelo
    ? todos.filter((x) => x.slug !== p.slug && x.marca === p.marca && x.modelos.includes(modelo) && x.categoria.slug !== p.categoria.slug).slice(0, 8)
    : [];
  const mismaCategoria = todos.filter((x) => x.slug !== p.slug && x.categoria.slug === p.categoria.slug && (!p.marca || x.marca === p.marca)).slice(0, 4);
  const s = SERVICIOS_PAGINA.find((x) => x.slug === p.categoria.servicio);

  return {
    props: {
      p,
      servicio: s ? { slug: s.slug, label: s.label, icono: s.icono } : null,
      mismoModelo: { modelo: modelo ? `${p.marca ? `${p.marca} ` : ""}${modelo}` : null, items: mismoModelo.map(conEtiqueta) },
      mismaCategoria: mismaCategoria.map(conEtiqueta),
    },
  };
}
