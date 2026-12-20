import { useEffect, useState } from "react";
import { useBlocker, useNavigate } from "react-router";
import { ERROR_MESSAGES, joinRoom } from "../lib/api.ts";
import { clearSession, loadSession, saveSession } from "../lib/session.ts";
import { socket } from "../lib/socket.ts";
import type { JoinResponse, PublicRoomState } from "../../../shared/types.ts";

export const LEAVE_WARNING =
  "Are you sure you want to leave? You cannot rejoin this game.";

// Tells the server and forgets the session.
// The exit buttons (lobby, game, results) and the back button during a game end here.
async function leaveRoom(roomId: string) {
  // Waits for the server to handle it, since disconnecting straight away can drop it
  if (socket.connected)
    await socket.emitWithAck("room:leave").catch(() => undefined);
  clearSession(roomId);
}

// Player's session in a room (in localStorage, see lib/session.ts)
// and socket connection
export function useRoom(roomId: string) {
  const navigate = useNavigate();
  const [session, setSession] = useState<JoinResponse | null>(() =>
    loadSession(roomId),
  );
  const [room, setRoom] = useState<PublicRoomState | null>(null);

  // Connected while there is a session
  useEffect(() => {
    if (!session) return;

    // Keeps the stored session, since it still works (another tab may be using it)
    const exit = (message: string) => {
      navigate("/", { replace: true, state: { message } });
    };

    const onConnectError = (err: Error) => {
      // Active: the connection dropped, and the socket retries by itself
      if (socket.active) return;
      if (err.message !== "UNAUTHORIZED")
        return exit(ERROR_MESSAGES.SERVER_ERROR);

      // Server refused the token: player was removed or the room closed.
      // Forget it, and Room checks again whether the room can be joined.
      clearSession(roomId);
      setSession(null);
      setRoom(null);
    };

    // Server ended this connection, usually because another tab took the seat
    const onDisconnect = (reason: string) => {
      if (reason === "io server disconnect") exit("Disconnected by server");
    };

    const onState = (state: PublicRoomState) => {
      setRoom(state);

      // When game is over, keep room and session state,
      // but remove token from storage (the server deletes it too) and disconnect socket
      if (state.status === "finished") {
        clearSession(roomId);
        socket.disconnect();
      }
    };

    socket.auth = { token: session.token };
    socket.on("room:state", onState);
    socket.on("connect_error", onConnectError);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    return () => {
      socket.off("room:state", onState);
      socket.off("connect_error", onConnectError);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, [roomId, session, navigate]);

  // Back button during a game asks first
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) =>
      room?.status === "game" &&
      historyAction === "POP" &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (confirm(LEAVE_WARNING)) leaveRoom(roomId).then(() => blocker.proceed());
    else blocker.reset();
  }, [blocker, roomId]);

  async function join(name: string) {
    const joined = await joinRoom(roomId, name);
    saveSession(roomId, joined);
    setSession(joined);
  }

  async function leave() {
    await leaveRoom(roomId);
    navigate("/", { replace: true });
  }

  // "Forget" finished game state: tab can join as a new player
  function reset() {
    setSession(null);
    setRoom(null);
  }

  return { session, room, join, leave, reset };
}
