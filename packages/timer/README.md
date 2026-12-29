# Пакет Timer

## Назначение

Учёт времени, Pomodoro и пользовательских занятий с историей и статистикой.

## Дерево

```text
packages/timer/
├── README.md
├── manifest.json                 # Метаданные, разрешения, виджеты и pageLayout
├── package.json                  # React entry, widgetEntry, runtimeEntry
├── index.tsx                     # Экспорт TimerPage, TimerWidget, данных и backup API
├── data.ts                       # TimerActivity, TimerSession, TimerData, getData/saveData
├── backup.ts                     # Версионированный export/import/clear
├── widgets.json                  # Описания виджетов времени и сессий
├── data/schema.json              # Схема локальных записей
├── global.css                    # Дополнительные scoped стили пакета
├── runtime/index.js              # Изолированный runtime для ZIP-формата
├── services/server.ts            # Серверная интеграция
├── services/timerStorage.ts      # Адаптер хранения
└── components/
    ├── TimerPage.tsx             # Таймер, Pomodoro, занятия, история, статистика
    ├── TimerModule.tsx            # Компонент модуля
    ├── TimerWidget.tsx            # Компонент виджетов
```

## Функции и модели

- `TimerActivity` — пользовательское занятие с названием, иконкой и цветом.
- `TimerSession` — завершённая сессия времени.
- `TimerData` — список занятий и сессий.
- `getData()` — читает локальные данные; `saveData(data)` — сохраняет их.
- `exportData()` — создаёт версионированную резервную копию.
- `importData(backup)` — проверяет и восстанавливает данные.
- `clearData()` — полный сброс данных Timer.
- `TimerPage` — режимы свободного таймера и Pomodoro, управление занятиями, статистика и история.
- `TimerWidget` — визуализация показателей таймера на Dashboard.
