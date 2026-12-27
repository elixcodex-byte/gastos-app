import { apiFetch } from './client';
import type {
  Account,
  Category,
  CategoryBreakdownItem,
  Economy,
  Member,
  MonthlyBalance,
  Transaction,
  User,
} from './types';

// --- auth ---
export const authApi = {
  register: (email: string, password: string, name: string) =>
    apiFetch<{ user: User; accessToken: string; refreshToken: string }>('/api/auth/register', {
      method: 'POST',
      body: { email, password, name },
    }),
  login: (email: string, password: string) =>
    apiFetch<{ user: User; accessToken: string; refreshToken: string }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
};

// --- economies ---
export const economyApi = {
  list: () => apiFetch<Economy[]>('/api/economies'),
  create: (name: string, bankInitialBalance: number, cashInitialBalance: number, initialBalanceDate: string) =>
    apiFetch<{ id: number; name: string; joinCode: string }>('/api/economies', {
      method: 'POST',
      body: { name, bankInitialBalance, cashInitialBalance, initialBalanceDate },
    }),
  join: (joinCode: string) =>
    apiFetch<{ id: number; name: string }>('/api/economies/join', {
      method: 'POST',
      body: { joinCode },
    }),
  members: (economyId: number) => apiFetch<Member[]>(`/api/economies/${economyId}/members`),
  balance: (economyId: number, year: number, month: number) =>
    apiFetch<MonthlyBalance>(`/api/economies/${economyId}/balance?year=${year}&month=${month}`),
  categoryBreakdown: (economyId: number, year: number, month: number) =>
    apiFetch<CategoryBreakdownItem[]>(
      `/api/economies/${economyId}/category-breakdown?year=${year}&month=${month}`
    ),
};

// --- categories ---
export const categoryApi = {
  list: (economyId: number, type?: 'expense' | 'income') =>
    apiFetch<Category[]>(`/api/economies/${economyId}/categories${type ? `?type=${type}` : ''}`),
  create: (economyId: number, name: string, type: 'expense' | 'income', color?: string) =>
    apiFetch<Category>(`/api/economies/${economyId}/categories`, {
      method: 'POST',
      body: { name, type, color },
    }),
  update: (economyId: number, categoryId: number, patch: Partial<Pick<Category, 'name' | 'color' | 'is_active'>>) =>
    apiFetch(`/api/economies/${economyId}/categories/${categoryId}`, { method: 'PATCH', body: patch }),
  remove: (economyId: number, categoryId: number) =>
    apiFetch<{ ok: boolean; deactivated: boolean }>(`/api/economies/${economyId}/categories/${categoryId}`, {
      method: 'DELETE',
    }),
  transactions: (economyId: number, categoryId: number, year?: number, month?: number) => {
    const params = new URLSearchParams();
    if (year) params.set('year', String(year));
    if (month) params.set('month', String(month));
    const qs = params.toString();
    return apiFetch<{ total: number; count: number; transactions: Transaction[] }>(
      `/api/economies/${economyId}/categories/${categoryId}/transactions${qs ? `?${qs}` : ''}`
    );
  },
};

// --- transactions ---
export interface TransactionInput {
  accountId: number;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  categoryId?: number;
  transferToAccountId?: number;
  source?: string;
  description?: string;
  transactionDate: string;
}

export const transactionApi = {
  list: (economyId: number, filters: { year?: number; month?: number; categoryId?: number; accountId?: number }) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined) params.set(k, String(v));
    });
    const qs = params.toString();
    return apiFetch<Transaction[]>(`/api/economies/${economyId}/transactions${qs ? `?${qs}` : ''}`);
  },
  create: (economyId: number, input: TransactionInput) =>
    apiFetch<{ id: number }>(`/api/economies/${economyId}/transactions`, { method: 'POST', body: input }),
  remove: (economyId: number, transactionId: number) =>
    apiFetch(`/api/economies/${economyId}/transactions/${transactionId}`, { method: 'DELETE' }),
};

export type { Account };
