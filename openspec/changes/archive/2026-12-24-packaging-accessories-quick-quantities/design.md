# Design: Packaging and accessories quick quantity buttons

## Approach

- В `shared/constants/cart.ts` добавить пресет `SALE_SMALL_ITEM_QUICK_QUANTITIES = [1, 2, 3]`, оставив `SALE_QUICK_QUANTITIES = [3, 5, 7, 9]` для остальных товаров.
- В `lib/utils/sale-quick-quantities.ts` добавить чистую функцию `getSaleQuickQuantities(flower)`, которая по `typeId` возвращает `[1, 2, 3]` для `PACKAGING_TYPE_ID` и `ACCESSORIES_TYPE_ID`, иначе `[3, 5, 7, 9]`.
- В `SalesProductCard` (`app/sales/page.tsx`) рендерить кнопки на основе `getSaleQuickQuantities(flower)`. Логика `handleQuickAdd` не меняется.
