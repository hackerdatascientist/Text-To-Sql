export const openAuthEvent = 't2q:open-auth';

/** Opens the sign-in dialog from anywhere; the navbar owns the dialog itself. */
export function openAuthDialog() {
  window.dispatchEvent(new Event(openAuthEvent));
}
