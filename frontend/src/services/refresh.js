import { useEffect } from "react";
import { useRevalidator } from "react-router";

const STALE_MINUTES = 5;

// Gets new recipes when someone comes back to the page, because an app on a phone's home screen has no refresh button.
// The plan doesn't need this, because it's always live.
export function useRefreshOnReturn({ isPaused = false } = {}) {
  const { revalidate } = useRevalidator();
  useEffect(() => {
    if (isPaused) {
      return;
    }
    let leftAt = null;
    function onChange() {
      if (document.hidden) {
        leftAt = Date.now();
      } else if (leftAt && Date.now() - leftAt > STALE_MINUTES * 60_000) {
        revalidate();
      }
    }
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [revalidate, isPaused]);
}
