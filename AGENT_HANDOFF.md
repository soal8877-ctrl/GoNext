# AGENT_HANDOFF.md

Документ для передачи контекста между чатами Cursor. Детали требований и плана — в [PROJECT.md](./PROJECT.md) и [PLAN.md](./PLAN.md). Границы MVP — в [MVP-SCOPE.md](./MVP-SCOPE.md).

**Обновлено:** 2026-11-29 (сверено с репозиторием и диалогом; MVP + пост-MVP настройки).

---

## Кратко о проекте

**GoNext** — офлайн мобильное приложение «Дневник туриста» (React Native, Expo SDK **~58.1**, Expo Router, React Native Paper 6 alpha, expo-sqlite, i18next). Рабочая папка: `c:\Cursor\GoNext`.

Заказчик: **Алексей**. Язык общения и UI по умолчанию: **русский** (доступен **English** в настройках). Коммиты — по-русски, **только по запросу**. Команды — **PowerShell**. Перед завершением задач: `npm run verify` (или `npx tsc --noEmit` + `npx expo lint`).

---

## Текущая задача и этап PLAN.md

| Область | Статус |
|---------|--------|
| **PLAN.md этапы 0–9 (MVP)** | Закрыты (код + документация). Сквозной чеклист на телефоне — [ACCEPTANCE.md](./ACCEPTANCE.md), галочки опционально. |
| **PLAN.md этап 10** | Не начат; фичи из PROJECT.md §7 — только по запросу (PDF, бэкап, синхронизация и т.д.). |
| **После MVP (без номера этапа)** | Реализовано: тема светлая/тёмная, фон на экранах, 10 primary-цветов Paper, **i18n ru/en**, настройки **формата координат** (DD/DMS, точка/запятая). Новых задач от пользователя в конце сессии не задано. |

**Фокус для нового чата по умолчанию:** багфиксы, доработки по запросу, этап 10+; **не** переписывать этапы 0–2 и ядро БД без явной просьбы.

---

## Выполнено (сводка)

### MVP (этапы 0–9)

См. таблицу в предыдущих версиях; кратко: меню, места, поездки, следующее место, фото, 10 фраз (утверждены **2026-11-27**), настройки, SQLite, приёмка 3–6 на Expo Go (**2026-11-26**).

### После MVP (2026-11-28 — 2026-11-29)

| Функция | Где |
|---------|-----|
| Светлая / тёмная тема Paper + StatusBar | `src/theme/ThemePreferenceContext.tsx`, AsyncStorage `@gonext/themeMode` |
| Фон `gonext-bg.png` | Только **светлая** тема, `ScreenShell` + лёгкая белая подложка |
| Основной цвет (10 кружков) | `primaryColorPresets.ts`, `buildPaperTheme.ts`, `ThemePrimaryColorPicker.tsx`, `@gonext/primaryColorId` |
| i18n ru / en | `src/i18n/*`, `i18next` + `react-i18next`, `@gonext/language`, `I18nBootstrap` в `_layout` |
| Координаты в настройках | DD vs **DMS** (только показ), десятичная **точка/запятая** (ввод); БД — всегда decimal; `CoordinatePreferencesProvider`, `utils/coordinates.ts` |

---

## Осталось / не в scope

- **MVP:** по плану — ничего обязательного; опционально — галочки [ACCEPTANCE.md](./ACCEPTANCE.md) на устройстве.
- **Настройки без реализации:** сброс БД, бэкап/восстановление, экспорт PDF — осознанно вне MVP (в settings есть пояснение про очистку через Expo Go).
- **Этап 10** (PROJECT.md §7): по запросу.

---

## Важные файлы

| Область | Пути |
|---------|------|
| Маршруты | `src/app/` |
| Корневой layout (порядок провайдеров) | `src/app/_layout.tsx` → `I18nBootstrap` → `AppThemeProvider` → `CoordinatePreferencesProvider` → `DatabaseProvider` |
| i18n | `src/i18n/index.ts`, `locales/ru.ts`, `locales/en.ts`, `useAppLanguage.ts` |
| Тема и цвет | `src/theme/ThemePreferenceContext.tsx`, `buildPaperTheme.ts`, `primaryColorPresets.ts` |
| Координаты (логика + prefs) | `src/utils/coordinates.ts`, `src/coordinates/CoordinatePreferencesContext.tsx` |
| UI оболочка | `src/components/ScreenShell.tsx`, `ScreenStatus.tsx`, `ThemePrimaryColorPicker.tsx` |
| БД / данные | `src/db/`, `src/repositories/` |
| Фото | `src/photos/`, `PhotoGallery.tsx` |
| Документация | [README.md](./README.md), [FOR_ME.md](./FOR_ME.md), [ACCEPTANCE.md](./ACCEPTANCE.md) |

**Фон:** `assets/backgrounds/gonext-bg.png` — **подключён** в светлой теме через `ScreenShell`.

---

## Технические решения (актуальные)

- **Paper v6:** темы `LightTheme` / `DarkTheme` + кастомный `primary` из пресетов.
- **SQLite:** `DatabaseProvider` + `useSuspense`; web — F5 при OPFS после Fast Refresh.
- **Координаты:** ввод — одна строка; парсинг принимает `.` и `,` в числах; при десятичной **запятой** пару lat/lon разделяют **`;`** (пример в плейсхолдере); **DMS только отображение** на карточке места и «Следующее место»; карта/навигатор — числа из БД.
- **Выражения:** контент EN/RU фиксирован в `travelPhrases.ts`; порядок строк на экране зависит от языка UI.
- **Проверки:** `npm run verify`, `npx expo-doctor`.
- **Туннель:** `npx expo start --tunnel ngrok --clear` ([FOR_ME.md](./FOR_ME.md)).

---

## Требования пользователя

- Русский язык ответов; PowerShell в примерах команд.
- ПК и телефон в разных сетях → ngrok-туннель.
- Expo Go: QR часто ломается → ручной `exps://…` из Metro.
- Коммиты **только по запросу**.
- `npx expo install` для нативных/Expo-пакетов.

---

## Известные проблемы

1. **eslint** в `src/i18n/index.ts` — предупреждения `import/no-named-as-default-member` (не блокирует сборку).
2. Web: фото не поддерживаются; SQLite — полное обновление страницы при сбоях OPFS.
3. Права камеры/галереи в **Expo Go** — для приложения Expo Go, не GoNext.
4. Статус `expo-sqlite` на Android после обновлений Expo — при сбоях рассмотреть dev build (EAS).

---

## Противечия / сверить при сомнении

- [PLAN.md](./PLAN.md) детализирует этапы 0–9; **не** описывает i18n, тему, координаты — смотреть код и этот handoff.
- [PROJECT.md](./PROJECT.md) §6 координаты описаны абстрактно; фактическая модель — decimal в БД + настройки отображения.

---

## Конкретный следующий шаг

1. Принять задачу от пользователя (баг, этап 10, новая настройка) **или** прогнать [ACCEPTANCE.md](./ACCEPTANCE.md) на телефоне при необходимости.
2. Перед PR/завершением: `npm run verify`, при изменении зависимостей — `npx expo-doctor`.
3. Не трогать MVP-ядро без запроса; при новых строках UI — **ru.ts** и **en.ts**.

---

## PROMPT FOR NEW CURSOR CHAT

```text
Ты продолжаешь проект GoNext (c:\Cursor\GoNext) — офлайн «Дневник туриста» на Expo SDK ~58.1, Expo Router, React Native Paper 6, expo-sqlite, i18next (ru/en).

Перед любой работой:
1. Прочитай AGENT_HANDOFF.md, PROJECT.md и PLAN.md (шапка PLAN про «демо Home» устарела; MVP 0–9 закрыт — статус в AGENT_HANDOFF).
2. Просмотри package.json, src/app/_layout.tsx (цепочка провайдеров: I18nBootstrap → AppThemeProvider → CoordinatePreferencesProvider → DatabaseProvider), src/app/settings.tsx и затронутые экраны по задаче.
3. Соблюдай AGENTS.md: npx expo install для нативных пакетов; перед завершением — npm run verify; коммиты только по запросу; ответы по-русски, команды в PowerShell.

Контекст из handoff:
- MVP (этапы 0–9) реализован; ACCEPTANCE.md — сквозной чеклист на телефоне.
- Уже есть: светлая/тёмная тема, фон gonext-bg только в светлой теме, 10 primary-цветов, i18n ru/en (AsyncStorage @gonext/language), настройки координат (DD/DMS для показа, точка/запятая для ввода; БД — decimal).
- Туннель: npx expo start --tunnel ngrok --clear; QR часто не работает — ручной exps:// из Metro.
- Заказчик Алексей. Не переписывай этапы 0–2 и схему БД без явного запроса.

Задача: выполни то, что просит пользователь в этом чате; по умолчанию — точечные доработки и этап 10+ по запросу, без повторения закрытого MVP. Не выдумывай факты — сверяй репозиторий.
```