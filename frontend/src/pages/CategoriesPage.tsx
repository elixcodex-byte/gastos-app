import { useEffect, useState, type FormEvent } from 'react';
import { categoryApi } from '../api/resources';
import { useEconomy } from '../context/EconomyContext';
import type { Category, Transaction } from '../api/types';

function formatMoney(n: number) {
  return n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}

export default function CategoriesPage() {
  const { activeEconomy } = useEconomy();
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'expense' | 'income'>('expense');
  const [detail, setDetail] = useState<Category | null>(null);
  const [detailData, setDetailData] = useState<{ total: number; transactions: Transaction[] } | null>(null);

  async function load() {
    if (!activeEconomy) return;
    setCategories(await categoryApi.list(activeEconomy.id));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEconomy]);

  async function openDetail(cat: Category) {
    if (!activeEconomy) return;
    setDetail(cat);
    const data = await categoryApi.transactions(activeEconomy.id, cat.id);
    setDetailData(data);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!activeEconomy || !newName.trim()) return;
    await categoryApi.create(activeEconomy.id, newName.trim(), newType);
    setNewName('');
    load();
  }

  async function handleToggleActive(cat: Category) {
    if (!activeEconomy) return;
    await categoryApi.update(activeEconomy.id, cat.id, { is_active: !cat.is_active });
    load();
  }

  async function handleDelete(cat: Category) {
    if (!activeEconomy) return;
    if (!confirm(`¿Eliminar "${cat.name}"? Si tiene movimientos, se desactivará en vez de borrarse.`)) return;
    await categoryApi.remove(activeEconomy.id, cat.id);
    load();
  }

  if (!activeEconomy) return <p>Cargando...</p>;

  if (detail) {
    return (
      <div className="category-detail">
        <button className="back-link" onClick={() => setDetail(null)}>
          ← Volver a categorías
        </button>
        <h1>{detail.name}</h1>
        <p className="summary-card" style={{ display: 'inline-block' }}>
          <span className="label">Total este mes</span>
          <span className="value">{detailData ? formatMoney(detailData.total) : '...'}</span>
        </p>
        <h2>Movimientos</h2>
        {!detailData || detailData.transactions.length === 0 ? (
          <p className="empty">Sin movimientos en esta categoría.</p>
        ) : (
          <ul className="transaction-list full">
            {detailData.transactions.map((t) => (
              <li key={t.id}>
                <div>
                  <strong>{new Date(t.transaction_date).toLocaleDateString('es-ES')}</strong>
                  <span className="muted">{t.description || '—'}</span>
                </div>
                <span>{formatMoney(Number(t.amount))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const expenseCats = categories.filter((c) => c.type === 'expense');
  const incomeCats = categories.filter((c) => c.type === 'income');

  return (
    <div className="categories-page">
      <h1>Categorías</h1>

      <form className="inline-form" onSubmit={handleCreate}>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nueva categoría" />
        <select value={newType} onChange={(e) => setNewType(e.target.value as 'expense' | 'income')}>
          <option value="expense">Gasto</option>
          <option value="income">Ingreso</option>
        </select>
        <button type="submit">Añadir</button>
      </form>

      <h2>Gastos</h2>
      <ul className="category-list">
        {expenseCats.map((c) => (
          <li key={c.id} className={!c.is_active ? 'inactive' : ''}>
            <span className="dot" style={{ backgroundColor: c.color }} />
            <button className="category-name" onClick={() => openDetail(c)}>
              {c.name}
            </button>
            <button className="icon-btn" onClick={() => handleToggleActive(c)} title={c.is_active ? 'Desactivar' : 'Activar'}>
              {c.is_active ? '👁' : '🚫'}
            </button>
            <button className="icon-btn" onClick={() => handleDelete(c)} title="Eliminar">
              ✕
            </button>
          </li>
        ))}
      </ul>

      <h2>Ingresos</h2>
      <ul className="category-list">
        {incomeCats.map((c) => (
          <li key={c.id} className={!c.is_active ? 'inactive' : ''}>
            <span className="dot" style={{ backgroundColor: c.color }} />
            <button className="category-name" onClick={() => openDetail(c)}>
              {c.name}
            </button>
            <button className="icon-btn" onClick={() => handleToggleActive(c)} title={c.is_active ? 'Desactivar' : 'Activar'}>
              {c.is_active ? '👁' : '🚫'}
            </button>
            <button className="icon-btn" onClick={() => handleDelete(c)} title="Eliminar">
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
