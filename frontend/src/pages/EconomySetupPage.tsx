import { useState, type FormEvent } from 'react';
import { economyApi } from '../api/resources';
import { useEconomy } from '../context/EconomyContext';

export default function EconomySetupPage() {
  const { refresh, setActiveEconomyId } = useEconomy();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [bankInitial, setBankInitial] = useState('0');
  const [cashInitial, setCashInitial] = useState('0');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await economyApi.create(name, Number(bankInitial), Number(cashInitial), date);
      await refresh();
      setActiveEconomyId(result.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear la economía');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await economyApi.join(joinCode.trim().toUpperCase());
      await refresh();
      setActiveEconomyId(result.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al unirse a la economía');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Mi economía</h1>
        <div className="tabs">
          <button className={mode === 'create' ? 'tab active' : 'tab'} onClick={() => setMode('create')}>
            Crear nueva
          </button>
          <button className={mode === 'join' ? 'tab active' : 'tab'} onClick={() => setMode('join')}>
            Unirme con código
          </button>
        </div>
        {error && <div className="error-banner">{error}</div>}

        {mode === 'create' ? (
          <form onSubmit={handleCreate}>
            <label>
              Nombre de la economía
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Casa, Pareja..." required />
            </label>
            <label>
              Saldo actual en banco (€)
              <input type="number" step="0.01" value={bankInitial} onChange={(e) => setBankInitial(e.target.value)} />
            </label>
            <label>
              Saldo actual en efectivo (€)
              <input type="number" step="0.01" value={cashInitial} onChange={(e) => setCashInitial(e.target.value)} />
            </label>
            <label>
              Fecha de ese saldo
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? 'Creando...' : 'Crear economía'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin}>
            <label>
              Código de invitación
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Ej: K7P2QX"
                required
              />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? 'Uniéndome...' : 'Unirme'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
