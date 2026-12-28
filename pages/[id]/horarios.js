// Dirección vieja /taller/horarios: el horario ahora está dentro del perfil del taller.
export default function RedirigirHorarios() {
  return null;
}

export async function getServerSideProps({ params }) {
  return { redirect: { destination: `/${encodeURIComponent(params.id)}#horario`, permanent: true } };
}
