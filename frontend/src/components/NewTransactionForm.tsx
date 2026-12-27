import { useEffect, useState, type FormEvent } from 'react';
import { categoryApi, transactionApi } from '../api/resources';
import type { Account, Category } from '../api/types';

interface Props {
  economyId: number;
  accounts: Account[];
  onCreated: () => void;
  onClose: () => void;
}

type Kind = 'expense' | 'income' | 'transfer';

export default function NewTransactionForm({ economyId, accounts, onCreated, onClose }: Props) {
  const [kind, setKind] = useState<Kind>('expense');
  const [categories, setCategories] = useState<Category[]>([]);
  const [accountId, setAccountId] = useState<number | ''>('');
  const [transferToAccountId, setTransferToAccountId] = useState<number | ''>('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (kind === 'transfer') return;
    categoryApi.list(economyId, kind).then((list) => {
      setCategories(list.filter((c) => c.is_active));
      setCategoryId('');
    });
  }, [economyId, kind]);

  useEffect(() => {
    if (accounts.length > 0 && accountId === '') setAccountId(accounts[0].account_id);
  }, [accounts, accountId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (accountId === '') return;
    setLoading(true);
    try {
      await transactionApi.create(economyId, {
        accountId: Number(accountId),
        type: kind,
        amount: Number(amount),
        categoryId: kind !== 'transfer' ? Number(categoryId) : undefined,
        transferToAccountId: kind === 'transfer' ? Number(transferToAccountId) : undefined,
        source: kind === 'income' && source ? source : undefined,
        description: description || undefined,
        transactionDate: date,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el movimiento');
    } finally {
      setLoading(false);
    }
  }

  const otherAccounts = accounts.filter((a) => a.account_id !== accountId);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>Nuevo movimiento</h2>
        {error && <div className="error-banner">{error}</div>}

        <div className="kind-tabs">
          <button type="button" className={kind === 'expense' ? 'active' : ''} onClick={() => setKind('expense')}>
            Gasto
          </button>
          <button type="button" className={kind === 'income' ? 'active' : ''} onClick={() => setKind('income')}>
            Ingreso
          </button>
          <button type="button" className={kind === 'transfer' ? 'active' : ''} onClick={() => setKind('transfer')}>
            Transferencia
          </button>
        </div>

        <label>
          Importe (€)
          <input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>

        <label>
          {kind === 'transfer' ? 'Desde la cuenta' : 'Cuenta'}
          <select value={accountId} onChange={(e) => setAccountId(Number(e.target.value))}>
            {accounts.map((a) => (
              <option key={a.account_id} value={a.account_id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        {kind === 'transfer' ? (
          <label>
            Hacia la cuenta
            <select value={transferToAccountId} onChange={(e) => setTransferToAccountId(Number(e.target.value))} required>
              <option value="">Selecciona...</option>
              {otherAccounts.map((a) => (
                <option key={a.account_id} value={a.account_id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            Categoría
            <select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))} required>
              <option value="">Selecciona...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {kind === 'income' && (
          <label>
            Procedencia (opcional)
            <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Nómina, Wallapop..." />
          </label>
        )}

        <label>
          Fecha
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>

        <label>
          Descripción (opcional)
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>

        <div className="modal-actions">
          <button type="button" onClick={onClose} className="secondary">
            Cancelar
          </button>
          <button type="submit" disabled={loading}>
            {loading ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
