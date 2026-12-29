# LifeOS

LifeOS — персональное рабочее пространство с автономной работой, встроенными пакетами и общей инфраструктурой Core.

## Документация проекта

- [Архитектура и правила разработки](docs/ARCHITECTURE.md)
- [Полное дерево каталогов](docs/PROJECT_STRUCTURE.md)
- [Справочник каждого файла и его функций](docs/FILE_REFERENCE.md)
- [Контракт и жизненный цикл пакетов](docs/EXTENSION_RUNTIME.md)

## Встроенные пакеты

- [Timer](packages/timer/README.md)
- [Sport](packages/sport/README.md)
- [Economy](packages/economy/README.md)
- [Notion](packages/notion/README.md)
- [Tasks](packages/tasks/README.md)
- [Blyadki](packages/blyadki/README.md)
- [Template](packages/template/README.md)

## Основные технологии

- React + TypeScript + Vite
- Electron для desktop
- Go backend и PostgreSQL — отдельные части проекта
- IndexedDB / localStorage для локальных данных
- Offline-first с последующей синхронизацией

## Запуск

```bash
npm install
npm run dev-web
```

Сборка веб-приложения:

```bash
npm run build
```
