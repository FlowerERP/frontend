# Proposal: Packaging and accessories quick quantity buttons

## Why

На странице продаж для упаковки и аксессуаров кнопки быстрого добавления 3, 5, 7 и 9 неудобны: такие товары обычно продаются поштучно или в небольшом количестве. Нужны кнопки +1, +2 и +3.

## What Changes

- Для товаров типов «Упаковка» и «Аксессуары» на карточках и в строках списка страницы продаж отображаются кнопки +1, +2, +3.
- Для остальных типов товаров сохраняются кнопки +3, +5, +7, +9.

## Impact

- `shared/constants/cart.ts`
- `lib/utils/sale-quick-quantities.ts`
- `app/sales/page.tsx`
- `openspec/specs/sales-and-purchases-cart/spec.md`
