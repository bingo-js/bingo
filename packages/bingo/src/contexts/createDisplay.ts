import { formatError } from '../errors/formatError.ts';

export interface Display {
  item: (group: string, id: string, item: Partial<DisplayItem>) => void;
  log: (message: string) => void;
}

export interface DisplayItem {
  end?: number;
  error?: unknown;
  start?: number;
}

export const createDisplay = (): Display => ({
  item: (group, id, item) => {
    if (item.error) {
      console.error('Error in', group, id, formatError(item.error, { stream: process.stderr }));
    }
  },
  log: (message) => {
    console.log(message);
  },
});
