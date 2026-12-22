import copy from '@/content/copy.json';

export { copy };

/** Fills {placeholders} in a line of copy. */
export const fill = (line: string, values: Record<string, string>) =>
  line.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
