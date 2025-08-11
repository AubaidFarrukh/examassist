/** @format */

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Add these utility functions for type safety
export function asArray<T>(data: unknown): T[] {
  return (data as T[]) || [];
}

export function asObject<T>(data: unknown): T {
  return (data as T) || ({} as T);
}

export function safeAccess<T>(obj: unknown, fallback: T): T {
  return (obj as T) || fallback;
}
