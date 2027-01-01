import { useLoginExpired } from "../../services/login";

import "./LoginNotice.css";

// Logs in from a new tab, so that nothing typed on this page is lost. An app on a phone's home screen has no tabs, and
// doesn't share its login with the browser, so it has to use its own window.
function LoginNotice() {
  const hasExpired = useLoginExpired();
  const isInstalled = window.matchMedia("(display-mode: standalone)").matches;
  if (hasExpired && isInstalled) {
    return (
      <div role="alert" className="notice-danger login-notice">
        Your login has expired. <a href="/">Log in again</a>
      </div>
    );
  }
  return (
    hasExpired && (
      <div role="alert" className="notice-danger login-notice">
        Your login has expired.{" "}
        <a href="/" target="_blank" rel="noreferrer">
          Log in again
        </a>{" "}
        in a new tab, then come back to this page.
      </div>
    )
  );
}

export default LoginNotice;
