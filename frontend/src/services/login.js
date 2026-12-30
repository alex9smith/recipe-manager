import { useSyncExternalStore } from "react";

let isExpired = false;
let hasWorked = false;
const listeners = new Set();

export function setLoginExpired(value) {
  isExpired = value;
  hasWorked ||= !value;
  listeners.forEach((listener) => listener());
}

// False if every request since the page opened was refused, because opening it again wouldn't help.
export function canReloadToLogIn() {
  return isExpired && hasWorked;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLoginExpired() {
  return useSyncExternalStore(subscribe, () => isExpired);
}
