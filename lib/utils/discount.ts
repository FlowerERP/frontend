export const applyDiscountPercent = (price: number, discountPercent: number): number => {
  if (discountPercent <= 0) return price;

  return Math.max(0, Math.round((price * (100 - discountPercent)) / 100));
};
