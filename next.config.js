/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  pageExtensions: ['js', 'jsx', 'ts', 'tsx'], // Elimina 'mdx' de las extensiones
  // El sitemap de artículos lee estas carpetas en el servidor
  outputFileTracingIncludes: {
    '/sitemap.xmlArticulos': ['./postsmd/**/*', './posts/**/*'],
  },
  // La caché de compilación nunca debe ir dentro de las funciones (Vercel limita su tamaño a 250 MB)
  outputFileTracingExcludes: {
    '*': ['.next/cache/**/*'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'azurequarks.blob.core.windows.net',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'www.laprecision.com.co',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      }
    ],
  },
  // Se quitó el encabezado global "Cache-Control: max-age=0": impedía que el navegador
  // guardara en caché los archivos JS/CSS de /_next/static. Next.js ya pone por sí mismo
  // la caché correcta en cada tipo de archivo y página.
  // Las imágenes de /public sí se pueden guardar 7 días.
  // /v2 era la versión de prueba del asistente: ahora todo vive en /diagnostico
  async redirects() {
    return [
      { source: '/v2', destination: '/diagnostico', permanent: true },
      // El prototipo de cotizar por taller pasa al flujo real con ese taller incluido
      { source: '/:id/cotizar', destination: '/cotizar?taller=:id', permanent: false },
      // Artículos duplicados: cada uno queda en una sola dirección
      { source: '/article', destination: '/blog', permanent: true },
      { source: '/article/steinwinter-supercargo', destination: '/posts/steinwinter', permanent: true },
      { source: '/article/lotus-56b', destination: '/posts/lotus-56b', permanent: true },
      // Las guías de /article/... son las mismas de /blog/... (Firebird III solo existe en /article)
      { source: '/article/:slug((?!firebird3-1958$).+)', destination: '/blog/:slug', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/:file(.+\\.(?:webp|png|jpg|jpeg|svg|ico))',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=86400',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;