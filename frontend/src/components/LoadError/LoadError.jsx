import { useEffect } from "react";
import { useRevalidator, useRouteError } from "react-router";
import { canReloadToLogIn } from "../../services/login";
import { hasUnsavedChanges } from "../../services/plan";
import FullWidthPage from "../FullWidthPage/FullWidthPage";
import NotFound from "../NotFound/NotFound";
import TopNav from "../TopNav/TopNav";

function LoadError() {
  const error = useRouteError();
  const { revalidate, state } = useRevalidator();
  const isLoggingIn =
    error.status === 401 && canReloadToLogIn() && !hasUnsavedChanges();

  // Cloudflare Access asks for the login, then opens this page again.
  useEffect(() => {
    if (isLoggingIn) {
      window.location.reload();
    }
  }, [isLoggingIn]);

  if (isLoggingIn) {
    return <TopNav />;
  }
  if (error.status === 404) {
    return <NotFound />;
  }
  return (
    <FullWidthPage>
      <h1>This page couldn't be loaded</h1>
      <button
        type="button"
        className="button button-primary"
        disabled={state === "loading"}
        onClick={revalidate}
      >
        Try again
      </button>
    </FullWidthPage>
  );
}

export default LoadError;
