
import picoyplaca from './picoyplaca.json'

const generateSiteMap = (data) => {

  const picoYplacaBta = [];
  const picoYplacaMed = []
  const picoYplacaBuc = []

  // El JSON está organizado como { año: [ mes: [ día, ... ] ] }.
  // Antes se recorría como si fuera una lista plana y el sitemap salía vacío.
  const dias = [];
  const recorrer = (nodo) => {
    if (Array.isArray(nodo)) nodo.forEach(recorrer);
    else if (nodo && typeof nodo === 'object') {
      if (nodo.fechaFormat && nodo.fecha) dias.push(nodo);
      else Object.values(nodo).forEach(recorrer);
    }
  };
  recorrer(data);

  for (const dia of dias) {
    if (dia.ciudad === 'Medellin') {
      picoYplacaMed.push(dia);
    } else if (dia.ciudad === 'Bucaramanga') {
      picoYplacaBuc.push(dia);
    } else {
      picoYplacaBta.push(dia);
    }
  }

  //   console.log(picoYplacaBta)
  let meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.quarks.com.co/</loc>
  </url>
    ${picoYplacaBta && picoYplacaBta.map(item => {
    const fecha = new Date(item.fecha);
    const mes = fecha.getMonth();
    const anio = fecha.getFullYear();
    return `<url>
        <loc>https://www.quarks.com.co/pico-y-placa-hoy/bogota/${meses[mes]}-${anio}/${item.fechaFormat.toLowerCase()}</loc>
      </url>`;
  }).join('')}
  ${picoYplacaBuc && picoYplacaBuc.map(item => {
    const fecha = new Date(item.fecha);
    const mes = fecha.getMonth();
    const anio = fecha.getFullYear();
    return `<url>
    <loc>https://www.quarks.com.co/pico-y-placa-hoy/bucaramanga/${meses[mes]}-${anio}/${item.fechaFormat.toLowerCase()}</loc>
  </url>`;
  }).join('')}
    ${picoYplacaMed && picoYplacaMed.map(item => {
    const fecha = new Date(item.fecha);
    const mes = fecha.getMonth();
    const anio = fecha.getFullYear();
    return `<url>
    <loc>https://www.quarks.com.co/pico-y-placa-hoy/medellin/${meses[mes]}-${anio}/${item.fechaFormat.toLowerCase()}</loc>
  </url>`;
  }).join('')}
</urlset>`;
};

function SiteMap() { }

export const getServerSideProps = async ({ res }) => {

  const sitemap = generateSiteMap(picoyplaca.picoyplaca);



  res.setHeader('Content-Type', 'text/xml');
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
};

export default SiteMap;