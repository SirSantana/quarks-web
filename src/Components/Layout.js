import Head from "next/head";
import FooterV2 from "./Footer/FooterV2";
import Navbar from "./Navbar/Navbar";
import NavbarRepuestos from "./Navbar/NavbarRepuestos";

function generarMarcadoEstructurado(articulo) {
  if (articulo) {
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: articulo.titulo,
      image: [articulo.image],
      url: articulo.url,
      datePublished: articulo?.fecha,
      dateModified: articulo?.fecha,
      author: [
        {
          "@type": "Person",
          name: "Miguel Salazar",
          url: "https://scontent.fbog4-2.fna.fbcdn.net/v/t1.6435-9/118200733_104636334698420_6059036456657205315_n.jpg?_nc_cat=109&ccb=1-7&_nc_sid=2be8e3&_nc_ohc=JlxtUCVL6iMAX-V2mU7&_nc_oc=AQk0DHIhyaER-NyXkFMhauXNynNSMDkMDDdkIrv0NwoMNcMS2S1xpel-d0VZDoJgxec&_nc_ht=scontent.fbog4-2.fna&oh=00_AfA3DyUAGymCxzo0gzHFBXH_EccrnPpEriqXWY9FWM3Anw&oe=65BBF572",
        },
      ],
    };
  }
}

// Tipo de la imagen social según la extensión (null si no se sabe)
function tipoImagen(url) {
  const ext = (String(url || "").split("?")[0].match(/\.(jpe?g|png|webp|gif)$/i) || [])[1];
  if (!ext) return null;
  const e = ext.toLowerCase();
  return e === "jpg" || e === "jpeg" ? "image/jpeg" : `image/${e}`;
}

export default function Layout({
  index = true,
  children,
  footer = true,
  navbarRepuestos = false,
  title,
  description,
  type,
  price,
  keywords,
  fecha,
  image,
  tags,
  url,
  ads = true,
  icon,
  visibleSlider,
  visibleNavbar = true,
  productoMarcado,
  lastModified = false,
  style,
  picoyplacaStructured,
  negocio = false,
  repuestos = [],
  lang = "es",
  alternates = [],
  datosEstructurados = [],
}) {
  const marcadoEstructurado = generarMarcadoEstructurado(productoMarcado);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Catálogo de Repuestos Quarks",
    description: "Venta de autopartes en Colombia",
    itemListElement: repuestos?.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `https://www.quarks.com.co/repuesto/${product.titulo}`,
      name: product.Nombre,
      image: product.images?.[0] || "",
    })),
  };
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
        <meta name="description" content={description} />
        {keywords ? (
          <meta name="keywords" content={keywords} />
        ) : (
          <meta name="keywords" content={"Mundo automotriz"} />
        )}

        <meta name="language" content={lang === "en" ? "english" : "spanish"} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="@quarks-automotriz" />
        <meta name="twitter:creator" content="@quarks-automotriz" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:image" content={image} />
        {url && <meta name="url" content={`https://www.quarks.com.co${url}`} />}
        {url && <meta property="url" content={`https://www.quarks.com.co${url}`} />}

        <meta property="twitter:description" content={description} />
        <meta property="og:title" content={title} key="title" />
        <meta property="og:image" content={image} />
        <meta property="og:image:url" content={image} />
        <meta property="og:description" content={description} />
        {url && <meta property="og:url" content={`https://www.quarks.com.co${url}`} />}
        {type && <meta property="og:type" content={type} />}
        <meta property="og:locale" content={lang === "en" ? "en_US" : "es_CO"} />
        {alternates.some((a) => a.hreflang !== lang && a.hreflang !== "x-default") && (
          <meta property="og:locale:alternate" content={lang === "en" ? "es_CO" : "en_US"} />
        )}
        <meta property="og:site_name" content="Quarks" />
        {/* Antes decía siempre 1200x630 y PNG, aunque la mayoría de imágenes son JPG de otro tamaño */}
        {tipoImagen(image) && <meta property="og:image:type" content={tipoImagen(image)} />}
        {index ? (
          <>
            <meta
              name="robots"
              content="follow, index, max-image-preview:large"
            />
            <meta name="bingbot" content="follow, index" />
            <meta name="GOOGLEBOT" content="follow, index" />
          </>
        ) : (
          <meta name="robots" content="noindex, follow" />
        )}

        {lastModified && (
          <meta http-equiv="Last-Modified" content={lastModified} />
        )}
        {tags?.map((tag) => (
          <meta key={tag} property="article:tag" content={tag} />
        ))}
        {fecha && (
          <>
            <meta property="article:published_time" content={fecha} />
            <meta property="article:modified_time" content={fecha} />
            <meta property="date" content={fecha} />
          </>
        )}
        {price && (
          <>
            <meta property="product:price:amount" content={price} />
            <meta property="product:price:currency" content="COP" />
          </>
        )}

        {!negocio && (
          <meta
            name="google-site-verification"
            content="O_W8kGCJz8lwIupFfTJjUS4z3M7xEh24pXVJQAyvVw0"
          />
        )}
        <link rel="icon" href="/favicon.png" />
        {/* Sin url no hay canonical: antes salía "https://www.quarks.com.coundefined" */}
        {url && <link rel="canonical" href={`https://www.quarks.com.co${url}`} />}
        {alternates.map((a) => (
          <link key={a.hreflang} rel="alternate" hrefLang={a.hreflang} href={a.href} />
        ))}
        {process.env.NODE_ENV === "production" && ads && (
          <>
            <link
              rel="preconnect"
              href="https://pagead2.googlesyndication.com"
              crossorigin
            />
            <link
              rel="preconnect"
              href="https://googleads.g.doubleclick.net"
              crossorigin
            />
          </>
        )}
        <link rel="preconnect" href="https://www.clarity.ms" crossorigin />
        {/* <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" /> */}

        {productoMarcado && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(marcadoEstructurado),
            }}
          />
        )}
        {picoyplacaStructured && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(picoyplacaStructured),
            }}
          />
        )}
        {process.env.NODE_ENV === "production" && ads && (
          <script
            async
            defer
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1233996863721897"
            crossOrigin="anonymous"
          ></script>
        )}

        {process.env.NODE_ENV === "production" && (
          <script
            async
            defer
            dangerouslySetInnerHTML={{
              __html: `
          (function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "jh3neqgrnc");
        `,
            }}
          />
        )}
        {datosEstructurados.map((dato, i) => (
          <script
            key={`ld-${i}`}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(dato) }}
          />
        ))}
        {repuestos.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
      </Head>

      <main>
        {visibleNavbar && <Navbar />}
        {navbarRepuestos && <NavbarRepuestos />}

        {/* <Nav /> */}
        {/* <NewNavbar/> */}
        {children}
      </main>
      {footer && <FooterV2 />}
    </>
  );
}
