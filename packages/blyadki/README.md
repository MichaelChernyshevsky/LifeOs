# Пакет Blyadki

## Назначение

Скрытый пакет личной статистики партнёров по месяцам/годам и записей дат событий. В обычном каталоге не отображается, потому что `manifest.json` содержит `secret: true`; находится через поиск в разделе «Расширения». После отключения снова скрывается из обычного каталога.

## Дерево

```text
packages/blyadki/
├── README.md
├── manifest.json                 # Метаданные, secret=true, pageLayout
├── package.json                  # React entry, widget entry, runtime entry
├── index.tsx                     # Публичный entry
├── index.js                      # Скомпилированный/совместимый entry
├── data.ts                       # Модели и локальные операции
├── backup.ts                     # Публичный backup API
├── capabilities.js               # Capability bridge для runtime
├── widgets.json                  # Каталог виджетов
├── data/schema.json              # Описание хранилища
├── runtime/index.js              # Отложенный ZIP runtime
├── services/
│   ├── blyadkiStorage.ts          # Работа с локальными данными
│   └── server.ts                  # Серверная интеграция
└── components/
    ├── BlyadkiModule.tsx         # Обёртка/экспорт модуля
    ├── BlyadkiPage.tsx           # Основной интерфейс, вкладки, формы, статистика
    ├── BlyadkiWidget.tsx         # Виджет пакета
    └── blyadki.css               # Scoped стили с цветами Core theme
```

## Функции и модели

- `PartnerPeriod` — запись количества партнёров за месяц и год.
- `PartyRecord` — запись даты и заметки.
- `BlyadkiData` — набор записей партнёров и дат.
- `getData()` — загрузка данных.
- `saveData(data)` — сохранение данных.
- `exportData()`, `importData(value)`, `clearData()` — экспорт, восстановление и сброс.
- `BlyadkiPage` — обзор, вкладки партнёров/дат/статистики, создание, редактирование и удаление записей.
- `BlyadkiWidget` — компактная статистика для Dashboard.
- `blyadkiStorage.ts` — адаптер локального хранилища.
- `server.ts` — серверный API-слой.

## Дизайн

Все фоны, поверхности, текст и границы используют переменные темы LifeOS (`--panel`, `--panel-2`, `--text`, `--muted`, `--line`). Жёсткие тёмно-синие панели удалены.
