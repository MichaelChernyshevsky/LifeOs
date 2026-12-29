# Архитектура LifeOS

## 1. Основные слои

- `src/app` — оболочка приложения: маршрутизация экранов, Sidebar, Workspace и экраны системных разделов.
- `src/core` — общие сервисы и контракты исполнения: данные, хранилища, резервное копирование, синхронизация, расширения, виджеты, стили и UI.
- `src/contracts` — публичные типы и интерфейсы между Core и пакетами.
- `packages/*` — независимые встроенные пакеты. Каждый пакет владеет предметной логикой и данными, но использует Core для общих возможностей.
- `components/styles` — глобальная оболочка и CSS приложения.
- `apps/backend` — Go backend; в текущей работе его код не менялся.
- `apps/desktop` и `electron` — desktop-оболочка.

## 2. Принцип пакетов

Один пакет — один контракт и одна предметная реализация. Встроенный DEV-режим загружает React entry из `packages/<id>/index.tsx`. ZIP-режим на текущем этапе не развивается; он остаётся отдельным способом доставки и не должен диктовать архитектуру встроенных страниц.

Пакет описывает:
- `manifest.json` — идентификатор, название, версия, разрешения, виджеты, секретность и параметры внешнего размещения страницы;
- `package.json` — entry points и зависимости;
- `index.tsx` — React entry пакета;
- `data.ts` / `services` — предметные модели и доступ к данным;
- `components` — страницы, виджеты и scoped-стили;
- `backup.ts` — экспорт, импорт и очистка данных.

## 3. Контракт страницы

Core управляет рабочей областью и её геометрией. Пакет задаёт только вариант внешнего размещения в `manifest.json`:

```json
{
  "pageLayout": { "inset": "standard" }
}
```

- `standard` — стандартные внешние отступы LifeOS.
- `none` — страница занимает всю рабочую область без внешних отступов (Notion).

Пакет не должен самостоятельно вычислять отступы приложения, менять `.app`, `.workspace`, `body`, `html` или `:root`.

## 4. Дизайн-система и размеры

- `src/core/styles/Tokens.ts` — базовые токены радиусов, интервалов и типографики.
- `src/core/styles/Layout.ts` — единый источник размеров страниц и виджетов: `getCoreStyle()` передаёт общие токены на корень приложения, `getPageStyle()` рассчитывает отступы страницы, `getWidgetMetrics()` вычисляет размер ячейки, `getWidgetStyle()` задаёт реальные размеры, `getWidgetPreviewStyle()` задаёт пропорции превью, `getControlStyle()` и `getCardStyle()` предоставляют общие стили контролов и карточек. Страницы профиля, синхронизации, настроек, расширений и Dashboard используют этот контракт; пакеты используют тот же Core page-shell.
- `src/core/styles/Styles.ts` — доступ к активным цветам темы через CSS variables.
- `src/core/styles/global.css` — общие стили Core UI.
- `components/styles/global.css` — оболочка приложения и глобальные стили.

Виджеты используют фиксированную сетку Core: четыре колонки, базовая высота ряда и общий gap. Размеры 1×1, 2×1, 1×2 и 2×2 рассчитываются одной функцией. Превью использует те же пропорции с единым коэффициентом масштаба.

## 5. Виджеты

Пакет объявляет виджеты в `widgets.json`. Core регистрирует их через `WidgetRegistry` / `WidgetManager`, показывает в Dashboard picker и отображает через общий слой рендера. Виджет может быть React-компонентом пакета. Для встроенного пакета используется компонент из `widgetEntry`.

## 6. Секретные пакеты

`manifest.json` может содержать `"secret": true`. Такой пакет:
- не показывается в обычном каталоге, пока не установлен;
- находится через поиск по названию, описанию или ID;
- после включения появляется в боковом меню;
- после отключения снова скрывается из обычного каталога.

## 7. Хранение и резервное копирование

Пакет хранит только свои данные. Core отвечает за общий backup/restore flow. Пакет экспортирует `exportData`, `importData`, `clearData`. Статистические агрегаты по возможности вычисляются из первичных записей, а не дублируются в отдельных таблицах.

## 8. Стили пакетов

CSS пакета должен быть scoped по префиксу пакета. Цвета, фон, текст, границы и акцент берутся из `--bg`, `--panel`, `--panel-2`, `--line`, `--text`, `--muted`, `--accent`. Запрещено фиксировать тёмно-синие фоны, которые ломают светлую/тёмную темы.

## 9. Tasks и Things-подобный поток

Пакет Tasks предоставляет Inbox, Today, Upcoming, Anytime, Someday, Logbook, проекты, области, приоритеты, теги, заметки, сроки, повторения, напоминания и чек-листы. Это функциональный ориентир на Things 3, но не копирование фирменного интерфейса.

## 10. Ограничения текущего этапа

- Установка и развитие ZIP-инсталлятора отложены по решению пользователя.
- Go backend и PostgreSQL не затрагивались в текущем клиентском изменении.
- Уведомления Tasks проверяются, пока LifeOS запущен; системное планирование уведомлений после закрытия приложения пока не реализовано.

## Cross-package workspace foundation (2026-12)

The first cross-package workspace layer lives in `src/core/workspace/WorkspaceData.ts`.
It uses a dedicated IndexedDB database (`lifeos-workspace`) and does not change any
extension's existing storage format.

Object stores:
- `activity` — chronological records emitted when existing package update events fire.
- `relations` — links between entities from different packages, identified by package ID,
  entity type, entity ID and display label.
- `automations` — explicit user-created rules reacting to package update events.

The app starts activity tracking and the automation engine from `src/app/App.tsx`.
The Center screen is available from the sidebar and currently exposes activity, relation
management and basic automation management. Global search is opened with `Cmd/Ctrl + K`;
it searches section commands and text values in LifeOS-prefixed localStorage records.

This is the foundation, not the completed cross-package integration. The next integration
step is to register entity-specific search providers and add relation pickers directly to
Tasks, Projects, Notion, Economy and Transport records. Automation actions are intentionally
restricted to built-in activity entries and browser notifications; arbitrary scripts are
not executed.
