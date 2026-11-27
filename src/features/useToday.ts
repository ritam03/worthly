import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { toDateString } from '@/domain/dates';

/**
 * Today's local date ('YYYY-MM-DD') as React state: it changes at midnight and when the app comes
 * back to the foreground, so "Today", "This week" and day totals never get stuck on yesterday.
 * (A plain `new Date()` in a component is cached by the React Compiler.)
 */
export function useToday(): string {
  return useSyncExternalStore(subscribe, () => toDateString(new Date()));
}

function subscribe(onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const scheduleMidnight = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    timer = setTimeout(() => {
      onChange();
      scheduleMidnight();
    }, next.getTime() - now.getTime());
  };
  scheduleMidnight();
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') onChange();
  });
  return () => {
    clearTimeout(timer);
    sub.remove();
  };
}
