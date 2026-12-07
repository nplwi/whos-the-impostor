import { useState } from 'react';
import { CheckCircle2, Clock, Fingerprint, Gavel } from 'lucide-react';
import type { RoomData } from '../types/game';

interface VotingScreenProps {
  room: RoomData;
  uid: string;
  onSubmitVote: (targetId: string) => Promise<void>;
}

export function VotingScreen({ room, uid, onSubmitVote }: VotingScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const players = Object.values(room.players || {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const myVote = room.votes?.[uid];
  const hasVoted = myVote !== undefined;
  const votedCount = players.filter((p) => room.votes?.[p.id] !== undefined).length;
  const unit = room.question?.unit || '';

  const handleConfirmVote = async () => {
    if (!selectedId || hasVoted || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitVote(selectedId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-xs font-extrabold uppercase bg-[#1C1917] text-[#FCF9F3] px-2.5 py-1">
          RONDE {room.currentRound} / {room.totalRounds}
        </span>
        <span className="font-mono text-xs font-bold text-[#DC2626] flex items-center gap-1">
          <Gavel className="w-3.5 h-3.5" />
          SIDANG VOTING ({votedCount}/{players.length})
        </span>
      </div>

      <div className="card-manila p-4">
        <p className="font-mono text-[11px] font-bold uppercase text-[#57534E]">
          PERTANYAAN WARGA
        </p>
        <p className="font-bold text-base mt-0.5">{room.question?.crewQuestion}</p>
      </div>

      {!hasVoted ? (
        <div className="space-y-3">
          <p className="font-mono text-xs font-bold uppercase tracking-wider px-1">
            PILIH TERSANGKA IMPOSTOR:
          </p>
          <div className="space-y-2">
            {players.map((player) => {
              const isSelf = player.id === uid;
              const isSelected = selectedId === player.id;
              const ans = room.answers?.[player.id];
              return (
                <button
                  key={player.id}
                  type="button"
                  disabled={isSelf}
                  onClick={() => setSelectedId(player.id)}
                  className={`btn-tactile w-full p-3.5 flex items-center justify-between text-left cursor-pointer ${
                    isSelected
                      ? 'bg-[#DC2626] text-[#FCF9F3]'
                      : isSelf
                        ? 'bg-[#EFE6D5] opacity-50'
                        : 'bg-[#FCF9F3] text-[#1C1917]'
                  }`}
                >
                  <div>
                    <p className="font-bold text-base">
                      {player.name}
                      {isSelf && (
                        <span className="ml-1.5 font-mono text-xs">(Kamu)</span>
                      )}
                    </p>
                    <p
                      className={`font-mono text-xs ${
                        isSelected ? 'text-[#FEE2E2]' : 'text-[#57534E]'
                      }`}
                    >
                      Jawaban: {ans !== undefined ? `${ans} ${unit}` : '—'}
                    </p>
                  </div>
                  <Fingerprint className="w-5 h-5 shrink-0" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!selectedId || submitting}
            onClick={handleConfirmVote}
            className="btn-tactile w-full bg-[#EAB308] text-[#1C1917] font-bold py-4 text-base cursor-pointer"
          >
            {submitting ? 'MENGIRIM SUARA...' : 'KIRIM TUDUHAN'}
          </button>
        </div>
      ) : (
        <div className="card-tactile p-5 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
          <p className="font-bold text-base">
            Kamu menuduh{' '}
            <span className="text-[#DC2626]">
              {room.players?.[myVote]?.name || 'Pemain'}
            </span>
          </p>
          <p className="text-xs text-[#57534E]">
            Menunggu pemain lain selesai memilih...
          </p>
        </div>
      )}

      {/* Voting status */}
      <div className="card-tactile p-3.5">
        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => {
            const voted = room.votes?.[p.id] !== undefined;
            return (
              <div
                key={p.id}
                className={`px-2.5 py-2 border-2 border-[#1C1917] flex items-center justify-between text-xs font-bold ${
                  voted ? 'bg-[#DCFCE7]' : 'bg-[#FCF9F3]'
                }`}
              >
                <span className="truncate">{p.name}</span>
                {voted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-[#57534E] shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
