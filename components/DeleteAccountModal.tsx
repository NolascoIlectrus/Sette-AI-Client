"use client";

import { useState } from "react";
import { IconX } from "./icons";

/**
 * Shared account-deletion confirmation (type DELETE to enable).
 * Used from My Study Plan and from the onboarding wizard (where a brand
 * new account has no access to the app shell yet).
 */
export default function DeleteAccountModal({
  onClose,
  onDeleteAccount,
}: {
  onClose: () => void;
  onDeleteAccount?: () => Promise<boolean>;
}) {
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        if (!deleting) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Delete account"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          disabled={deleting}
          onClick={onClose}
          aria-label="Close"
        >
          <IconX size={18} />
        </button>
        <h2>Delete your account?</h2>
        <p>
          This permanently deletes your account and all your data. There is
          no way to recover it.
        </p>
        <label className="plan-label" htmlFor="delete-confirm">
          Type DELETE to confirm
        </label>
        <input
          id="delete-confirm"
          className="plan-input delete-input"
          type="text"
          placeholder="DELETE"
          value={confirmText}
          disabled={deleting}
          onChange={(e) => setConfirmText(e.target.value)}
        />
        {deleteError && (
          <p className="error-box auth-error" role="alert">
            {deleteError}
          </p>
        )}
        <div className="delete-actions">
          <button
            type="button"
            className="btn-outline"
            disabled={deleting}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={deleting || confirmText.trim() !== "DELETE"}
            onClick={async () => {
              setDeleting(true);
              setDeleteError(null);
              const ok = (await onDeleteAccount?.()) ?? false;
              if (!ok) {
                setDeleting(false);
                setDeleteError(
                  "Could not delete your account — please try again.",
                );
              }
            }}
          >
            {deleting ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}
