import {
  DEFAULT_CATEGORIES,
  type EconomyData,
  type FinanceCategory,
  type FinanceTransaction,
  type SavingsRecord
} from "../data";

const STORAGE_KEY = "lifeos:economy:data:v1";
export const ECONOMY_UPDATED_EVENT = "lifeos:economy-updated";

function cloneDefaults(): EconomyData {
  return { transactions: [], categories: DEFAULT_CATEGORIES.map((item) => ({ ...item })), savings: [] };
}

function normalize(value: unknown): EconomyData {
  if (!value || typeof value !== "object") return cloneDefaults();
  const data = value as Partial<EconomyData>;
  return {
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
    categories: Array.isArray(data.categories) ? [...data.categories, ...cloneDefaults().categories.filter((item) => !data.categories!.some((saved) => saved.id === item.id))] : cloneDefaults().categories,
    savings: Array.isArray(data.savings) ? data.savings : []
  };
}

export function getEconomyData(): EconomyData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw)) : cloneDefaults();
  } catch {
    return cloneDefaults();
  }
}

export function saveEconomyData(data: EconomyData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new CustomEvent(ECONOMY_UPDATED_EVENT));
}

export function saveTransaction(transaction: FinanceTransaction): void {
  const data = getEconomyData();
  const index = data.transactions.findIndex((item) => item.id === transaction.id);
  if (index >= 0) data.transactions[index] = transaction;
  else data.transactions.unshift(transaction);
  saveEconomyData(data);
}

export function deleteTransaction(id: string): void {
  const data = getEconomyData();
  data.transactions = data.transactions.filter((item) => item.id !== id);
  saveEconomyData(data);
}

export function saveSavingsRecord(record: SavingsRecord): void {
  const data = getEconomyData();
  const index = data.savings.findIndex((item) => item.id === record.id);
  if (index >= 0) data.savings[index] = record;
  else data.savings.unshift(record);
  saveEconomyData(data);
}
export function deleteSavingsRecord(id: string): void {
  const data = getEconomyData();
  saveEconomyData({ ...data, savings: data.savings.filter((item) => item.id !== id) });
}
export function saveCategory(category: FinanceCategory): void {
  const data = getEconomyData();
  const index = data.categories.findIndex((item) => item.id === category.id);
  if (index >= 0) data.categories[index] = category;
  else data.categories.push(category);
  saveEconomyData(data);
}

export function deleteCategory(id: string): void {
  const data = getEconomyData();
  const dataWithoutCategory = {
    ...getEconomyData(),
    categories: getEconomyData().categories.filter((item) => item.id !== id)
  };
  // Transactions remain intact; uncategorized records can still be edited.
  saveEconomyData(dataWithoutCategory);
}

export function exportEconomyData(): EconomyData {
  return getEconomyData();
}

export function importEconomyData(value: unknown): void {
  const data = normalize(value);
  saveEconomyData(data);
}

export function resetEconomyData(): void {
  saveEconomyData(cloneDefaults());
}
