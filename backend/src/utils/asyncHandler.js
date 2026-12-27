// Envuelve un controlador async para que cualquier excepción llegue al
// manejador de errores centralizado de Express en lugar de colgar la petición.
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
