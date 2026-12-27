import jwt from 'jsonwebtoken';
import { asyncHandler } from '../utils/asyncHandler.js';

// Verifica el access token JWT y adjunta el usuario autenticado a req.user.
// Todo lo que viene después nunca confía en un user_id enviado por el cliente:
// siempre usa req.user.id.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o caducado' });
  }
}

// Comprueba que el usuario autenticado pertenece a la economía indicada
// en los params (:economyId). Se usa en todas las rutas de datos.
export function requireEconomyMember(pool) {
  return asyncHandler(async (req, res, next) => {
    const economyId = Number(req.params.economyId);
    if (!economyId) {
      return res.status(400).json({ error: 'economyId inválido' });
    }

    const [rows] = await pool.query(
      'SELECT role FROM economy_members WHERE economy_id = ? AND user_id = ?',
      [economyId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(403).json({ error: 'No perteneces a esta economía' });
    }

    req.economyId = economyId;
    req.economyRole = rows[0].role;
    next();
  });
}
