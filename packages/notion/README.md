# Пакет Notion

## Назначение

Личное пространство для страниц, заметок и вложенной структуры папок. Внешняя область страницы намеренно без отступов Core: `manifest.json` содержит `pageLayout.inset = "none"`.

## Дерево

```text
packages/notion/
├── README.md
├── manifest.json                 # Метаданные и pageLayout.inset=none
├── package.json                  # React entry и виджет
├── index.tsx                     # Публичные экспорты
├── data.ts                       # Модель страницы/папки и операции хранения
├── backup.ts                     # Export/import/clear
├── widgets.json                  # Pages count и quick note
├── data/schema.json              # Локальные ключи и legacy IndexedDB store
├── runtime/index.js              # Отложенный ZIP runtime; не используется встроенным DEV экраном
├── services/server.ts            # Серверные операции/заготовка интеграции
└── components/
    ├── NotionPage.tsx            # Дерево папок, страницы, перемещение и редактор
    ├── NotionWidget.tsx          # Счётчик страниц и быстрая заметка
    └── notion.css                # Scoped UI стили
```

## Модель и функции `data.ts`

- `NotionNodeKind` — `page` или `folder`.
- `NotionPage` — универсальная запись страницы/папки: `id`, `parentId`, заголовок, иконка, содержимое, порядок, даты, избранное и `kind`.
- `getPages()` — читает записи и мигрирует старые записи из IndexedDB в localStorage.
- `savePage(page)` — создаёт или обновляет страницу/папку.
- `movePage(id, parentId)` — переносит элемент в папку или на корневой уровень, защищает от циклической вложенности.
- `deletePage(id)` — удаляет страницу либо папку со всем дочерним содержимым.
- `exportData()` — экспортирует страницы и папки.
- `importData(value)` — валидирует и восстанавливает резервную копию.
- `clearData()` — очищает хранилище Notion.

## Компоненты

- `NotionPage.tsx` — рекурсивно строит дерево вложенных папок; создаёт страницы и папки на текущем уровне; позволяет перемещать страницу в папку или на верхний уровень; удаляет папку вместе с потомками; редактирует название и содержимое страницы.
- `NotionWidget.tsx` — показывает количество страниц (не учитывает папки) и сохраняет быструю заметку.
- `notion.css` — оформление дерева, редактора, папок и мобильного режима.

## Хранение

Основной ключ localStorage: `lifeos:notion:pages`. Поддерживается миграция старого хранилища IndexedDB `lifeos-notion/pages`.
