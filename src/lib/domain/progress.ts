import { type Position } from './types';

export function progress(positions: Position[]): { done: number; total: number; pct: number } {
  if (positions.length === 0) {
    return { done: 0, total: 0, pct: 0 };
  }
  
  let done = 0;
  let total = 0;
  
  for (const position of positions) {
    total += position.qty;
    if (position.checked) {
      done += position.qty;
    }
  }
  
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  
  return { done, total, pct };
}

export function isComplete(positions: Position[]): boolean {
  if (positions.length === 0) {
    return false;
  }
  
  for (const position of positions) {
    if (!position.checked) {
      return false;
    }
  }
  
  return true;
}