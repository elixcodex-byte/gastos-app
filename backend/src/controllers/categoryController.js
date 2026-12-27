import { pool } from '../db/pool.js';

export async function listCategories(req, res) {
  const { type } = req.query; // opcional: 'expense' | 'income'
  const params = [req.economyId];
  let sql = 'SELECT id, name, type, color, is_active FROM categories WHERE economy_id = ?';
  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }
  sql += ' ORDER BY is_active DESC, name ASC';

  const [rows] = await pool.query(sql, params);
  return res.json(rows);
}

export async function createCategory(req, res) {
  const { name, type, color } = req.body;

  const [result] = await pool.query(
    'INSERT INTO categories (economy_id, name, type, color) VALUES (?, ?, ?, ?)',
    [req.economyId, name, type, color || '#888888']
  );

  return res.status(201).json({ id: result.insertId, name, type, color: color || '#888888', is_active: true });
}

export async function updateCategory(req, res) {
  const categoryId = Number(req.params.categoryId);
  const { name, color, is_active } = req.body;

  const [result] = await pool.query(
    `UPDATE categories SET
       name = COALESCE(?, name),
       color = COALESCE(?, color),
       is_active = COALESCE(?, is_active)
     WHERE id = ? AND economy_id = ?`,
    [name ?? null, color ?? null, is_active ?? null, categoryId, req.economyId]
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Categoría no encontrada' });
  }
  return res.json({ ok: true });
}

// Las categorias con movimientos asociados no se borran (se desactivan) para no
// romper el historico; solo se puede borrar de verdad una categoria sin uso.
export async function deleteCategory(req, res) {
  const categoryId = Number(req.params.categoryId);

  const [[{ count }]] = await pool.query(
    'SELECT COUNT(*) AS count FROM transactions WHERE category_id = ? AND economy_id = ?',
    [categoryId, req.economyId]
  );

  if (count > 0) {
    await pool.query(
      'UPDATE categories SET is_active = FALSE WHERE id = ? AND economy_id = ?',
      [categoryId, req.economyId]
    );
    return res.json({ ok: true, deactivated: true });
  }

  const [result] = await pool.query(
    'DELETE FROM categories WHERE id = ? AND economy_id = ?',
    [categoryId, req.economyId]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Categoría no encontrada' });
  }
  return res.json({ ok: true, deactivated: false });
}

// Movimientos de una categoria concreta (para la vista de detalle de categoria).
export async function listCategoryTransactions(req, res) {
  const categoryId = Number(req.params.categoryId);
  const { year, month } = req.query;

  const params = [req.economyId, categoryId];
  let sql = `
    SELECT t.id, t.amount, t.type, t.account_id, t.source, t.description,
           t.transaction_date, t.created_by_user_id
    FROM transactions t
    WHERE t.economy_id = ? AND t.category_id = ?`;

  if (year && month) {
    sql += ' AND YEAR(t.transaction_date) = ? AND MONTH(t.transaction_date) = ?';
    params.push(Number(year), Number(month));
  }
  sql += ' ORDER BY t.transaction_date DESC, t.id DESC';

  const [rows] = await pool.query(sql, params);
  const total = rows.reduce((sum, r) => sum + Number(r.amount), 0);

  return res.json({ total, count: rows.length, transactions: rows });
}
