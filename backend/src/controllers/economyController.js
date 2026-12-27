import { pool } from '../db/pool.js';
import { generateJoinCode } from '../utils/joinCode.js';
import { DEFAULT_CATEGORIES } from '../utils/defaultCategories.js';

// Crea una economia nueva: el usuario que la crea es 'owner', se generan
// automaticamente sus dos cuentas (Banco, Efectivo) con el saldo inicial que
// indique, y se insertan las categorias por defecto. Todo en una transaccion.
export async function createEconomy(req, res) {
  const { name, bankInitialBalance = 0, cashInitialBalance = 0, initialBalanceDate } = req.body;
  const asOfDate = initialBalanceDate || new Date().toISOString().slice(0, 10);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let joinCode;
    // Reintenta si por casualidad el codigo ya existe (muy improbable, pero es gratis cubrirlo).
    for (let attempt = 0; attempt < 5; attempt++) {
      joinCode = generateJoinCode();
      const [clash] = await conn.query('SELECT id FROM economies WHERE join_code = ?', [joinCode]);
      if (clash.length === 0) break;
    }

    const [economyResult] = await conn.query(
      'INSERT INTO economies (name, join_code) VALUES (?, ?)',
      [name, joinCode]
    );
    const economyId = economyResult.insertId;

    await conn.query(
      'INSERT INTO economy_members (economy_id, user_id, role) VALUES (?, ?, ?)',
      [economyId, req.user.id, 'owner']
    );

    await conn.query(
      'INSERT INTO accounts (economy_id, name, type, initial_balance, initial_balance_date) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)',
      [
        economyId, 'Banco', 'bank', bankInitialBalance, asOfDate,
        economyId, 'Efectivo', 'cash', cashInitialBalance, asOfDate,
      ]
    );

    for (const cat of DEFAULT_CATEGORIES) {
      await conn.query(
        'INSERT INTO categories (economy_id, name, type, color) VALUES (?, ?, ?, ?)',
        [economyId, cat.name, cat.type, cat.color]
      );
    }

    await conn.commit();
    return res.status(201).json({ id: economyId, name, joinCode });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Une al usuario autenticado a una economia existente mediante su codigo de invitacion.
export async function joinEconomy(req, res) {
  const { joinCode } = req.body;

  const [rows] = await pool.query('SELECT id, name FROM economies WHERE join_code = ?', [joinCode]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Código de invitación no válido' });
  }
  const economy = rows[0];

  const [existing] = await pool.query(
    'SELECT 1 FROM economy_members WHERE economy_id = ? AND user_id = ?',
    [economy.id, req.user.id]
  );
  if (existing.length > 0) {
    return res.status(409).json({ error: 'Ya perteneces a esta economía' });
  }

  await pool.query(
    'INSERT INTO economy_members (economy_id, user_id, role) VALUES (?, ?, ?)',
    [economy.id, req.user.id, 'member']
  );

  return res.status(201).json({ id: economy.id, name: economy.name });
}

// Economias a las que pertenece el usuario autenticado.
export async function listMyEconomies(req, res) {
  const [rows] = await pool.query(
    `SELECT e.id, e.name, e.join_code, em.role
     FROM economies e
     JOIN economy_members em ON em.economy_id = e.id
     WHERE em.user_id = ?`,
    [req.user.id]
  );
  return res.json(rows);
}

// Miembros de una economia (para mostrar quien contribuyo cada ingreso, por ejemplo).
export async function listMembers(req, res) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, em.role
     FROM economy_members em
     JOIN users u ON u.id = em.user_id
     WHERE em.economy_id = ?`,
    [req.economyId]
  );
  return res.json(rows);
}
