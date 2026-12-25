"use client";

import { useSyncExternalStore } from "react";
import { readSaved } from "./customColours";

const KEY = "nail-studio.custom-colours";
const NONE: string[] = [];

let colours: string[] | null = null; // null = not read from storage yet
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function read() {
  if (!colours) {
    try {
      colours = readSaved(localStorage.getItem(KEY));
    } catch {
      colours = NONE; // storage is blocked in this browser
    }
  }
  return colours;
}

// Another tab changed the colours. A null key means all storage was cleared.
function onStorage(event: StorageEvent) {
  if (event.key !== KEY && event.key !== null) return;
  colours = null;
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** False when the browser couldn't save. The colours still work until the page closes. */
function save(next: string[]): boolean {
  colours = next;
  notify();
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export const addCustomColour = (hex: string) => save([...read(), hex]);
export const removeCustomColour = (hex: string) => save(read().filter((other) => other !== hex));

/** The server can't see localStorage, so the first render has no custom colours. */
export const useCustomColours = () => useSyncExternalStore(subscribe, read, () => NONE);
