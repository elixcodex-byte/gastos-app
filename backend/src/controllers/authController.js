import bcrypt from 'bcrypt';
import { pool } from '../db/pool.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/tokens.js';

const BCRYPT_ROUNDS = 12;

export async function register(req, res) {
  const { email, password, name } = req.body;

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    return res.status(409).json({ error: 'Ya existe una cuenta con ese email' });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const [result] = await pool.query(
    'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
    [email, passwordHash, name]
  );

  const user = { id: result.insertId, email, name };
  return res.status(201).json({ user, ...issueTokens(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;

  const [rows] = await pool.query(
    'SELECT id, email, name, password_hash FROM users WHERE email = ?',
    [email]
  );

  // Mensaje genérico a propósito: no revela si el email existe o no.
  if (rows.length === 0) {
    return res.status(401).json({ error: 'Credenciales incorrectas' });
  }

  const user = rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Credenciales incorrectas' });
  }

  return res.json({
    user: { id: user.id, email: user.email, name: user.name },
    ...issueTokens(user),
  });
}

export async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Falta refreshToken' });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const [rows] = await pool.query('SELECT id, email FROM users WHERE id = ?', [payload.sub]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }
    return res.json({ accessToken: signAccessToken(rows[0]) });
  } catch (err) {
    return res.status(401).json({ error: 'Refresh token inválido o caducado' });
  }
}

function issueTokens(user) {
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}
