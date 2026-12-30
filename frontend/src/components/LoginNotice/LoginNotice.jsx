import { useLoginExpired } from "../../services/login";

import "./LoginNotice.css";

// Logs in from a new tab, so that nothing typed on this page is lost.
function LoginNotice() {
  const hasExpired = useLoginExpired();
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
