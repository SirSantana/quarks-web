// Direcciones viejas del perfil de un taller (por ejemplo /taller/opiniones o /taller/servicios).
// El perfil ahora vive en una sola página, /taller: se redirige ahí para no perder visitas ni posiciones en Google.
export default function RedirigirPerfil() {
  return null;
}

export async function getServerSideProps({ params }) {
  return { redirect: { destination: `/${encodeURIComponent(params.id)}`, permanent: true } };
}
