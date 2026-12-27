import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { economyApi, transactionApi } from '../api/resources';
import { useEconomy } from '../context/EconomyContext';
import type { CategoryBreakdownItem, MonthlyBalance, Transaction } from '../api/types';
import NewTransactionForm from '../components/NewTransactionForm';

function formatMoney(n: number) {
  return n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}

export default function DashboardPage() {
  const { activeEconomy } = useEconomy();
  const now = new Date();
  const [year] = useState(now.getFullYear());
  const [month] = useState(now.getMonth() + 1);
  const [balance, setBalance] = useState<MonthlyBalance | null>(null);
  const [breakdown, setBreakdown] = useState<CategoryBreakdownItem[]>([]);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    if (!activeEconomy) return;
    const [b, bd, tx] = await Promise.all([
      economyApi.balance(activeEconomy.id, year, month),
      economyApi.categoryBreakdown(activeEconomy.id, year, month),
      transactionApi.list(activeEconomy.id, { year, month }),
    ]);
    setBalance(b);
    setBreakdown(bd);
    setRecent(tx.slice(0, 5));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEconomy, year, month]);

  if (!activeEconomy || !balance) return <p>Cargando...</p>;

  const monthName = new Date(year, month - 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 style={{ textTransform: 'capitalize' }}>{monthName}</h1>
        <button onClick={() => setShowForm(true)}>+ Nuevo movimiento</button>
      </div>

      <div className="summary-grid">
        <div className="summary-card">
          <span className="label">Saldo disponible</span>
          <span className="value">{formatMoney(balance.endingAmount)}</span>
        </div>
        <div className={`summary-card ${balance.ahorro >= 0 ? 'positive' : 'negative'}`}>
          <span className="label">Ahorro del mes</span>
          <span className="value">{formatMoney(balance.ahorro)}</span>
        </div>
        <div className="summary-card">
          <span className="label">Ingresos del mes</span>
          <span className="value positive">{formatMoney(balance.ingresos)}</span>
        </div>
        <div className="summary-card">
          <span className="label">Gastos del mes</span>
          <span className="value negative">{formatMoney(balance.gastos)}</span>
        </div>
      </div>

      <div className="accounts-row">
        {balance.accounts.map((a) => (
          <div key={a.account_id} className="account-chip">
            <span>{a.name}</span>
            <strong>{formatMoney(a.balance)}</strong>
          </div>
        ))}
      </div>

      <div className="dashboard-columns">
        <section className="card">
          <h2>Gastos por categoría</h2>
          {breakdown.length === 0 ? (
            <p className="empty">Sin gastos este mes todavía.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={breakdown} dataKey="total" nameKey="name" outerRadius={90} label={(d) => d.name}>
                  {breakdown.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatMoney(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="card">
          <h2>Últimos movimientos</h2>
          {recent.length === 0 ? (
            <p className="empty">Todavía no hay movimientos este mes.</p>
          ) : (
            <ul className="transaction-list">
              {recent.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.category_name || (t.type === 'transfer' ? 'Transferencia' : t.source)}</strong>
                    <span className="muted">
                      {t.type === 'income' ? 'Ingreso' : t.type === 'expense' ? 'Gasto' : 'Transferencia'} ·{' '}
                      {t.account_name}
                    </span>
                  </div>
                  <span className={t.type === 'income' ? 'positive' : t.type === 'expense' ? 'negative' : ''}>
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                    {formatMoney(Number(t.amount))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {showForm && (
        <NewTransactionForm
          economyId={activeEconomy.id}
          accounts={balance.accounts}
          onClose={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
    </div>
  );
}
