import { useLoginExpired } from "../../services/login";

function UnsavedNotice() {
  const loginHasExpired = useLoginExpired();
  return (
    <div role="alert" className="notice-danger">
      Your last change isn't saved yet.{" "}
      {loginHasExpired
        ? "It will be once you've logged in again."
        : "Trying again. If this doesn't go away, reload the page and make the change again."}
    </div>
  );
}

export default UnsavedNotice;
