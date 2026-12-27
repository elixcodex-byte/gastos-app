import { pool } from '../db/pool.js';

// Crea un gasto, un ingreso o una transferencia entre cuentas.
// - expense/income: requieren category_id de esa economia y del tipo correcto.
// - transfer: requiere transfer_to_account_id distinto de account_id (ej. sacar
//   dinero de cajero: Banco -> Efectivo). No lleva categoria.
// Nunca se confia en el economy_id del body: siempre viene de req.economyId
// (ya validado por requireEconomyMember).
export async function createTransaction(req, res) {
  const {
    accountId,
    categoryId,
    type,
    amount,
    transferToAccountId,
    source,
    description,
    transactionDate,
  } = req.body;

  const [accountRows] = await pool.query(
    'SELECT id FROM accounts WHERE id = ? AND economy_id = ?',
    [accountId, req.economyId]
  );
  if (accountRows.length === 0) {
    return res.status(400).json({ error: 'Cuenta no válida para esta economía' });
  }

  if (type === 'transfer') {
    if (!transferToAccountId || Number(transferToAccountId) === Number(accountId)) {
      return res.status(400).json({ error: 'La transferencia necesita una cuenta destino distinta' });
    }
    const [destRows] = await pool.query(
      'SELECT id FROM accounts WHERE id = ? AND economy_id = ?',
      [transferToAccountId, req.economyId]
    );
    if (destRows.length === 0) {
      return res.status(400).json({ error: 'Cuenta destino no válida para esta economía' });
    }
  } else {
    const [catRows] = await pool.query(
      'SELECT id FROM categories WHERE id = ? AND economy_id = ? AND type = ?',
      [categoryId, req.economyId, type]
    );
    if (catRows.length === 0) {
      return res.status(400).json({ error: 'Categoría no válida para este tipo de movimiento' });
    }
  }

  // El autor se registra siempre que exista, pero es obligatorio para ingresos
  // (saber de quien viene cada nomina o ingreso extra).
  if (type === 'income' && !req.user?.id) {
    return res.status(400).json({ error: 'Un ingreso necesita un usuario autor' });
  }

  const [result] = await pool.query(
    `INSERT INTO transactions
       (economy_id, account_id, category_id, created_by_user_id, amount, type,
        transfer_to_account_id, source, description, transaction_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.economyId,
      accountId,
      type === 'transfer' ? null : categoryId,
      req.user.id,
      amount,
      type,
      type === 'transfer' ? transferToAccountId : null,
      source || null,
      description || null,
      transactionDate,
    ]
  );

  return res.status(201).json({ id: result.insertId });
}

export async function listTransactions(req, res) {
  const { year, month, categoryId, accountId, type } = req.query;
  const params = [req.economyId];

  let sql = `
    SELECT t.id, t.account_id, t.category_id, t.created_by_user_id, t.amount, t.type,
           t.transfer_to_account_id, t.source, t.description, t.transaction_date,
           c.name AS category_name, a.name AS account_name
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    JOIN accounts a ON a.id = t.account_id
    WHERE t.economy_id = ?`;

  if (year) {
    sql += ' AND YEAR(t.transaction_date) = ?';
    params.push(Number(year));
  }
  if (month) {
    sql += ' AND MONTH(t.transaction_date) = ?';
    params.push(Number(month));
  }
  if (categoryId) {
    sql += ' AND t.category_id = ?';
    params.push(Number(categoryId));
  }
  if (accountId) {
    sql += ' AND t.account_id = ?';
    params.push(Number(accountId));
  }
  if (type) {
    sql += ' AND t.type = ?';
    params.push(type);
  }
  sql += ' ORDER BY t.transaction_date DESC, t.id DESC';

  const [rows] = await pool.query(sql, params);
  return res.json(rows);
}

export async function updateTransaction(req, res) {
  const transactionId = Number(req.params.transactionId);
  const { amount, categoryId, description, transactionDate, source } = req.body;

  const [result] = await pool.query(
    `UPDATE transactions SET
       amount = COALESCE(?, amount),
       category_id = COALESCE(?, category_id),
       description = COALESCE(?, description),
       transaction_date = COALESCE(?, transaction_date),
       source = COALESCE(?, source)
     WHERE id = ? AND economy_id = ?`,
    [amount ?? null, categoryId ?? null, description ?? null, transactionDate ?? null, source ?? null, transactionId, req.economyId]
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Movimiento no encontrado' });
  }
  // Nada más que hacer: el balance se recalcula siempre al vuelo (ver getMonthlyBalance),
  // así que corregir un movimiento antiguo no exige tocar ninguna otra fila.
  return res.json({ ok: true });
}

export async function deleteTransaction(req, res) {
  const transactionId = Number(req.params.transactionId);

  const [result] = await pool.query(
    'DELETE FROM transactions WHERE id = ? AND economy_id = ?',
    [transactionId, req.economyId]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Movimiento no encontrado' });
  }
  return res.json({ ok: true });
}

// Saldo de cada cuenta (Banco, Efectivo) a fecha de hoy o de una fecha dada.
async function getAccountBalances(economyId, asOfDate) {
  const [rows] = await pool.query(
    `SELECT
       a.id AS account_id, a.name, a.type, a.initial_balance,
       a.initial_balance
         + COALESCE(SUM(CASE WHEN t.type = 'income' AND t.account_id = a.id THEN t.amount END), 0)
         - COALESCE(SUM(CASE WHEN t.type = 'expense' AND t.account_id = a.id THEN t.amount END), 0)
         - COALESCE(SUM(CASE WHEN t.type = 'transfer' AND t.account_id = a.id THEN t.amount END), 0)
         + COALESCE(SUM(CASE WHEN t.type = 'transfer' AND t.transfer_to_account_id = a.id THEN t.amount END), 0)
         AS balance
     FROM accounts a
     LEFT JOIN transactions t
       ON (t.account_id = a.id OR t.transfer_to_account_id = a.id)
       AND t.transaction_date <= ?
     WHERE a.economy_id = ?
     GROUP BY a.id, a.name, a.type, a.initial_balance`,
    [asOfDate, economyId]
  );
  return rows;
}

// Balance mensual: saldo de inicio de mes (= saldo al cierre del mes anterior),
// ingresos y gastos del mes, y saldo final (inicio + ingresos - gastos).
// Nunca se lee de una tabla de balances guardados: todo sale de transactions.
export async function getMonthlyBalance(req, res) {
  const year = Number(req.query.year) || new Date().getFullYear();
  const month = Number(req.query.month) || new Date().getMonth() + 1;

  const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const endOfPreviousMonth = new Date(startOfMonth);
  endOfPreviousMonth.setUTCDate(endOfPreviousMonth.getUTCDate() - 1);
  const endOfMonth = new Date(Date.UTC(year, month, 0));

  const toISODate = (d) => d.toISOString().slice(0, 10);

  const [balancesStart, balancesEnd, [totals]] = await Promise.all([
    getAccountBalances(req.economyId, toISODate(endOfPreviousMonth)),
    getAccountBalances(req.economyId, toISODate(endOfMonth)),
    pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS ingresos,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS gastos
       FROM transactions
       WHERE economy_id = ? AND YEAR(transaction_date) = ? AND MONTH(transaction_date) = ?`,
      [req.economyId, year, month]
    ),
  ]);

  const sumBalances = (rows) => rows.reduce((sum, r) => sum + Number(r.balance), 0);
  const ingresos = Number(totals[0].ingresos);
  const gastos = Number(totals[0].gastos);

  return res.json({
    year,
    month,
    startingAmount: sumBalances(balancesStart),
    endingAmount: sumBalances(balancesEnd),
    ingresos,
    gastos,
    ahorro: ingresos - gastos,
    accounts: balancesEnd,
  });
}

// Distribución de gastos por categoría en un mes (para el gráfico).
export async function getCategoryBreakdown(req, res) {
  const year = Number(req.query.year) || new Date().getFullYear();
  const month = Number(req.query.month) || new Date().getMonth() + 1;

  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.color, SUM(t.amount) AS total
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.economy_id = ? AND t.type = 'expense'
       AND YEAR(t.transaction_date) = ? AND MONTH(t.transaction_date) = ?
     GROUP BY c.id, c.name, c.color
     ORDER BY total DESC`,
    [req.economyId, year, month]
  );
  return res.json(rows);
}
