import { Html, Head, Main, NextScript } from 'next/document';

const GA_ID = process.env.GOOGLE_ANALYTICS;

export default function Document() {
  return (
    <Html lang="es">
      <Head>
        {/* Fuente Poppins: una sola carga (antes se descargaba dos veces) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
        />

        {/* Ionicons (los scripts de tipo module se cargan diferidos, no bloquean) */}
        <script type="module" src="https://unpkg.com/ionicons@7.1.0/dist/ionicons/ionicons.esm.js" />

        {/* Google Analytics: next/script con afterInteractive/lazyOnload no funciona en _document */}
        {GA_ID && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${GA_ID}');
                `,
              }}
            />
          </>
        )}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
