import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { economyApi } from '../api/resources';
import type { Economy } from '../api/types';
import { useAuth } from './AuthContext';

interface EconomyContextValue {
  economies: Economy[];
  activeEconomy: Economy | null;
  setActiveEconomyId: (id: number) => void;
  refresh: () => Promise<void>;
  loading: boolean;
}

const EconomyContext = createContext<EconomyContextValue | null>(null);
const STORAGE_KEY = 'activeEconomyId';

export function EconomyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [economies, setEconomies] = useState<Economy[]>([]);
  const [activeId, setActiveId] = useState<number | null>(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? Number(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  async function refresh() {
    if (!user) {
      setEconomies([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await economyApi.list();
      setEconomies(list);
      if (!activeId && list.length > 0) {
        setActiveEconomyId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  function setActiveEconomyId(id: number) {
    setActiveId(id);
    localStorage.setItem(STORAGE_KEY, String(id));
  }

  const activeEconomy = economies.find((e) => e.id === activeId) || null;

  return (
    <EconomyContext.Provider value={{ economies, activeEconomy, setActiveEconomyId, refresh, loading }}>
      {children}
    </EconomyContext.Provider>
  );
}

export function useEconomy() {
  const ctx = useContext(EconomyContext);
  if (!ctx) throw new Error('useEconomy debe usarse dentro de EconomyProvider');
  return ctx;
}
