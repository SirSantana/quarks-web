// Feed de productos para Google Merchant Center.
// Usa los mismos datos y precios que muestra la página de cada repuesto (si no coinciden, Google rechaza el producto).
import { todosLosRepuestos } from "@/src/Components/Repuestos/catalogo";

const SITE_URL = "https://www.quarks.com.co";
const limpio = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cop = (n) => `${Math.round(n)}.00 COP`;

export default function handler(req, res) {
  // Solo productos con precio y foto (Google exige ambos)
  const productos = todosLosRepuestos().filter((p) => p.precio && p.imagen);

  const items = productos
    .map((p) => {
      const compat = [p.marca, p.modelos.join(", ")].filter(Boolean).join(" ");
      const descripcion = `${p.nombre}${p.fabricante ? ` marca ${p.fabricante}` : ""}${compat ? ` para ${compat}` : ""}.${
        p.referencia ? ` Referencia ${p.referencia}.` : ""
      } Envío a toda Colombia en 48 horas. Garantía por defectos de fábrica.`;
      return `
    <item>
      <g:id>${limpio(p.codigo || p.slug)}</g:id>
      <g:title>${limpio(p.nombre)}</g:title>
      <g:description>${limpio(descripcion)}</g:description>
      <g:link>${SITE_URL}/repuesto/${encodeURIComponent(p.slug)}</g:link>
      <g:image_link>${limpio(p.imagen)}</g:image_link>
      ${p.imagenes.slice(1, 5).map((i) => `<g:additional_image_link>${limpio(i)}</g:additional_image_link>`).join("")}
      <g:condition>new</g:condition>
      <g:availability>in stock</g:availability>
      <g:price>${cop(p.precioAntes || p.precio)}</g:price>
      ${p.precioAntes ? `<g:sale_price>${cop(p.precio)}</g:sale_price>` : ""}
      ${p.fabricante ? `<g:brand>${limpio(p.fabricante)}</g:brand>` : ""}
      ${p.referencia ? `<g:mpn>${limpio(p.referencia)}</g:mpn>` : `<g:identifier_exists>no</g:identifier_exists>`}
      <g:product_type>${limpio(`Repuestos > ${p.categoria.label}`)}</g:product_type>
      <g:google_product_category>Vehicles &amp; Parts &gt; Vehicle Parts &amp; Accessories &gt; Motor Vehicle Parts</g:google_product_category>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Quarks - Repuestos para carros</title>
    <link>${SITE_URL}/repuestos</link>
    <description>Repuestos para carros con envío a toda Colombia en 48 horas</description>${items}
  </channel>
</rss>`;

  res.setHeader("Content-Type", "text/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate");
  res.status(200).send(xml);
}
