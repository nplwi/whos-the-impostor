import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, ArrowRight, LogOut, RotateCcw, Trophy } from 'lucide-react';
import type { Player, RoomData } from '../types/game';

interface ResultScreenProps {
  room: RoomData;
  uid: string;
  onNextRound: () => void;
  onResetToLobby: () => void;
  onLeaveRoom: () => void;
}

function getFunnyTitles(players: Player[]) {
  if (players.length === 0) return [];
  const titles: { title: string; winner: Player; desc: string }[] = [];

  const bestNgeles = [...players].sort(
    (a, b) => (b.survivedImpostorCount || 0) - (a.survivedImpostorCount || 0)
  )[0];
  if (bestNgeles && (bestNgeles.survivedImpostorCount || 0) > 0) {
    titles.push({
      title: 'Si Paling Jago Ngeles',
      winner: bestNgeles,
      desc: `Lolos sebagai Impostor ${bestNgeles.survivedImpostorCount}x`,
    });
  }

  const bestDetective = [...players].sort(
    (a, b) => (b.correctVoteCount || 0) - (a.correctVoteCount || 0)
  )[0];
  if (bestDetective && (bestDetective.correctVoteCount || 0) > 0) {
    titles.push({
      title: 'Detektif Tongkrongan',
      winner: bestDetective,
      desc: `Menebak Impostor tepat ${bestDetective.correctVoteCount}x`,
    });
  }

  const mostSuspected = [...players].sort(
    (a, b) => (b.suspectedCount || 0) - (a.suspectedCount || 0)
  )[0];
  if (mostSuspected && (mostSuspected.suspectedCount || 0) > 0) {
    titles.push({
      title: 'Tersangka Abadi',
      winner: mostSuspected,
      desc: `Dituduh paling sering (${mostSuspected.suspectedCount} suara)`,
    });
  }

  return titles;
}

export function ResultScreen({
  room,
  uid,
  onNextRound,
  onResetToLobby,
  onLeaveRoom,
}: ResultScreenProps) {
  const isHost = room.hostId === uid;
  const isGameOver = room.status === 'GAME_OVER';
  const result = room.roundResult;

  const players = Object.values(room.players || {});
  const sortedByScore = [...players].sort((a, b) => b.score - a.score);

  const impostor = result ? room.players?.[result.impostorId] : null;
  const caught = result?.impostorCaught ?? false;

  useEffect(() => {
    if (isGameOver || caught) {
      confetti({
        particleCount: isGameOver ? 90 : 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#DC2626', '#EAB308', '#1C1917', '#FCF9F3'],
      });
    }
  }, [isGameOver, caught, room.currentRound]);

  if (isGameOver) {
    const champion = sortedByScore[0];
    const funnyTitles = getFunnyTitles(players);

    return (
      <div className="space-y-4">
        <div className="card-tactile p-6 text-center bg-[#EFE6D5] space-y-2">
          <div className="inline-block border-2 border-[#1C1917] bg-[#EAB308] px-3 py-1 font-mono text-xs font-extrabold uppercase">
            REKAP AKHIR // {room.totalRounds} RONDE SELESAI
          </div>
          <Trophy className="w-12 h-12 mx-auto text-[#1C1917] mt-2" />
          <h2 className="text-2xl font-bold">
            Juara Meja: {champion?.name || '—'}
          </h2>
          <p className="font-mono text-lg font-extrabold text-[#DC2626]">
            {champion?.score || 0} POIN
          </p>
        </div>

        {/* Funny Awards */}
        {funnyTitles.length > 0 && (
          <div className="card-tactile p-4 space-y-2.5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#EAB308]" />
              GELAR KHUSUS TONGKRONGAN
            </p>
            <div className="space-y-2">
              {funnyTitles.map((item) => (
                <div
                  key={item.title}
                  className="bg-[#EFE6D5] border-2 border-[#1C1917] p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-sm">{item.title}</p>
                    <p className="text-xs text-[#57534E]">{item.desc}</p>
                  </div>
                  <span className="font-mono text-xs font-extrabold bg-[#FCF9F3] border border-[#1C1917] px-2 py-1">
                    {item.winner.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Final Leaderboard */}
        <div className="card-tactile p-4 space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-wider">
            KLASEMEN AKHIR
          </p>
          {sortedByScore.map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center justify-between px-3 py-2.5 border-2 border-[#1C1917] ${
                idx === 0 ? 'bg-[#FEF9C3]' : 'bg-[#FCF9F3]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-sm font-extrabold w-5">
                  #{idx + 1}
                </span>
                <span className="font-bold text-sm">{p.name}</span>
              </div>
              <span className="font-mono text-sm font-extrabold">
                {p.score} pts
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          {isHost ? (
            <button
              type="button"
              onClick={onResetToLobby}
              className="btn-tactile w-full bg-[#EAB308] text-[#1C1917] font-bold py-4 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              MAIN LAGI (KEMBALI KE LOBBY)
            </button>
          ) : (
            <div className="card-tactile p-3 text-center font-mono text-xs font-bold text-[#57534E]">
              Menunggu Host memulai permainan baru...
            </div>
          )}

          <button
            type="button"
            onClick={onLeaveRoom}
            className="btn-tactile w-full bg-[#FCF9F3] text-[#DC2626] font-bold py-3 flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            KELUAR ROOM
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-xs font-extrabold uppercase bg-[#1C1917] text-[#FCF9F3] px-2.5 py-1">
          HASIL RONDE {room.currentRound} / {room.totalRounds}
        </span>
      </div>

      {/* Stamp Reveal */}
      <div className="card-tactile p-5 text-center space-y-3 overflow-hidden">
        <div
          className={`animate-stamp inline-block border-4 px-4 py-1.5 font-mono text-2xl font-extrabold tracking-widest uppercase ${
            caught
              ? 'border-[#DC2626] text-[#DC2626] bg-[#FEE2E2]'
              : 'border-[#1C1917] text-[#1C1917] bg-[#EAB308]'
          }`}
        >
          {caught ? 'TERTANGKAP!' : 'LOLOS!'}
        </div>

        <div>
          <p className="text-xs font-mono uppercase text-[#57534E]">
            IMPOSTOR RONDE INI ADALAH:
          </p>
          <p className="text-2xl font-extrabold text-[#DC2626] mt-0.5">
            {impostor?.name || '—'}
          </p>
          <p className="text-xs text-[#57534E] mt-1">
            {caught
              ? 'Warga berhasil menebak! Semua Warga +100 poin.'
              : 'Warga terkecoh! Impostor mendapat +200 poin.'}
          </p>
        </div>
      </div>

      {/* Question Comparison */}
      <div className="card-manila p-4 space-y-3 text-sm">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase text-[#57534E]">
            PERTANYAAN ASLI WARGA
          </p>
          <p className="font-bold">{room.question?.crewQuestion}</p>
        </div>
        <div className="border-t-2 border-dashed border-[#1C1917]/25 pt-2.5">
          <p className="font-mono text-[10px] font-bold uppercase text-[#DC2626]">
            PERTANYAAN JEBAKAN IMPOSTOR
          </p>
          <p className="font-bold text-[#991B1B]">
            {room.question?.impostorQuestion}
          </p>
        </div>
      </div>

      {/* Scoreboard & Vote Breakdown */}
      <div className="card-tactile p-4 space-y-2">
        <p className="font-mono text-xs font-bold uppercase tracking-wider">
          SKOR SEMENTARA
        </p>
        {sortedByScore.map((p) => {
          const votesGot = result?.voteCounts?.[p.id] || 0;
          const pts = result?.pointsAwarded?.[p.id] || 0;
          const isImp = p.id === result?.impostorId;
          return (
            <div
              key={p.id}
              className={`flex items-center justify-between px-3 py-2 border-2 border-[#1C1917] ${
                isImp ? 'bg-[#FEE2E2]' : 'bg-[#FCF9F3]'
              }`}
            >
              <div>
                <p className="font-bold text-sm">
                  {p.name}
                  {isImp && (
                    <span className="ml-1.5 font-mono text-[10px] bg-[#DC2626] text-white px-1.5 py-0.5">
                      IMPOSTOR
                    </span>
                  )}
                </p>
                <p className="font-mono text-[11px] text-[#57534E]">
                  {votesGot} suara tuduhan
                </p>
              </div>
              <div className="text-right font-mono">
                <p className="text-sm font-extrabold">{p.score} pts</p>
                {pts > 0 && (
                  <p className="text-[11px] font-bold text-emerald-700">
                    +{pts}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isHost ? (
        <button
          type="button"
          onClick={onNextRound}
          className="btn-tactile w-full bg-[#1C1917] text-[#FCF9F3] font-bold py-4 flex items-center justify-center gap-2 cursor-pointer"
        >
          {room.currentRound >= room.totalRounds
            ? 'LIHAT REKAP AKHIR'
            : 'RONDE BERIKUTNYA'}
          <ArrowRight className="w-5 h-5" />
        </button>
      ) : (
        <div className="card-tactile p-3.5 text-center font-mono text-xs font-bold text-[#57534E]">
          MENUNGGU HOST LANJUT KE RONDE BERIKUTNYA...
        </div>
      )}
    </div>
  );
}
