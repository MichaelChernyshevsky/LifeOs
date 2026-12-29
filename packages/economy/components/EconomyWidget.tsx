import { useEffect, useMemo, useState } from "react";
import { getEconomyData, ECONOMY_UPDATED_EVENT } from "../services/economyStorage";
import type { FinanceDirection } from "../data";

type Props = { widgetId?: string; id?: string };

const money = (value: number) => new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2
}).format(value);

export function EconomyWidget({ widgetId, id }: Props) {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const update = () => setRevision((value) => value + 1);
    window.addEventListener(ECONOMY_UPDATED_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(ECONOMY_UPDATED_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  const data = useMemo(() => getEconomyData(), [revision]);
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const month = data.transactions.filter((item) => item.date.startsWith(prefix));
  const sum = (direction: FinanceDirection) => month.filter((item) => item.direction === direction).reduce((total, item) => total + item.amount, 0);
  const income = sum("income");
  const expenses = sum("expense");
  const selected = widgetId || id || "economy.balance-month";
  const title = selected.endsWith("income-month") ? "Доходы за месяц" : selected.endsWith("expenses-month") ? "Расходы за месяц" : "Баланс за месяц";
  const value = selected.endsWith("income-month") ? income : selected.endsWith("expenses-month") ? expenses : income - expenses;
  return (
    <div className="economy-widget-content">
      <div className="widget-title">{title}</div>
      <div className="widget-value">{money(value)}</div>
      <div className="widget-description">Текущий месяц</div>
    </div>
  );
}

export default EconomyWidget;
