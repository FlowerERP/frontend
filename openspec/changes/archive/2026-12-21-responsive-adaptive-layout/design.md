# Design

## Оболочка

- `components/layout/Header/Header.tsx`: уменьшенные отступы и промежутки на мобильных (`px-3 sm:px-4`), скрытие разделителя до `sm`, группа действий с `min-w-0`, кнопки темы и пользователя `shrink-0`.
- `components/layout/Header/StoreSelector.tsx`: кнопка `min-w-0 max-w-40 sm:max-w-56`, внутренний текст в `min-w-0 flex-1 truncate`, выпадающее меню ограничено `max-w-[calc(100vw-2rem)]`.
- `components/layout/AuthGate/AuthGate.tsx`: `min-w-0` на `SidebarInset` и адаптивные отступы контента `p-3 sm:p-4 md:p-6`.

## Страницы и сетки

- `app/page.tsx` / `app/page.module.css`: инлайн-сетки заменены на классы `dashboard__grid-2` и `dashboard__grid-bottom` с `repeat(2, minmax(0, 1fr))` и существующими медиа-запросами; баннер активной заявки вынесен в классы с `flex-wrap` и вертикальной раскладкой на мобильных.
- `components/ui/Widget/Widget.tsx`: карточка `min-w-0`, заголовок и значение переносятся, размер значения адаптивный.
- `app/assortment/page.tsx` / `app/assortment/page.module.css`: группа кнопок в `.page-actions`, кнопки `white-space: nowrap`, на <=640px заголовок и действия в колонку, кнопки на всю ширину; таблица в контейнере с `overflow-x: auto`, на <=480px таблице задаётся `min-width`; ряд цен в форме товара перестраивается в одну колонку.
- `app/sales/page.module.css`, `app/purchases/page.module.css`: при <=1024px `.page` получает `align-items: stretch`, `.main-content` — `width: 100%`; фильтры с `flex-shrink: 0` и горизонтальной прокруткой; сетка карточек `repeat(2, minmax(0, 1fr))`; уменьшены отступы поиска и корзины на мобильных.
- `app/stock/page.tsx`: блок активной заявки переведён на адаптивные классы с переносом кнопок и метаданных; используется общий контейнер таблицы из стилей ассортимента.

## Модальные окна

- `components/ui/RequestModal/RequestModal.module.css`: на <=640px `.modal-layout` перестраивается в колонку, левая колонка ограничена по высоте, правая занимает 100% ширины и отделяется верхней границей.

## Остальные страницы

- `app/profile/page.module.css`, `app/settings/page.module.css`, `app/stats/page.module.css`, `components/auth/AuthLayout.module.css`: уменьшены отступы карточек и секций на мобильных, заголовки масштабируются, переключатель периода переносит кнопки.
- `app/stores/page.tsx`, `app/stores/[id]/page.tsx`, `app/employees/page.tsx`, `components/employees/*`: адаптивные отступы карточек, заголовки и перенос длинных названий магазинов.
- `app/subscription/page.tsx`: сетка тарифов `sm:grid-cols-2 lg:grid-cols-3`.
