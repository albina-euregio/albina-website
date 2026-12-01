import React, { useEffect, useRef } from "react";
import { useStore } from "@nanostores/react";
import Modal from "../dialogs/albina-modal";
import { useIntl } from "../../i18n";
import { $language } from "../../appStore";

/**
 * Posted by profea-app after a successful upload.
 */
interface ProfileSavedMessage {
  source: "profea-app";
  type: "profile-saved";
  profileId: string;
}

/** A message from the profea-app iframe of the given type. */
function isProfeaMessage(
  data: unknown,
  type: string
): data is { type: string } {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { source?: unknown }).source === "profea-app" &&
    (data as { type?: unknown }).type === type
  );
}

function isProfileSaved(data: unknown): data is ProfileSavedMessage {
  return (
    isProfeaMessage(data, "profile-saved") &&
    typeof (data as { profileId?: unknown }).profileId === "string"
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Id of the profile to edit; omitted to create a new one. */
  editId?: string;
  onSaved: (profileId: string) => void;
}

function profileFormSrc(language: string, editId?: string) {
  // The app lives at config.apis.profiles without the trailing "/api".
  const base = config.apis.profiles.replace(/\/api$/, "/");
  const params = new URLSearchParams({ embed: "1", lang: language || "en" });
  // The iframe can't see our <html data-theme> (set by the header toggle),
  // so hand the current theme over explicitly.
  const theme = document.documentElement.dataset.theme;
  if (theme === "dark" || theme === "light") params.set("theme", theme);
  if (editId) params.set("id", editId);
  return `${base}?${params.toString()}`;
}

/** The profea-app form (create + edit) as a same-origin iframe in a modal. */
export function SnowProfileFormDialog({
  open,
  onClose,
  editId,
  onSaved
}: Props) {
  const intl = useIntl();
  const language = useStore($language);

  // Latest callbacks in a ref so the message listener subscribes once per
  // open, not on every parent render (onSaved/onClose are new closures each
  // render).
  const callbacksRef = useRef({ onSaved, onClose });
  callbacksRef.current = { onSaved, onClose };

  useEffect(() => {
    if (!open) return;
    const onMessage = (event: MessageEvent) => {
      // Trust only our own origin and message shape.
      if (event.origin !== window.location.origin) return;
      if (isProfileSaved(event.data)) {
        callbacksRef.current.onSaved(event.data.profileId);
      } else if (isProfeaMessage(event.data, "close-request")) {
        // The app has nothing left to show (Done after saving, or the edit
        // token prompt was cancelled).
        callbacksRef.current.onClose();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [open]);

  return (
    <Modal isOpen={open} onClose={onClose} width="min(1600px, 95vw)">
      {open && (
        <div className="modal-container snowprofile-form">
          <iframe
            className="snowprofile-form__frame"
            title={intl.formatMessage({
              id: editId ? "profiles:edit" : "profiles:form:title"
            })}
            src={profileFormSrc(language, editId)}
            allow="camera"
          />
        </div>
      )}
    </Modal>
  );
}

export default SnowProfileFormDialog;
