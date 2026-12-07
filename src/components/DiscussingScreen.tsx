import { ArrowRight, MessageSquareWarning } from 'lucide-react';
import type { RoomData } from '../types/game';

interface DiscussingScreenProps {
  room: RoomData;
  uid: string;
  onProceedToVoting: () => void;
}

export function DiscussingScreen({
  room,
  uid,
  onProceedToVoting,
}: DiscussingScreenProps) {
  const isHost = room.hostId === uid;
  const players = Object.values(room.players || {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const unit = room.question?.unit || '';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-xs font-extrabold uppercase bg-[#1C1917] text-[#FCF9F3] px-2.5 py-1">
          RONDE {room.currentRound} / {room.totalRounds}
        </span>
        <span className="font-mono text-xs font-bold text-[#DC2626] flex items-center gap-1">
          <MessageSquareWarning className="w-3.5 h-3.5" />
          FASE DISKUSI
        </span>
      </div>

      {/* Pertanyaan Asli Warga */}
      <div className="card-manila p-5 space-y-2">
        <span className="inline-block font-mono text-[11px] font-extrabold uppercase bg-[#EAB308] border border-[#1C1917] px-2 py-0.5">
          PERTANYAAN ASLI WARGA
        </span>
        <h2 className="text-xl font-bold leading-snug text-[#1C1917]">
          {room.question?.crewQuestion}
        </h2>
      </div>

      {/* All Players' Answers */}
      <div className="space-y-2">
        <p className="font-mono text-xs font-bold uppercase tracking-wider px-1">
          BARANG BUKTI JAWABAN ({players.length} PEMAIN)
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {players.map((player) => {
            const ans = room.answers?.[player.id];
            return (
              <div
                key={player.id}
                className={`card-tactile p-3.5 flex flex-col justify-between ${
                  player.id === uid ? 'bg-[#FEF9C3]' : ''
                }`}
              >
                <span className="text-xs font-bold text-[#57534E] truncate">
                  {player.name}
                  {player.id === uid ? ' (Kamu)' : ''}
                </span>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-extrabold text-[#1C1917]">
                    {ans !== undefined ? ans : '—'}
                  </span>
                  {ans !== undefined && (
                    <span className="font-mono text-xs font-bold text-[#57534E]">
                      {unit}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card-tactile p-3.5 text-xs text-[#57534E] text-center">
        Interogasi langsung temanmu! Siapa yang angkanya paling mencurigakan
        atau alasannya paling ngeles?
      </div>

      {isHost ? (
        <button
          type="button"
          onClick={onProceedToVoting}
          className="btn-tactile w-full bg-[#DC2626] text-[#FCF9F3] font-bold py-4 text-base flex items-center justify-center gap-2 cursor-pointer"
        >
          LANJUT KE VOTING
          <ArrowRight className="w-5 h-5" />
        </button>
      ) : (
        <div className="card-tactile p-3.5 text-center font-mono text-xs font-bold text-[#57534E]">
          MENUNGGU HOST MEMBUKA VOTING...
        </div>
      )}
    </div>
  );
}
