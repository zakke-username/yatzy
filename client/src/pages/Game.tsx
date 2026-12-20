import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import notificationSoundUrl from "../assets/notification.mp3";
import Chat from "../components/Chat.tsx";
import Dice from "../components/Dice.tsx";
import ResultsDialog from "../components/ResultsDialog.tsx";
import Scoreboard from "../components/Scoreboard.tsx";
import TurnTimer from "../components/TurnTimer.tsx";
import { LEAVE_WARNING } from "../hooks/useRoom.ts";
import { ERROR_MESSAGES } from "../lib/api.ts";
import { socket } from "../lib/socket.ts";
import { loadSound } from "../lib/sound.ts";
import {
  ROLLS_PER_TURN,
  type AckResponse,
  type Category,
  type PublicRoomState,
} from "../../../shared/types.ts";

const NOTIFICATION_SOUND = loadSound(notificationSoundUrl, 0.4);

type Props = {
  room: PublicRoomState;
  playerId: string; // you
  onLeave: () => void;
  onPlayAgain: () => void;
};

function Game({ room, playerId, onLeave, onPlayAgain }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [scoring, setScoring] = useState<Category | null>(null); // until the server answers
  const [unreadMessages, setUnreadMessages] = useState(false);
  const navigate = useNavigate();

  // The open chat has a history entry of its own, so back closes the chat
  // rather than leaving the page (an in-app browser with no page to go back to closes)
  const chatOpen =
    (useLocation().state as { chat?: boolean } | null)?.chat === true;
  const playing = room.status === "game";
  const isMyTurn = playing && room.currentPlayerId === playerId;
  const hasRolled = room.rollsLeft < ROLLS_PER_TURN;
  const currentPlayer = room.players.find((p) => p.id === room.currentPlayerId);
  const errorMessage =
    error ||
    (playing && !currentPlayer?.connected
      ? `${currentPlayer?.name} has disconnected: kicking within 60 seconds...`
      : "");

  // The category you're scoring shows as scored right away, rather than once the server answers
  const players = scoring
    ? room.players.map((player) =>
        player.id === playerId
          ? {
              ...player,
              scores: {
                ...player.scores,
                [scoring]: room.potentialScores[scoring],
              },
            }
          : player,
      )
    : room.players;

  // Warn before closing
  useEffect(() => {
    if (!playing) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [playing]);

  // Turn notification sound
  useEffect(() => {
    if (isMyTurn) NOTIFICATION_SOUND.play();
  }, [isMyTurn]);

  // Disables buttons until the server answers or the connection drops,
  // so a double click sends only one request
  async function send(request: Promise<AckResponse>) {
    setBusy(true);
    // Rejects if the connection drops before the server answers
    const response = await request.catch(() => undefined);
    setBusy(false);
    setError(response && !response.ok ? ERROR_MESSAGES[response.error] : "");
  }

  // Same URL, with the chat open
  function openChat() {
    navigate(".", { state: { chat: true } });
  }

  // Back to the entry before the chat opened
  function closeChat() {
    navigate(-1);
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex h-12 items-center justify-between gap-4 border-b-2 border-black bg-white pl-4 pr-3 shadow-bar">
        {/* Turn info */}
        <div className="flex min-w-0 items-center gap-2">
          <h2
            className={`truncate font-semibold md:text-xl ${isMyTurn ? "animate-pulse-text text-primary" : ""}`}
          >
            {isMyTurn ? "Your turn!" : `${currentPlayer?.name}'s turn`}
          </h2>
          {playing && <TurnTimer key={room.turn} msLeft={room.turnMsLeft} />}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            className="btn relative bg-white px-1.5 py-1"
            aria-label="Chat"
            title="Chat"
            onClick={() => {
              if (chatOpen) closeChat();
              else openChat();
              setUnreadMessages(false);
            }}
          >
            💬
            {unreadMessages && (
              <span className="absolute -top-2 -left-2 flex size-5 animate-pulse items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                !
              </span>
            )}
          </button>
          <a
            className="btn bg-white px-1.5 py-1"
            href="https://en.wikipedia.org/wiki/Yatzy#Gameplay"
            target="_blank"
            rel="noreferrer"
            aria-label="Rules"
            title="Rules"
          >
            ❓
          </a>
          <button
            type="button"
            className="btn bg-white px-1.5 py-1"
            aria-label="Exit"
            title="Exit"
            onClick={() => {
              if (confirm(LEAVE_WARNING)) onLeave();
            }}
          >
            ❌
          </button>
        </div>
      </header>

      {errorMessage && (
        <p className="sticky top-16 m-4 z-100 w-fit rounded-lg bg-danger/80 border-2 border-danger p-2 text-white">
          ⚠️ {errorMessage}
        </p>
      )}

      <div className="flex flex-1 flex-col items-center justify-center gap-8 py-4">
        <Scoreboard
          players={players}
          currentPlayerId={room.currentPlayerId}
          potentialScores={
            isMyTurn && hasRolled && !scoring ? room.potentialScores : null
          }
          disabled={busy}
          onScore={async (category) => {
            setScoring(category);
            await send(socket.emitWithAck("turn:end", { category }));
            setScoring(null);
          }}
        />

        <Dice
          // A new turn remounts the dice, which releases held ones
          key={room.turn}
          room={room}
          isMyTurn={isMyTurn}
          busy={busy}
          onRoll={(held) => send(socket.emitWithAck("turn:roll", { held }))}
        />
      </div>

      <Chat
        playerId={playerId}
        open={chatOpen}
        onClose={closeChat}
        onMessage={() => {
          if (!chatOpen) setUnreadMessages(true);
        }}
      />

      {/* GAME OVER: show results dialog */}
      {room.status === "finished" && (
        <ResultsDialog
          players={room.players}
          playerId={playerId}
          onPlayAgain={onPlayAgain}
          onReturn={onLeave}
        />
      )}
    </main>
  );
}

export default Game;
