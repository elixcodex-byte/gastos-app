import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEconomy } from '../context/EconomyContext';

export function RequireAuth() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function RequireEconomy() {
  const { activeEconomy, loading } = useEconomy();
  if (loading) return <p className="center-loading">Cargando...</p>;
  if (!activeEconomy) return <Navigate to="/setup" replace />;
  return <Outlet />;
}
