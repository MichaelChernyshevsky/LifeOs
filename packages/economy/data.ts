export type FinanceDirection = "income" | "expense";
export type PaymentFrequency = "weekly" | "monthly" | "yearly";

export type FinanceCategory = {
  id: string;
  name: string;
  icon: string;
  color: string;
  direction: FinanceDirection | "both";
  createdAt: number;
};

export type FinanceTransaction = {
  id: string;
  direction: FinanceDirection;
  amount: number;
  date: string; // YYYY-MM-DD
  categoryId: string;
  description: string;
  permanentPayment?: boolean;
  paymentFrequency?: PaymentFrequency;
  /** Linked vehicle when this expense records fuel or transport costs. */
  transportVehicleId?: string;
  createdAt: number;
  updatedAt: number;
};

export type SavingsRecord = { id: string; date: string; title: string; weeklySpend: number; createdAt: number };
export type EconomyData = {
  transactions: FinanceTransaction[];
  categories: FinanceCategory[];
  savings: SavingsRecord[];
};

export const DEFAULT_CATEGORIES: FinanceCategory[] = [
  { id: "salary", name: "Зарплата", icon: "💼", color: "#16A34A", direction: "income", createdAt: 0 },
  { id: "other-income", name: "Прочие доходы", icon: "＋", color: "#22C55E", direction: "income", createdAt: 0 },
  { id: "shop", name: "Магазин", icon: "🛒", color: "#F59E0B", direction: "expense", createdAt: 0 },
  { id: "payments", name: "Платежи", icon: "🧾", color: "#3B82F6", direction: "expense", createdAt: 0 },
  { id: "transport", name: "Транспорт", icon: "🚕", color: "#8B5CF6", direction: "expense", createdAt: 0 },
  { id: "fuel", name: "Бензин", icon: "⛽", color: "#D97706", direction: "expense", createdAt: 0 },
  { id: "health", name: "Здоровье", icon: "＋", color: "#EC4899", direction: "expense", createdAt: 0 },
  { id: "other-expense", name: "Прочие расходы", icon: "•••", color: "#64748B", direction: "expense", createdAt: 0 }
];
