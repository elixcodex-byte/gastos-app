import { useEffect, useState } from 'react';
import { categoryApi, economyApi, transactionApi } from '../api/resources';
import { useEconomy } from '../context/EconomyContext';
import type { Account, Category, Transaction } from '../api/types';
import NewTransactionForm from '../components/NewTransactionForm';

function formatMoney(n: number) {
  return n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}

export default function TransactionsPage() {
  const { activeEconomy } = useEconomy();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    if (!activeEconomy) return;
    const [tx, cats, balance] = await Promise.all([
      transactionApi.list(activeEconomy.id, {
        year,
        month,
        categoryId: categoryId === '' ? undefined : Number(categoryId),
      }),
      categoryApi.list(activeEconomy.id),
      economyApi.balance(activeEconomy.id, year, month),
    ]);
    setTransactions(tx);
    setCategories(cats);
    setAccounts(balance.accounts);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEconomy, year, month, categoryId]);

  async function handleDelete(id: number) {
    if (!activeEconomy) return;
    if (!confirm('¿Eliminar este movimiento?')) return;
    await transactionApi.remove(activeEconomy.id, id);
    load();
  }

  if (!activeEconomy) return <p>Cargando...</p>;

  return (
    <div className="transactions-page">
      <div className="dashboard-header">
        <h1>Movimientos</h1>
        <button onClick={() => setShowForm(true)}>+ Nuevo movimiento</button>
      </div>

      <div className="filters">
        <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {new Date(2000, m - 1).toLocaleDateString('es-ES', { month: 'long' })}
            </option>
          ))}
        </select>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[year - 1, year, year + 1].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {transactions.length === 0 ? (
        <p className="empty">No hay movimientos con estos filtros.</p>
      ) : (
        <ul className="transaction-list full">
          {transactions.map((t) => (
            <li key={t.id}>
              <div>
                <strong>{t.category_name || (t.type === 'transfer' ? 'Transferencia' : t.source) || '—'}</strong>
                <span className="muted">
                  {new Date(t.transaction_date).toLocaleDateString('es-ES')} · {t.account_name}
                  {t.description ? ` · ${t.description}` : ''}
                </span>
              </div>
              <span className={t.type === 'income' ? 'positive' : t.type === 'expense' ? 'negative' : ''}>
                {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                {formatMoney(Number(t.amount))}
              </span>
              <button className="icon-btn" onClick={() => handleDelete(t.id)} title="Eliminar">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {showForm && (
        <NewTransactionForm
          economyId={activeEconomy.id}
          accounts={accounts}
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
