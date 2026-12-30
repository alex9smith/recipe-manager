import { useEffect, useState } from "react";
import { apiClient } from "./apiClient";

const SAVE_AFTER = 1000;
const RETRY_AFTER = 5000;

export function useLivePlan(initialPlan) {
  const [plan, setPlan] = useState(initialPlan);
  useEffect(() => apiClient.watchPlan(setPlan), []);
  return [plan, setPlan];
}

function changedDays(before, after) {
  const changes = {};
  for (const day of Object.keys({ ...before, ...after })) {
    if (before[day] !== after[day]) {
      changes[day] = after[day] ?? null;
    }
  }
  return changes;
}

function withChanges(plan, changes) {
  const entries = Object.entries({ ...plan, ...changes });
  return Object.fromEntries(entries.filter(([, planned]) => planned !== null));
}

// Unsaved changes are kept outside the page, so that they are still saved after following a link.
let unsaved = {};
let hasFailed = false;
let sent = {};
let savesInProgress = 0;
let timeoutId;
const listeners = new Set();

function isEmpty(changes) {
  return Object.keys(changes).length === 0;
}

function notify(savedPlan) {
  listeners.forEach((listener) => listener({ unsaved, hasFailed }, savedPlan));
}

function saveAfter(delay) {
  clearTimeout(timeoutId);
  timeoutId = setTimeout(save, delay);
}

async function save({ isLeaving = false } = {}) {
  const changes = changedDays(sent, { ...sent, ...unsaved });
  if (isEmpty(changes) || (savesInProgress > 0 && !isLeaving)) {
    return;
  }
  clearTimeout(timeoutId);
  sent = { ...sent, ...changes };
  savesInProgress += 1;
  let savedPlan;
  try {
    savedPlan = await apiClient.savePlanDays(changes);
    // Keep any day that was changed again during the save.
    unsaved = changedDays(changes, { ...changes, ...unsaved });
    hasFailed = false;
  } catch (error) {
    console.error(error);
    hasFailed = true;
  }
  savesInProgress -= 1;
  if (savesInProgress === 0) {
    sent = {};
    if (!isEmpty(unsaved)) {
      saveAfter(hasFailed ? RETRY_AFTER : SAVE_AFTER);
    }
  }
  notify(savedPlan);
}

export function hasUnsavedChanges() {
  return !isEmpty(unsaved);
}

export function changePlanDays(changes, { isTyping = false } = {}) {
  unsaved = { ...unsaved, ...changes };
  notify();
  if (hasFailed) {
    saveAfter(RETRY_AFTER);
  } else {
    saveAfter(isTyping ? SAVE_AFTER : 0);
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    save({ isLeaving: true });
  }
});
window.addEventListener("pagehide", () => save({ isLeaving: true }));
window.addEventListener("beforeunload", (event) => {
  if (hasFailed && !isEmpty(unsaved)) {
    event.preventDefault();
  }
});

// The live plan with this user's unsaved changes on top, so that updates from others don't undo them.
export function useEditablePlan(initialPlan) {
  const [savedPlan, setSavedPlan] = useLivePlan(initialPlan);
  const [changes, setChanges] = useState({ unsaved, hasFailed });
  const plan = withChanges(savedPlan, changes.unsaved);

  useEffect(() => {
    function listener(newChanges, newSavedPlan) {
      setChanges(newChanges);
      if (newSavedPlan) {
        setSavedPlan(newSavedPlan);
      }
    }
    listener({ unsaved, hasFailed });
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      save();
    };
  }, [setSavedPlan]);

  function setPlan(newPlan, options) {
    changePlanDays(changedDays(plan, newPlan), options);
  }

  return { plan, setPlan, hasFailed: changes.hasFailed };
}
