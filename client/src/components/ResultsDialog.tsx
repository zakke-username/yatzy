import { useEffect, useRef } from "react";
import fanfareSoundUrl from "../assets/fanfare.mp3";
import { loadSound } from "../lib/sound.ts";
import type { PublicPlayer } from "../../../shared/types.ts";

const FANFARE_SOUND = loadSound(fanfareSoundUrl, 0.6);

type Props = {
  players: PublicPlayer[];
  playerId: string; // you
  onPlayAgain: () => void;
  onReturn: () => void;
};

function ResultsDialog({ players, playerId, onPlayAgain, onReturn }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    FANFARE_SOUND.play();
  }, []);

  const ranked = players.toSorted((a, b) => b.total - a.total);

  return (
    <dialog
      ref={dialogRef}
      className="card min-w-[min(100dvw-2rem,24rem)] flex-col items-center gap-8 backdrop:bg-black/60 open:flex"
      aria-labelledby="results-title"
      onCancel={(event) => {
        event.preventDefault();
        onReturn();
      }}
    >
      <h2 className="mt-4 text-2xl font-bold" id="results-title">
        Game over!
      </h2>
      <table className="w-full">
        <tbody>
          {ranked.map((player) => {
            const place = ranked.findIndex((p) => p.total === player.total) + 1;
            return (
              <tr
                key={player.id}
                className="*:border-gray-300 *:p-4 not-last:*:border-b-2"
              >
                <td>{place}.</td>
                {/* The names take the space that's left. Your own is bold */}
                <th
                  className={`w-full max-w-0 truncate text-left ${player.id === playerId ? "font-bold" : "font-normal"}`}
                  scope="row"
                >
                  {place === 1 && <>🥇 </>}
                  {place === 2 && <>🥈 </>}
                  {place === 3 && <>🥉 </>}
                  {player.name}
                </th>
                <td className="text-right font-semibold">{player.total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex w-full gap-4">
        <button
          type="button"
          className="btn bg-danger flex-1"
          onClick={onReturn}
        >
          Main menu
        </button>
        <button type="button" className="btn flex-1" onClick={onPlayAgain}>
          Play again
        </button>
      </div>
    </dialog>
  );
}

export default ResultsDialog;
