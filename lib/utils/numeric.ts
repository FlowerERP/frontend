export const sanitizeNumericInput = (value: string): string => value.replace(/\D/g, '');

export const parseNumericInput = (value: string): number => {
  const sanitized = sanitizeNumericInput(value);

  return sanitized ? parseInt(sanitized, 10) : 0;
};
