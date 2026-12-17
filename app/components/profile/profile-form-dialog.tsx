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

/** profea-app's answer to our "request-close": close only if ok. */
interface CloseResponseMessage {
  source: "profea-app";
  type: "close-response";
  ok: boolean;
}

/** How long to wait for a close-response before closing anyway, e.g. while
 * the app is still loading. */
const CLOSE_RESPONSE_TIMEOUT_MS = 1000;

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

function isCloseResponse(data: unknown): data is CloseResponseMessage {
  return (
    isProfeaMessage(data, "close-response") &&
    typeof (data as { ok?: unknown }).ok === "boolean"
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

/**
 * Origin of the embedded profea-app: ours when config.apis.profiles is
 * relative, another host when a region points elsewhere (e.g. ES-AR uses
 * avalanche.report). Messages from the iframe come from this origin.
 */
function profileFormOrigin() {
  return new URL(config.apis.profiles, window.location.href).origin;
}

/** The profea-app form (create + edit) as an iframe in a modal. */
export function SnowProfileFormDialog({
  open,
  onClose,
  editId,
  onSaved
}: Props) {
  const intl = useIntl();
  const language = useStore($language);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Latest callbacks in a ref so the message listener subscribes once per
  // open, not on every parent render (onSaved/onClose are new closures each
  // render).
  const callbacksRef = useRef({ onSaved, onClose });
  callbacksRef.current = { onSaved, onClose };

  // Pending close-request: closes anyway if the app doesn't answer.
  const closeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const clearCloseTimer = () => {
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = undefined;
  };

  useEffect(() => {
    if (!open) return;
    const frameOrigin = profileFormOrigin();
    const onMessage = (event: MessageEvent) => {
      // Trust only our iframe, from the app's origin, and the message shape.
      if (event.origin !== frameOrigin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      if (isProfileSaved(event.data)) {
        callbacksRef.current.onSaved(event.data.profileId);
      } else if (isCloseResponse(event.data)) {
        // Not ok: the gesture closed a dialog inside the app instead (e.g.
        // its preview, which on mobile lies under our close button).
        if (closeTimerRef.current === undefined) return;
        clearCloseTimer();
        if (event.data.ok) callbacksRef.current.onClose();
      } else if (isProfeaMessage(event.data, "close-request")) {
        // The app has nothing left to show (Done after saving, or the edit
        // token prompt was cancelled).
        callbacksRef.current.onClose();
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearCloseTimer();
    };
  }, [open]);

  // A close gesture (X, backdrop, Escape) asks the app first; it answers with
  // a close-response, handled above.
  const requestClose = () => {
    const frame = frameRef.current?.contentWindow;
    if (!frame) {
      onClose();
      return;
    }
    if (closeTimerRef.current !== undefined) return;
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = undefined;
      callbacksRef.current.onClose();
    }, CLOSE_RESPONSE_TIMEOUT_MS);
    frame.postMessage(
      { source: "albina", type: "request-close" },
      profileFormOrigin()
    );
  };

  return (
    <Modal isOpen={open} onClose={requestClose} width="min(1600px, 95vw)">
      {open && (
        <div className="modal-container snowprofile-form">
          <iframe
            ref={frameRef}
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
