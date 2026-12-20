import type { JoinResponse } from "../../../shared/types.ts";

// Player's session in each room, in localStorage.
// All tabs share it and it outlasts closing the tab, so opening the room's link again reconnects to the same seat.
// Storage can throw (blocked by privacy settings), and then sessions just aren't remembered.

const PREFIX = "session:";
// Same as the server's TTL: older sessions no longer work
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

type StoredSession = JoinResponse & { savedAt: number };

const key = (roomId: string) => PREFIX + roomId;

export function loadSession(roomId: string): JoinResponse | null {
  try {
    const stored = localStorage.getItem(key(roomId));
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function saveSession(roomId: string, session: JoinResponse) {
  try {
    const stored: StoredSession = { ...session, savedAt: Date.now() };
    localStorage.setItem(key(roomId), JSON.stringify(stored));
  } catch {}
}

export function clearSession(roomId: string) {
  try {
    localStorage.removeItem(key(roomId));
  } catch {}
}

// Removes sessions that closed tabs left behind
export function removeOldSessions() {
  try {
    for (const name of Object.keys(localStorage)) {
      if (name.startsWith(PREFIX) && isOld(localStorage.getItem(name)))
        localStorage.removeItem(name);
    }
  } catch {}
}

// Unreadable entries count as old too
function isOld(json: string | null) {
  try {
    const { savedAt } = JSON.parse(json ?? "") as StoredSession;
    return !(Date.now() - savedAt < MAX_AGE_MS);
  } catch {
    return true;
  }
}
