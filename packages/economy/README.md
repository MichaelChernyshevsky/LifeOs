# Пакет Economy

## Назначение

Личный учёт доходов и расходов, категорий, баланса и финансовой статистики.

## Дерево

```text
packages/economy/
├── README.md
├── manifest.json                 # Метаданные, виджеты и pageLayout
├── package.json                  # React entry, widgetEntry, runtimeEntry
├── index.tsx                     # Публичный entry
├── data.ts                       # FinanceDirection, FinanceCategory, FinanceTransaction, EconomyData
├── backup.ts                     # Версионированный export/import/clear
├── widgets.json                  # Виджеты баланса, доходов и расходов
├── data/schema.json              # Схема хранения
├── runtime/index.js              # ZIP runtime
├── services/economyStorage.ts    # CRUD и события обновления данных
├── services/server.ts            # Серверная интеграция
└── components/
    ├── EconomyPage.tsx           # Обзор, операции, категории, формы и статистика
    ├── EconomyModule.tsx          # Компонент модуля
    ├── EconomyWidget.tsx         # Компоненты виджетов
    └── economy.css               # Scoped стили Economy
```

## Функции и модели

- `FinanceDirection` — доход или расход.
- `FinanceCategory` — категория финансовой операции.
- `FinanceTransaction` — сумма, дата, направление, категория, описание и необязательные параметры постоянного платежа с периодичностью.
- `EconomyData` — набор категорий и операций.
- `economyStorage.ts` предоставляет чтение данных и CRUD для категорий/операций, отправляет событие обновления.
- `exportData()` / `importData(value)` / `clearData()` — backup API.
- `EconomyPage` — обзор баланса, фильтрация по периоду, операции, категории, сэкономленные средства и отдельная статистика постоянных платежей.
- `EconomyWidget` — показатели экономики на Dashboard.
