# Пакет Sport

## Назначение

Учёт тренировок, дистанции, продолжительности и статистики. Поддерживает встроенные и пользовательские виды активности и тренировок.

## Дерево

```text
packages/sport/
├── README.md
├── manifest.json                 # Метаданные, storage permission, виджеты, pageLayout
├── package.json                  # React entry, widgetEntry, runtimeEntry
├── index.tsx                     # Публичный entry и backup API
├── data.ts                       # Модели активности, типа тренировки и тренировки
├── backup.ts                     # Экспорт/импорт/сброс
├── widgets.json                  # Виджеты тренировок, дистанции и времени
├── data/schema.json              # Схема хранилища
├── global.css                    # Scoped стили Sport
├── runtime/index.js              # ZIP runtime
├── services/server.ts            # Серверный API
├── services/sportStorage.ts      # Локальное хранилище
└── components/
    ├── SportPage.tsx             # Основная страница и вкладки
    ├── SportModule.tsx            # Обёртка пакета
    └── SportWidget.tsx            # Виджеты Sport
```

## Функции и модели

- `SportActivityType` — тип активности (бег, велосипед, гребля и пользовательские виды).
- `SportWorkoutType` — тип тренировки (силовая, пилатес и пользовательские виды).
- `SportWorkout` — отдельная запись тренировки с датой, дистанцией и длительностью.
- `SportData` / `SportBackupData` — данные пакета и версия резервной копии.
- `getData()` / `saveData(data)` — чтение и сохранение.
- `exportData()` / `importData(backup)` / `clearData()` — резервное копирование и сброс.
- `SportPage` — управление тренировками, типами, историей и статистикой.
- `SportWidget` — показатели активности для Dashboard.
- `sportStorage.ts` — локальный адаптер; `server.ts` — серверная интеграция.
