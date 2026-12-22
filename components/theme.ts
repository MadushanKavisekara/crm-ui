'use client';

import { useSyncExternalStore } from 'react';

export const THEME_KEY = 'crm-theme';
const listeners = new Set<() => void>();
const query = () => window.matchMedia('(prefers-color-scheme: dark)');

const isDark = () => {
  const { theme } = document.documentElement.dataset;
  return theme ? theme === 'dark' : query().matches;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  const q = query();
  q.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    q.removeEventListener('change', listener);
  };
};

export const toggleTheme = () => {
  const root = document.documentElement;
  const next = isDark() ? 'light' : 'dark';
  root.classList.add('flip');
  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  listeners.forEach((l) => l());
  setTimeout(() => root.classList.remove('flip'), 60);
};

export const useDark = () => useSyncExternalStore(subscribe, isDark, () => false);
