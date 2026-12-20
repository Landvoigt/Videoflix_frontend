import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class StorageService {

  /** Saves value. */
  set(key: string, value: string | number): void {
    try {
      localStorage.setItem(key, String(value));
    } catch (err) {
      console.error(`LocalStorage set error for key "${key}"`, err);
    }
  }

  /** Number value or fallback (also if not numeric). */
  getNumber(key: string, fallback = 0): number {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;

      const parsed = Number(raw);
      return isNaN(parsed) ? fallback : parsed;
    } catch (err) {
      console.error(`LocalStorage getNumber error for key "${key}"`, err);
      return fallback;
    }
  }

  /** Removes key. */
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.error(`LocalStorage remove error for key "${key}"`, err);
    }
  }
}
