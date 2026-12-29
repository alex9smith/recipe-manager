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

// The live plan with this user's unsaved changes on top, so that updates from others don't undo them.
export function useEditablePlan(initialPlan) {
  const [savedPlan, setSavedPlan] = useLivePlan(initialPlan);
  const [unsaved, setUnsaved] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const plan = withChanges(savedPlan, unsaved);

  function setPlan(newPlan) {
    const changes = changedDays(plan, newPlan);
    setUnsaved((current) => ({ ...current, ...changes }));
  }

  useEffect(() => {
    if (isSaving || Object.keys(unsaved).length === 0) {
      return;
    }

    async function save() {
      setIsSaving(true);
      try {
        setSavedPlan(await apiClient.savePlanDays(unsaved));
        // Keep any day that was changed again during the save.
        setUnsaved((current) => changedDays(unsaved, current));
        setHasFailed(false);
      } catch (error) {
        console.error(error);
        setHasFailed(true);
      }
      setIsSaving(false);
    }

    const timeoutId = setTimeout(save, hasFailed ? RETRY_AFTER : SAVE_AFTER);
    return () => clearTimeout(timeoutId);
  }, [unsaved, isSaving, hasFailed, setSavedPlan]);

  return { plan, setPlan, hasFailed };
}
