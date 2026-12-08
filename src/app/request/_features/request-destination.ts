export const requestDestination = (value: string | null): string | null =>
  value && /^\/request\/[1-9][0-9]*(?![\s\S])/.test(value) ? value : null;
