import Head from 'next/head'
import Script from 'next/script'
import { useRouter } from 'next/router'
import HomeV2 from '@/src/Components/HomeV2/HomeV2'
import FooterV2 from '@/src/Components/Footer/FooterV2'
import { SERVICIOS, FAQS, SITE_URL, normalizar } from '@/src/Components/HomeV2/homeData'
import { todosLosTalleres } from '@/src/lib/talleresTodos'

const OG_IMAGE = `${SITE_URL}/og-image.jpg`
const DEFAULT_TITLE = 'Talleres mecánicos en Bogotá: horarios, servicios y opiniones | Quarks'
const DESCRIPTION =
  'Encuentra talleres mecánicos en Bogotá cerca de ti. Mira quién está abierto ahora y compara servicios de frenos, aceite, suspensión, motor y más. Gratis.'

// Datos estructurados (schema.org) para que Google entienda la página
const crearJsonLd = (TALLERES) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organizacion`,
      name: 'Quarks',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/favicon.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#sitio`,
      name: 'Quarks',
      url: `${SITE_URL}/`,
      inLanguage: 'es-CO',
      publisher: { '@id': `${SITE_URL}/#organizacion` },
    },
    {
      '@type': 'ItemList',
      name: 'Talleres mecánicos en Bogotá',
      numberOfItems: TALLERES.length,
      itemListElement: TALLERES.slice(0, 60).map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'AutoRepair',
          name: t.nombre,
          url: `${SITE_URL}/${t.userName}`,
          ...(t.fotoperfil ? { image: t.fotoperfil } : {}),
          address: {
            '@type': 'PostalAddress',
            streetAddress: t.direccion,
            addressLocality: 'Bogotá',
            addressRegion: 'Bogotá D.C.',
            addressCountry: 'CO',
          },
          ...(t.lat && t.lng ? { geo: { '@type': 'GeoCoordinates', latitude: t.lat, longitude: t.lng } } : {}),
        },
      })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQS.map((f) => ({
        '@type': 'Question',
        name: f.p,
        acceptedAnswer: { '@type': 'Answer', text: f.r },
      })),
    },
  ],
})

export default function Home({ talleres = [] }) {
  const { query } = useRouter()
  const servicio = SERVICIOS.find(
    (x) => typeof query?.servicio === 'string' && (x.id === query.servicio || normalizar(x.slug) === normalizar(query.servicio))
  )
  const title = servicio ? `Talleres de ${servicio.label.toLowerCase()} en Bogotá | Quarks` : DEFAULT_TITLE

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="initial-scale=1.0, width=device-width" />
        <meta name="description" content={DESCRIPTION} />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <link rel="canonical" href={`${SITE_URL}/`} />

        {/* Open Graph (WhatsApp, Facebook, LinkedIn) */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Quarks" />
        <meta property="og:locale" content="es_CO" />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:title" content="Talleres mecánicos en Bogotá, cerca de ti" key="title" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:alt" content="Quarks: encuentra el mejor taller para tu carro en Bogotá" />

        {/* Twitter / X */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Talleres mecánicos en Bogotá, cerca de ti" />
        <meta name="twitter:description" content={DESCRIPTION} />
        <meta name="twitter:image" content={OG_IMAGE} />

        <meta name="google-site-verification" content="O_W8kGCJz8lwIupFfTJjUS4z3M7xEh24pXVJQAyvVw0" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crearJsonLd(talleres)) }} />
      </Head>

      {process.env.NODE_ENV === 'production' && (
        <>
          {/* Google AdSense */}
          <Script
            id="adsense"
            strategy="afterInteractive"
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1233996863721897"
            crossOrigin="anonymous"
          />
          {/* Microsoft Clarity */}
          <Script id="clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "jh3neqgrnc");`}
          </Script>
        </>
      )}

      <HomeV2 talleres={talleres} />
      <FooterV2 />
    </>
  )
}

// La lista sale de la API y se regenera como máximo cada hora (si la API falla, usa talleres.json)
export async function getStaticProps() {
  const talleres = await todosLosTalleres()
  return { props: { talleres }, revalidate: 3600 }
}
