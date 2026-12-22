# Design

- В `lib/default-catalog.ts` остаются только системные типы `DEFAULT_PRODUCT_TYPES` и `isSystemTypeId`; `DEFAULT_FLOWERS` удаляется.
- `flowerService.getFlowers()` возвращает пустой стабильный массив при отсутствии сохранённых товаров и больше не пишет стартовый набор.
- При загрузке существующего ассортимента фильтруются товары с идентификаторами `default-*`, а маркер `assortment-seeded` удаляется из `localStorage`.
