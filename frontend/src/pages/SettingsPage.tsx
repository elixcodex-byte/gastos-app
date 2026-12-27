import { useEffect, useState } from 'react';
import { economyApi } from '../api/resources';
import { useAuth } from '../context/AuthContext';
import { useEconomy } from '../context/EconomyContext';
import type { Member } from '../api/types';

export default function SettingsPage() {
  const { user } = useAuth();
  const { activeEconomy } = useEconomy();
  const [members, setMembers] = useState<Member[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activeEconomy) economyApi.members(activeEconomy.id).then(setMembers);
  }, [activeEconomy]);

  if (!activeEconomy) return <p>Cargando...</p>;

  function copyCode() {
    navigator.clipboard.writeText(activeEconomy!.join_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="settings-page">
      <h1>Ajustes</h1>

      <section className="card">
        <h2>Tu cuenta</h2>
        <p>
          {user?.name} · {user?.email}
        </p>
      </section>

      <section className="card">
        <h2>{activeEconomy.name}</h2>
        <p className="muted">Comparte este código para que alguien se una a esta economía:</p>
        <div className="join-code-box">
          <code>{activeEconomy.join_code}</code>
          <button onClick={copyCode}>{copied ? '¡Copiado!' : 'Copiar'}</button>
        </div>

        <h3>Miembros</h3>
        <ul className="member-list">
          {members.map((m) => (
            <li key={m.id}>
              {m.name} <span className="muted">({m.role === 'owner' ? 'propietario' : 'miembro'})</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
