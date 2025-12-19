import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
} 


export const isIframe = window.self !== window.top;

export function toArray(val) {
  if (Array.isArray(val)) return val;
  if (val == null) return [];
  if (typeof val === 'object') return Object.values(val);
  return [];
}

export function safeString(val, fallback = '') {
  if (typeof val === 'string') return val;
  if (val == null) return fallback;
  try {
    return String(val);
  } catch {
    return fallback;
  }
}
