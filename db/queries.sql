-- Consultas de referencia para calcular saldos SIEMPRE a partir de los movimientos.
-- Nunca se guarda un "saldo final de mes": se recalcula cada vez que se pide.

-- Saldo de una cuenta concreta hasta una fecha (inclusive).
-- Las transferencias salen de account_id y entran en transfer_to_account_id.
SELECT
  a.id AS account_id,
  a.name,
  a.initial_balance
    + COALESCE(SUM(CASE WHEN t.type = 'income' AND t.account_id = a.id THEN t.amount END), 0)
    - COALESCE(SUM(CASE WHEN t.type = 'expense' AND t.account_id = a.id THEN t.amount END), 0)
    - COALESCE(SUM(CASE WHEN t.type = 'transfer' AND t.account_id = a.id THEN t.amount END), 0)
    + COALESCE(SUM(CASE WHEN t.type = 'transfer' AND t.transfer_to_account_id = a.id THEN t.amount END), 0)
    AS balance
FROM accounts a
LEFT JOIN transactions t
  ON (t.account_id = a.id OR t.transfer_to_account_id = a.id)
  AND t.transaction_date <= :as_of_date
WHERE a.economy_id = :economy_id
GROUP BY a.id, a.name, a.initial_balance;

-- Balance de un mes concreto (saldo inicio de mes = saldo al cierre del mes anterior).
-- saldo_inicio_mes = balance de la cuenta con as_of_date = ultimo dia del mes anterior
-- saldo_fin_mes     = balance de la cuenta con as_of_date = ultimo dia de este mes
-- ahorro_mes        = ingresos_mes - gastos_mes (sin contar transferencias, que no son ahorro)

SELECT
  SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS ingresos_mes,
  SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS gastos_mes
FROM transactions
WHERE economy_id = :economy_id
  AND YEAR(transaction_date) = :year
  AND MONTH(transaction_date) = :month;

-- Gasto por categoria en un mes (para el grafico de distribucion).
SELECT
  c.id, c.name, c.color,
  SUM(t.amount) AS total
FROM transactions t
JOIN categories c ON c.id = t.category_id
WHERE t.economy_id = :economy_id
  AND t.type = 'expense'
  AND YEAR(t.transaction_date) = :year
  AND MONTH(t.transaction_date) = :month
GROUP BY c.id, c.name, c.color
ORDER BY total DESC;
