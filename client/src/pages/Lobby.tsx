import { useState } from "react";
import PlayerList from "../components/PlayerList.tsx";
import { ERROR_MESSAGES } from "../lib/api.ts";
import { socket } from "../lib/socket.ts";
import type { PublicRoomState } from "../../../shared/types.ts";

type Props = {
  room: PublicRoomState;
  playerId: string; // you
  onLeave: () => void;
};

function Lobby({ room, playerId, onLeave }: Props) {
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/${room.id}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  async function startGame() {
    setStarting(true);
    // New status arrives in room:state, and Room shows the game
    const res = await socket.emitWithAck("game:start").catch(() => undefined);
    if (res && !res.ok) {
      setError(ERROR_MESSAGES[res.error]);
      setStarting(false);
    }
  }

  return (
    <main className="card mx-auto my-4 flex w-[min(24rem,100%-2rem)] flex-col gap-12">
      <div className="flex flex-wrap mx-1 mt-2 items-center justify-between gap-3">
        <h1 className="text-center text-2xl">
          <b>Lobby</b>: {room.id}
        </h1>
        <button
          type="button"
          className="btn bg-yellow-50 px-2 py-1.5 text-xs font-medium text-black"
          onClick={copyLink}
        >
          {copied ? "⧉ Copied!" : "⧉ Copy link"}
        </button>
      </div>
      <PlayerList room={room} playerId={playerId} />

      {/* {room.hostId !== playerId && (
        <p className="my-2 text-center text-xl">Waiting for host to start...</p>
      )} */}

      <div className="flex gap-4">
        <button
          type="button"
          className="btn bg-danger flex-1"
          onClick={onLeave}
        >
          Exit lobby
        </button>
        {room.hostId === playerId && (
          <button
            type="button"
            disabled={starting}
            className="btn flex-1"
            onClick={startGame}
          >
            {starting ? "Starting..." : "Start game"}
          </button>
        )}
      </div>
      {error && (
        <p className="fixed top-4 left-4 rounded-lg bg-danger/70 p-4 text-white">
          ⚠️ {error}
        </p>
      )}
    </main>
  );
}

export default Lobby;
