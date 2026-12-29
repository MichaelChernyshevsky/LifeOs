import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import "./economy.css";
import {
  type FinanceCategory,
  type FinanceDirection,
  type FinanceTransaction,
  type PaymentFrequency,
  type SavingsRecord
} from "../data";
import {
  deleteCategory, deleteTransaction, ECONOMY_UPDATED_EVENT,
  getEconomyData, saveCategory, saveTransaction, saveSavingsRecord, deleteSavingsRecord
} from "../services/economyStorage";

type Tab = "overview" | "transactions" | "recurring" | "categories" | "savings";
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; };
const money = (value: number) => new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2
}).format(value);
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export function EconomyPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [revision, setRevision] = useState(0);
  const [directionFilter, setDirectionFilter] = useState<"all" | FinanceDirection>("all");
  const [period, setPeriod] = useState("month");
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FinanceTransaction | null>(null);
  const [editingCategory, setEditingCategory] = useState<FinanceCategory | null>(null);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingSaving, setEditingSaving] = useState<SavingsRecord | null>(null);
  const [showSavingForm, setShowSavingForm] = useState(false);

  const data = useMemo(() => getEconomyData(), [revision]);
  useEffect(() => {
    const update = () => setRevision((value) => value + 1);
    window.addEventListener(ECONOMY_UPDATED_EVENT, update);
    return () => window.removeEventListener(ECONOMY_UPDATED_EVENT, update);
  }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    return data.transactions.filter((item) => {
      if (directionFilter !== "all" && item.direction !== directionFilter) return false;
      const date = new Date(`${item.date}T12:00:00`);
      if (period === "month") return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      if (period === "year") return date.getFullYear() === now.getFullYear();
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [data, directionFilter, period]);

  const income = filtered.filter((item) => item.direction === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = filtered.filter((item) => item.direction === "expense").reduce((sum, item) => sum + item.amount, 0);
  const balance = income - expenses;
  const previousPeriodTransactions = useMemo(() => {
    const now = new Date();
    if (period === "month") {
      const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prefix = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
      return data.transactions.filter(item => item.date.startsWith(prefix));
    }
    if (period === "year") return data.transactions.filter(item => new Date(`${item.date}T12:00:00`).getFullYear() === now.getFullYear() - 1);
    return [];
  }, [data.transactions, period]);
  const previousIncome = previousPeriodTransactions.filter(item => item.direction === "income").reduce((sum, item) => sum + item.amount, 0);
  const previousExpenses = previousPeriodTransactions.filter(item => item.direction === "expense").reduce((sum, item) => sum + item.amount, 0);
  const categoryById = new Map(data.categories.map((item) => [item.id, item]));
  const transportVehicles = (() => {
    try {
      const stored = JSON.parse(localStorage.getItem("lifeos:transport:data:v1") || "null");
      return Array.isArray(stored?.vehicles) ? stored.vehicles as Array<{id:string;title:string;plate?:string}> : [];
    } catch { return []; }
  })();
  const selectedCategory = data.categories.find((item) => item.id === editingTransaction?.categoryId);
  const isFuelExpense = Boolean(editingTransaction && editingTransaction.direction === "expense" && (editingTransaction.categoryId === "fuel" || /бензин|топлив|заправ/i.test(`${selectedCategory?.name || ""} ${editingTransaction.description || ""}`)));

  function openNewTransaction(direction: FinanceDirection = "expense") {
    setEditingTransaction({
      id: uid(), direction, amount: 0, date: today(),
      categoryId: data.categories.find((item) => item.direction === direction || item.direction === "both")?.id || "",
      transportVehicleId: undefined, description: "", permanentPayment: false, paymentFrequency: "monthly", createdAt: Date.now(), updatedAt: Date.now()
    });
    setShowTransactionForm(true);
  }

  function saveTransactionForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingTransaction || editingTransaction.amount <= 0) return;
    saveTransaction({ ...editingTransaction, updatedAt: Date.now() });
    setShowTransactionForm(false);
    setEditingTransaction(null);
  }

  function saveSavingForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingSaving?.title.trim() || editingSaving.weeklySpend < 0) return;
    saveSavingsRecord({ ...editingSaving, title: editingSaving.title.trim() });
    setShowSavingForm(false); setEditingSaving(null);
  }

  function saveCategoryForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingCategory?.name.trim()) return;
    saveCategory(editingCategory);
    setShowCategoryForm(false);
    setEditingCategory(null);
  }


  return (
    <div className="dashboard economy-page">
      <div className="page-heading">
        <div>
          <h1>Экономика</h1>
          <p>Доходы, расходы и финансовая картина.</p>
        </div>
      </div>

      <nav className="economy-tabs" aria-label="Разделы экономики">
        <button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Обзор</button>
        <button className={tab === "transactions" ? "active" : ""} onClick={() => setTab("transactions")}>Операции</button>
        <button className={tab === "recurring" ? "active" : ""} onClick={() => setTab("recurring")}>Постоянные платежи</button>
        <button className={tab === "categories" ? "active" : ""} onClick={() => setTab("categories")}>Категории и типы</button>
        <button className={tab === "savings" ? "active" : ""} onClick={() => setTab("savings")}>Сэкономленные</button>
      </nav>

      {tab === "overview" && <>
        <div className="economy-toolbar">
          <div className="economy-period-control">
            <span className="economy-overline">ПЕРИОД</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="month">Этот месяц</option><option value="year">Этот год</option><option value="all">За всё время</option></select>
          </div>
          <div className="economy-quick-actions">
            <button className="primary-button economy-action-income" onClick={() => openNewTransaction("income")}>＋ Добавить доход</button>
            <button className="secondary-button economy-action-expense" onClick={() => openNewTransaction("expense")}>－ Добавить расход</button>
          </div>
        </div>
        <section className="economy-balance-panel">
          <div className="economy-balance-copy">
            <span className="economy-overline">ТЕКУЩИЙ БАЛАНС</span>
            <strong>{money(balance)}</strong>
            <span className="economy-balance-caption">{balance >= 0 ? "Доходы превышают расходы" : "Расходы превышают доходы"}</span>
          </div>
          <div className="economy-balance-orbit"><span>∑</span></div>
          <div className="economy-balance-footer">
            <div><span>Доходы</span><strong className="income-text">↗ {money(income)}</strong></div>
            <div><span>Расходы</span><strong className="expense-text">↘ {money(expenses)}</strong></div>
            <div><span>Операции</span><strong>{filtered.length}</strong></div>
          </div>
        </section>
        <div className="economy-content-grid">
          <section className="economy-section economy-recent-section">
            <div className="economy-section-heading"><div><span className="economy-overline">ИСТОРИЯ</span><h2>Последние операции</h2></div><button className="text-button" onClick={() => setTab("transactions")}>Все операции <span>→</span></button></div>
            <TransactionList items={filtered.slice(0, 6)} categories={categoryById} onEdit={(item) => { setEditingTransaction(item); setShowTransactionForm(true); }} onDelete={deleteTransaction} />
          </section>
          <section className="economy-section economy-breakdown-section">
            <div className="economy-section-heading"><div><span className="economy-overline">РАСХОДЫ</span><h2>По категориям</h2></div></div>
            <CategoryBreakdown transactions={filtered.filter((item) => item.direction === "expense")} categories={data.categories} />
          </section>
        </div>
        <section className="economy-section economy-analytics-section">
          <div className="economy-section-heading"><div><span className="economy-overline">АНАЛИТИКА</span><h2>Динамика расходов за 6 месяцев</h2></div></div>
          <MonthlyTrend transactions={data.transactions} />
          <div className="economy-stat-strip">
            <div><span>Средние расходы в месяц</span><strong>{money(monthlyAverageExpense(data.transactions))}</strong></div>
            <div><span>Средние расходы в день за выбранный период</span><strong>{money(dailyAverageExpense(filtered, period))}</strong></div>
            <div><span>Доля расходов от доходов</span><strong>{income > 0 ? `${Math.round(expenses / income * 100)}%` : "—"}</strong></div>
          </div>
          {period !== "all" && <div className="economy-period-comparison"><h3>Сравнение с предыдущим {period === "month" ? "месяцем" : "годом"}</h3><div><span>Доходы</span><strong>{money(income)} <small>vs {money(previousIncome)}</small></strong><em className={income >= previousIncome ? "income-text" : "expense-text"}>{income >= previousIncome ? "+" : "−"}{money(Math.abs(income - previousIncome))}</em></div><div><span>Расходы</span><strong>{money(expenses)} <small>vs {money(previousExpenses)}</small></strong><em className={expenses <= previousExpenses ? "income-text" : "expense-text"}>{expenses <= previousExpenses ? "−" : "+"}{money(Math.abs(expenses - previousExpenses))}</em></div></div>}
        </section>
      </>}

      {tab === "transactions" && <>
        <div className="economy-toolbar">
          <select value={directionFilter} onChange={(e) => setDirectionFilter(e.target.value as typeof directionFilter)}><option value="all">Все операции</option><option value="income">Доходы</option><option value="expense">Расходы</option></select>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="month">Этот месяц</option><option value="year">Этот год</option><option value="all">За всё время</option></select>
          <button className="primary-button" onClick={() => openNewTransaction()}>＋ Добавить операцию</button>
        </div>
        <TransactionList items={filtered} categories={categoryById} onEdit={(item) => { setEditingTransaction(item); setShowTransactionForm(true); }} onDelete={deleteTransaction} />
      </>}

      {tab === "recurring" && (() => {
        const recurring = data.transactions.filter(item => item.direction === "expense" && item.permanentPayment);
        const monthlyEquivalent = (item: FinanceTransaction) => item.amount * (item.paymentFrequency === "weekly" ? 52 / 12 : item.paymentFrequency === "yearly" ? 1 / 12 : 1);
        const monthlyTotal = recurring.reduce((sum, item) => sum + monthlyEquivalent(item), 0);
        const annualTotal = monthlyTotal * 12;
        return <section className="economy-recurring-section">
          <div className="economy-recurring-stats"><article><span>Постоянных платежей</span><strong>{recurring.length}</strong></article><article><span>В месяц (оценка)</span><strong>{money(monthlyTotal)}</strong></article><article><span>В год (оценка)</span><strong>{money(annualTotal)}</strong></article></div>
          <p className="economy-recurring-note">Суммы пересчитаны в среднемесячный эквивалент по выбранной периодичности. Здесь отображаются операции, отмеченные как постоянные платежи.</p>
          {recurring.length ? <div className="economy-recurring-list">{recurring.sort((a,b)=>b.date.localeCompare(a.date)).map(item => <article key={item.id}><div><strong>{item.description || categoryById.get(item.categoryId)?.name || "Постоянный платёж"}</strong><small>{categoryById.get(item.categoryId)?.name || "Без категории"} · {item.paymentFrequency === "weekly" ? "Еженедельно" : item.paymentFrequency === "yearly" ? "Ежегодно" : "Ежемесячно"} · {new Date(`${item.date}T12:00:00`).toLocaleDateString("ru-RU")}</small></div><b>{money(item.amount)}</b><button className="icon-button" onClick={() => {setEditingTransaction(item);setShowTransactionForm(true);}}>✎</button></article>)}</div> : <div className="economy-empty">Пока нет постоянных платежей. Отметь соответствующие расходы при создании операции.</div>}
        </section>;
      })()}

      {tab === "categories" && <>
        <div className="economy-toolbar"><p>Создавай свои категории, выбирай иконки и цвета.</p><button className="primary-button" onClick={() => { setEditingCategory({ id: uid(), name: "", icon: "✦", color: "#64748B", direction: "both", createdAt: Date.now() }); setShowCategoryForm(true); }}>＋ Добавить категорию</button></div>
        <div className="economy-category-grid">
          {data.categories.map((category) => <article className="economy-category-card" key={category.id}>
            <span className="economy-category-icon" style={{ backgroundColor: `${category.color}20`, color: category.color }}>{category.icon}</span>
            <div className="economy-category-info"><strong>{category.name}</strong><small>{category.direction === "income" ? "Доход" : category.direction === "expense" ? "Расход" : "Доход и расход"}</small></div>
            <button className="icon-button" onClick={() => { setEditingCategory(category); setShowCategoryForm(true); }}>✎</button>
            <button className="icon-button" onClick={() => { if (confirm("Удалить категорию? Операции сохранятся.")) deleteCategory(category.id); }}>×</button>
          </article>)}
        </div>
      </>}

      {tab === "savings" && <section className="economy-savings-section">
        <div className="economy-toolbar"><p>Отслеживай, сколько удалось не потратить после отказа от привычных покупок.</p><button className="primary-button" onClick={() => { setEditingSaving({ id: uid(), date: today(), title: "", weeklySpend: 0, createdAt: Date.now() }); setShowSavingForm(true); }}>＋ Добавить отказ</button></div>
        {data.savings.length ? <div className="economy-savings-grid">{data.savings.map(record => {
          const elapsedDays = savingsElapsedDays(record.date);
          const saved = record.weeklySpend / 7 * elapsedDays;
          return <article className="economy-saving-card" key={record.id}>
            <div className="economy-saving-heading"><span>СЭКОНОМЛЕНО</span><button className="icon-button" onClick={() => { if (confirm("Удалить эту запись?")) deleteSavingsRecord(record.id); }}>×</button></div>
            <h3>{record.title}</h3><div className="economy-saving-total">{money(saved)}</div>
            <div className="economy-saving-metrics"><div><span>Дней без покупки</span><strong>{elapsedDays}</strong></div><div><span>Обычно в неделю</span><strong>{money(record.weeklySpend)}</strong></div></div>
            <small>Дата отказа: {new Date(`${record.date}T12:00:00`).toLocaleDateString("ru-RU")}</small>
          </article>;
        })}</div> : <div className="economy-empty">Пока нет записей. Добавь первую привычную трату, от которой отказался.</div>}
      </section>}

      {showSavingForm && editingSaving && <div className="economy-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setShowSavingForm(false); setEditingSaving(null); } }}>
        <form className="economy-modal" onSubmit={saveSavingForm}>
          <div className="economy-modal-heading"><h2>Новая экономия</h2><button type="button" className="icon-button" onClick={() => setShowSavingForm(false)}>×</button></div>
          <label>Дата отказа<input type="date" required value={editingSaving.date} onChange={e => setEditingSaving({...editingSaving,date:e.target.value})}/></label>
          <label>От чего отказался<input required value={editingSaving.title} onChange={e => setEditingSaving({...editingSaving,title:e.target.value})} placeholder="Например, кофе навынос"/></label>
          <label>Сколько обычно тратил в неделю<input type="number" min="0" step="0.01" required value={editingSaving.weeklySpend || ""} onChange={e => setEditingSaving({...editingSaving,weeklySpend:Number(e.target.value)})} placeholder="0,00"/></label>
          <div className="economy-modal-actions"><button type="button" className="secondary-button" onClick={() => setShowSavingForm(false)}>Отмена</button><button className="primary-button" type="submit">Сохранить</button></div>
        </form>
      </div>}

      {showTransactionForm && editingTransaction && <div className="economy-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setShowTransactionForm(false); setEditingTransaction(null); } }}>
        <form className="economy-modal" onSubmit={saveTransactionForm}>
          <div className="economy-modal-heading"><h2>{data.transactions.some((item) => item.id === editingTransaction.id) ? "Изменить операцию" : "Новая операция"}</h2><button type="button" className="icon-button" onClick={() => setShowTransactionForm(false)}>×</button></div>
          <label>Тип операции<select value={editingTransaction.direction} onChange={(e) => setEditingTransaction({ ...editingTransaction, direction: e.target.value as FinanceDirection, categoryId: "", permanentPayment: e.target.value === "expense" ? editingTransaction.permanentPayment : false })}><option value="expense">Расход</option><option value="income">Доход</option></select></label>
          <label>Сумма<input type="number" min="0.01" step="0.01" required value={editingTransaction.amount || ""} onChange={(e) => setEditingTransaction({ ...editingTransaction, amount: Number(e.target.value) })} placeholder="0,00" /></label>
          <label>Дата<input type="date" required value={editingTransaction.date} onChange={(e) => setEditingTransaction({ ...editingTransaction, date: e.target.value })} /></label>
          <label>Категория<select value={editingTransaction.categoryId} onChange={(e) => setEditingTransaction({ ...editingTransaction, categoryId: e.target.value })} required><option value="">Выбери категорию</option>{data.categories.filter((item) => item.direction === editingTransaction.direction || item.direction === "both").map((item) => <option key={item.id} value={item.id}>{item.icon} {item.name}</option>)}</select></label>
          <label>Описание<input value={editingTransaction.description} onChange={(e) => setEditingTransaction({ ...editingTransaction, description: e.target.value })} placeholder="Например, продукты на неделю" /></label>
          {isFuelExpense && <label>Связать заправку с транспортом<select value={editingTransaction.transportVehicleId || ""} onChange={e => setEditingTransaction({ ...editingTransaction, transportVehicleId: e.target.value || undefined })}><option value="">Не связывать</option>{transportVehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.title}{vehicle.plate ? ` · ${vehicle.plate}` : ""}</option>)}</select>{transportVehicles.length === 0 && <small>Сначала добавь транспорт в расширении «Транспорт».</small>}</label>}
          {editingTransaction.direction === "expense" && <label className="economy-checkbox-field"><input type="checkbox" checked={editingTransaction.permanentPayment === true} onChange={e => setEditingTransaction({ ...editingTransaction, permanentPayment: e.target.checked, paymentFrequency: editingTransaction.paymentFrequency || "monthly" })}/> <span><b>Постоянный платёж</b><small>Учитывать отдельно в статистике регулярных расходов</small></span></label>}
          {editingTransaction.direction === "expense" && editingTransaction.permanentPayment && <label>Периодичность<select value={editingTransaction.paymentFrequency || "monthly"} onChange={e => setEditingTransaction({ ...editingTransaction, paymentFrequency: e.target.value as PaymentFrequency })}><option value="weekly">Еженедельно</option><option value="monthly">Ежемесячно</option><option value="yearly">Ежегодно</option></select></label>}
          <div className="economy-modal-actions"><button type="button" className="secondary-button" onClick={() => setShowTransactionForm(false)}>Отмена</button><button className="primary-button" type="submit">Сохранить</button></div>
        </form>
      </div>}

      {showCategoryForm && editingCategory && <div className="economy-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowCategoryForm(false); }}>
        <form className="economy-modal" onSubmit={saveCategoryForm}>
          <div className="economy-modal-heading"><h2>Категория</h2><button type="button" className="icon-button" onClick={() => setShowCategoryForm(false)}>×</button></div>
          <label>Название<input required value={editingCategory.name} onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })} placeholder="Например, Кафе" /></label>
          <label>Назначение<select value={editingCategory.direction} onChange={(e) => setEditingCategory({ ...editingCategory, direction: e.target.value as FinanceCategory["direction"] })}><option value="both">Доход и расход</option><option value="income">Доход</option><option value="expense">Расход</option></select></label>
          <label>Иконка<input maxLength={4} value={editingCategory.icon} onChange={(e) => setEditingCategory({ ...editingCategory, icon: e.target.value })} placeholder="🛒" /></label>
          <label>Цвет<input type="color" value={editingCategory.color} onChange={(e) => setEditingCategory({ ...editingCategory, color: e.target.value })} /></label>
          <div className="economy-modal-actions"><button type="button" className="secondary-button" onClick={() => setShowCategoryForm(false)}>Отмена</button><button className="primary-button" type="submit">Сохранить</button></div>
        </form>
      </div>}
    </div>
  );
}

function savingsElapsedDays(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return 0;
  const start = Date.UTC(year, month - 1, day);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (!Number.isFinite(start) || start > todayUtc) return 0;
  return Math.max(0, Math.floor((todayUtc - start) / 86400000));
}
function monthlyAverageExpense(items: FinanceTransaction[]): number {
  const months = new Set(items.filter(item => item.direction === "expense").map(item => item.date.slice(0, 7)));
  const total = items.filter(item => item.direction === "expense").reduce((sum, item) => sum + item.amount, 0);
  return total / Math.max(1, months.size);
}
function dailyAverageExpense(items: FinanceTransaction[], period: string): number {
  const total = items.filter(item => item.direction === "expense").reduce((sum, item) => sum + item.amount, 0);
  const now = new Date();
  const days = period === "month" ? now.getDate() : period === "year" ? Math.max(1, Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86400000) + 1) : Math.max(1, new Set(items.map(item => item.date)).size);
  return total / Math.max(1, days);
}
function MonthlyTrend({ transactions }: { transactions: FinanceTransaction[] }) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const rows = transactions.filter(item => item.date.startsWith(key));
    const income = rows.filter(item => item.direction === "income").reduce((sum, item) => sum + item.amount, 0);
    const expense = rows.filter(item => item.direction === "expense").reduce((sum, item) => sum + item.amount, 0);
    return { label: date.toLocaleDateString("ru-RU", { month: "short" }), income, expense };
  });
  const max = Math.max(1, ...months.flatMap(item => [item.income, item.expense]));
  return <><div className="economy-trend-legend"><span><i className="income"/> Доходы</span><span><i className="expense"/> Расходы</span></div><div className="economy-monthly-trend">{months.map(item => <div key={item.label}><div className="economy-monthly-track"><i className="income" style={{ height: `${Math.max(3, item.income / max * 100)}%` }}/><i className="expense" style={{ height: `${Math.max(3, item.expense / max * 100)}%` }}/></div><strong>{money(item.income - item.expense)}</strong><small>{item.label}</small></div>)}</div></>;
}

function CategoryBreakdown({ transactions, categories }: {
  transactions: FinanceTransaction[];
  categories: FinanceCategory[];
}) {
  const totals = categories.map((category) => ({
    category,
    total: transactions.filter((item) => item.categoryId === category.id).reduce((sum, item) => sum + item.amount, 0)
  })).filter((item) => item.total > 0).sort((a, b) => b.total - a.total).slice(0, 5);
  const maximum = Math.max(1, ...totals.map((item) => item.total));
  if (!totals.length) return <div className="economy-breakdown-empty">Расходы по категориям появятся после первых операций.</div>;
  return <div className="economy-breakdown-list">{totals.map(({ category, total }) =>
    <div className="economy-breakdown-item" key={category.id}>
      <div className="economy-breakdown-top">
        <span className="economy-breakdown-name"><i style={{ background: category.color }}>{category.icon}</i>{category.name}</span>
        <strong>{money(total)}</strong>
      </div>
      <div className="economy-breakdown-track"><span style={{ width: `${(total / maximum) * 100}%`, background: category.color }} /></div>
    </div>
  )}</div>;
}

function TransactionList({ items, categories, onEdit, onDelete }: {
  items: FinanceTransaction[];
  categories: Map<string, FinanceCategory>;
  onEdit: (item: FinanceTransaction) => void;
  onDelete: (id: string) => void;
}) {
  if (!items.length) return <div className="economy-empty">Операций пока нет. Добавь первый доход или расход.</div>;
  return <div className="economy-transaction-list">{items.map((item) => {
    const category = categories.get(item.categoryId);
    return <article className="economy-transaction" key={item.id}>
      <span className="economy-category-icon" style={{ backgroundColor: `${category?.color || "#64748B"}20`, color: category?.color || "#64748B" }}>{category?.icon || "?"}</span>
      <div className="economy-transaction-main"><strong>{category?.name || "Без категории"}</strong><span>{item.description || "Без описания"}</span></div><time className="economy-transaction-date">{new Date(`${item.date}T12:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}</time>
      <strong className={item.direction === "income" ? "income-text" : "expense-text"}>{item.direction === "income" ? "+" : "−"}{money(item.amount)}</strong>
      <button className="icon-button" onClick={() => onEdit(item)}>✎</button>
      <button className="icon-button" onClick={() => { if (confirm("Удалить операцию?")) onDelete(item.id); }}>×</button>
    </article>;
  })}</div>;
}

export default EconomyPage;
