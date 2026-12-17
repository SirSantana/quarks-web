import Head from 'next/head'
import Script from 'next/script'
import { useRouter } from 'next/router'
import HomeSep from '@/src/Components/LandingPage/HomeSep'
import FooterV2 from '@/src/Components/Footer/FooterV2'
import { categorias } from '@/src/data/Categorias'

const SITE_URL = 'https://www.quarks.com.co'
const OG_IMAGE = `${SITE_URL}/og-image.jpg`
const DEFAULT_TITLE = 'Talleres mecánicos automotrices en Bogotá | Quarks'
const DESCRIPTION =
  'Encuentra el mejor taller para tu carro en Bogotá. Compara talleres mecánicos por servicio, ubicación y horario: frenos, cambio de aceite, clutch, suspensión, técnico-mecánica y más.'

const normalizar = (texto = '') =>
  texto
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')

// Busca la categoría que corresponde al parámetro ?servicio=
function buscarCategoria(servicio) {
  if (!servicio) return null
  const buscado = normalizar(Array.isArray(servicio) ? servicio[0] : servicio)
  return (
    categorias.find(
      (c) => normalizar(c.url) === buscado || normalizar(c.db) === buscado || normalizar(c.nombre) === buscado
    ) || null
  )
}

export default function Home() {
  const { query } = useRouter()
  const categoria = buscarCategoria(query?.servicio)
  const title = categoria ? `Talleres de ${categoria.nombre} en Bogotá | Quarks` : DEFAULT_TITLE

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
        <meta property="og:title" content="Encuentra el mejor taller para tu carro en Bogotá" key="title" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:alt" content="Quarks: encuentra el mejor taller para tu carro en Bogotá" />

        {/* Twitter / X */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Encuentra el mejor taller para tu carro en Bogotá" />
        <meta name="twitter:description" content={DESCRIPTION} />
        <meta name="twitter:image" content={OG_IMAGE} />

        <meta name="google-site-verification" content="O_W8kGCJz8lwIupFfTJjUS4z3M7xEh24pXVJQAyvVw0" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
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

      <div style={{ width: '100%' }}>
        <HomeSep />
      </div>
      <FooterV2 />
    </>
  )
}
