// Esta ruta tenía una lista de talleres de ejemplo (nombres, teléfonos y calificaciones inventados)
// y ninguna página la usaba. Se desactivó para que no quede publicada. Puedes borrar este archivo.
export default function handler(req, res) {
  res.status(404).json({ error: "No encontrado" });
}
