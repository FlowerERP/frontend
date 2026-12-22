## Context

Типы товаров хранятся в `lib/services/types.ts` на основе `DEFAULT_PRODUCT_TYPES` из `lib/default-catalog.ts`; системные типы защищены `isSystemTypeId`. Сейчас `lib/services/favorites.ts` хранит избранные типы под ключом `favorite-types`, а на страницах продаж и закупок есть кнопки-звёзды на вкладках типов.

## Decisions

- **Системный тип «Избранное»**: добавить `FAVORITES_TYPE_ID = 't-favorites'` и запись `{ id, name: 'Избранное', system: true }` первым элементом `DEFAULT_PRODUCT_TYPES`. Он автоматически попадает в фильтры типов на ассортименте, продажах, закупках и в каталоге букета и защищён `isSystemTypeId` от изменения и удаления. В выпадающем списке типа товара в форме товара исключить его из опций.
- **Избранные товары**: переписать `lib/services/favorites.ts` на хранение идентификаторов товаров под ключом `favorite-products` в namespace активного магазина. API: `getFavorites()`, `toggleFavorite(productId)`, `subscribeToFavorites`.
- **Фильтрация**: общий хелпер `matchesTypeFilter(flower, activeTypeId, favoriteIds)` в `lib/utils/product-filter.ts`: при `activeTypeId === 'all'` — true, при `FAVORITES_TYPE_ID` — вхождение id товара в избранное, иначе сравнение `flower.typeId`.
- **Кнопка избранного**: переиспользуемый компонент `components/ui/FavoriteButton/FavoriteButton.tsx` с `Heart` из `lucide-react` и стилями в CSS-модуле (БЭМ `favorite-button`, модификатор `--active`). Кнопка сама вызывает `stopPropagation()`, чтобы не срабатывал клик по карточке. Состояние и переключение на странице — через хук `lib/hooks/useFavorites.ts` на `useSyncExternalStore`.
- **Размещение**: на карточках продаж и закупок — поверх изображения справа сверху; в таблице ассортимента и остатков — в ячейке действий/рядом с названием; в каталоге букета и списке товаров заявки — справа в строке.
- **Удаление старого функционала**: убрать `Star`, `favorite-btn`, обёртки `category-tab-wrapper` и сортировку по избранным типам из продаж и закупок; убрать миграцию `flower-shop-favorite-types`.

## Risks

- Клик по сердечку внутри карточки с обработчиком выбора товара должен быть остановлен через `stopPropagation`, иначе товар попадёт в корзину.
- В каталоге букета и в форме заявки элементы не должны содержать вложенных кнопок — разметку строки нужно разделить на основную кнопку и отдельную кнопку избранного.
