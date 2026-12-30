import { useEffect, useId, useRef } from "react";
import Icon from "../Icon/Icon";

import "./Dialog.css";

function Dialog({ title, onClose, footer, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function onCancel(e) {
    e.preventDefault();
    onClose();
  }

  function onMouseDown(e) {
    if (e.target === ref.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={onCancel}
      onMouseDown={onMouseDown}
    >
      <div className="dialog-content">
        <div className="dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="button button-icon"
            aria-label="Close"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
        <div className="dialog-footer">{footer}</div>
      </div>
    </dialog>
  );
}

export default Dialog;
