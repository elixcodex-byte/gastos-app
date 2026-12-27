export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Economy {
  id: number;
  name: string;
  join_code: string;
  role: 'owner' | 'member';
}

export interface Member {
  id: number;
  name: string;
  email: string;
  role: 'owner' | 'member';
}

export interface Category {
  id: number;
  name: string;
  type: 'expense' | 'income';
  color: string;
  is_active: boolean;
}

export interface Account {
  account_id: number;
  name: string;
  type: 'bank' | 'cash';
  initial_balance: number;
  balance: number;
}

export interface Transaction {
  id: number;
  account_id: number;
  category_id: number | null;
  created_by_user_id: number | null;
  amount: number;
  type: 'expense' | 'income' | 'transfer';
  transfer_to_account_id: number | null;
  source: string | null;
  description: string | null;
  transaction_date: string;
  category_name?: string;
  account_name?: string;
}

export interface MonthlyBalance {
  year: number;
  month: number;
  startingAmount: number;
  endingAmount: number;
  ingresos: number;
  gastos: number;
  ahorro: number;
  accounts: Account[];
}

export interface CategoryBreakdownItem {
  id: number;
  name: string;
  color: string;
  total: number;
}
