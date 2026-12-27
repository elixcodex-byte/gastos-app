import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEconomy } from '../context/EconomyContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const { activeEconomy, economies, setActiveEconomyId } = useEconomy();

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">Mi economía</div>
        {economies.length > 1 ? (
          <select
            className="economy-switch"
            value={activeEconomy?.id}
            onChange={(e) => setActiveEconomyId(Number(e.target.value))}
          >
            {economies.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="economy-name">{activeEconomy?.name}</span>
        )}
        <div className="user-menu">
          <span>{user?.name}</span>
          <button onClick={logout}>Salir</button>
        </div>
      </header>

      <nav className="bottom-nav">
        <NavLink to="/" end>
          Resumen
        </NavLink>
        <NavLink to="/transactions">Movimientos</NavLink>
        <NavLink to="/categories">Categorías</NavLink>
        <NavLink to="/settings">Ajustes</NavLink>
      </nav>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
