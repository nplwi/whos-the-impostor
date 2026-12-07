import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Eye, EyeOff, Lock } from 'lucide-react';
import type { RoomData } from '../types/game';

interface AnsweringScreenProps {
  room: RoomData;
  uid: string;
  onSubmitAnswer: (value: number) => Promise<void>;
}

export function AnsweringScreen({
  room,
  uid,
  onSubmitAnswer,
}: AnsweringScreenProps) {
  const [revealing, setRevealing] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isImpostor = room.impostorId === uid;
  const questionText = isImpostor
    ? room.question?.impostorQuestion
    : room.question?.crewQuestion;
  const unit = room.question?.unit || 'angka';

  const myAnswer = room.answers?.[uid];
  const hasLocked = myAnswer !== undefined;

  const players = Object.values(room.players || {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const answeredCount = players.filter(
    (p) => room.answers?.[p.id] !== undefined
  ).length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (hasLocked || submitting) return;
    const parsed = Number(answerInput);
    if (answerInput.trim() === '' || Number.isNaN(parsed)) return;

    setSubmitting(true);
    try {
      await onSubmitAnswer(parsed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Round Header */}
      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-xs font-extrabold uppercase bg-[#1C1917] text-[#FCF9F3] px-2.5 py-1">
          RONDE {room.currentRound} / {room.totalRounds}
        </span>
        <span className="font-mono text-xs font-bold text-[#57534E]">
          FASE INTEROGASI
        </span>
      </div>

      {/* Hold-to-Reveal Secret Dossier Card */}
      <div
        onPointerDown={() => setRevealing(true)}
        onPointerUp={() => setRevealing(false)}
        onPointerLeave={() => setRevealing(false)}
        onPointerCancel={() => setRevealing(false)}
        onContextMenu={(e) => e.preventDefault()}
        className={`card-tactile p-5 min-h-[190px] flex flex-col justify-between cursor-pointer no-select-touch transition-colors ${
          revealing ? 'bg-[#FEF9C3]' : 'bg-[#EFE6D5]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-extrabold uppercase tracking-wider border border-[#1C1917] px-2 py-0.5 bg-[#FCF9F3]">
            KARTU PERTANYAAN
          </span>
          {revealing ? (
            <Eye className="w-5 h-5 text-[#1C1917]" />
          ) : (
            <EyeOff className="w-5 h-5 text-[#57534E]" />
          )}
        </div>

        {revealing ? (
          <div className="my-4 space-y-2">
            <p className="text-xl font-bold leading-snug text-[#1C1917]">
              {questionText}
            </p>
            <p className="font-mono text-xs font-bold text-[#57534E]">
              Satuan jawaban: <span className="text-[#1C1917]">{unit}</span>
            </p>
          </div>
        ) : (
          <div className="my-5 text-center space-y-2">
            <div className="inline-block border-2 border-[#DC2626] text-[#DC2626] font-mono text-sm font-extrabold px-3 py-1 -rotate-2">
              RAHASIA // JANGAN Dilihat TEMAN
            </div>
            <p className="text-sm font-bold text-[#1C1917]">
              Tekan &amp; tahan kartu ini untuk mengintip pertanyaanmu
            </p>
          </div>
        )}

        <div className="font-mono text-[11px] font-bold text-center text-[#57534E] border-t border-dashed border-[#1C1917]/30 pt-2">
          {revealing ? 'LEPASKAN UNTUK MENYEMBUNYIKAN' : 'TAHAN KARTU UNTUK MEMBACA'}
        </div>
      </div>

      {/* Numeric Answer Input */}
      {!hasLocked ? (
        <form onSubmit={handleSubmit} className="card-tactile p-4 space-y-3">
          <label
            htmlFor="answer-number"
            className="block font-mono text-xs font-bold uppercase tracking-wider"
          >
            JAWABAN ANGKAMU
          </label>
          <div className="flex items-stretch gap-2">
            <input
              id="answer-number"
              type="number"
              step="any"
              inputMode="decimal"
              required
              placeholder="0"
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              className="input-tactile flex-1 px-4 py-3 font-mono text-2xl font-extrabold"
            />
            <div className="bg-[#EFE6D5] border-2 border-[#1C1917] px-3.5 flex items-center font-mono text-sm font-bold text-[#1C1917] shrink-0">
              {unit}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || answerInput.trim() === ''}
            className="btn-tactile w-full bg-[#DC2626] text-[#FCF9F3] font-bold py-3.5 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'MENGUNCI...' : 'KUNCI JAWABAN'}
          </button>
        </form>
      ) : (
        <div className="card-manila p-4 text-center space-y-1">
          <p className="font-mono text-xs font-bold uppercase text-emerald-800 flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> JAWABAN TERKUNCI
          </p>
          <p className="font-mono text-2xl font-extrabold">
            {myAnswer} <span className="text-sm font-bold">{unit}</span>
          </p>
          <p className="text-xs text-[#57534E]">
            Menunggu pemain lain mengunci jawaban...
          </p>
        </div>
      )}

      {/* Submission Progress */}
      <div className="card-tactile p-4">
        <div className="flex items-center justify-between mb-2.5">
          <span className="font-mono text-xs font-bold uppercase">
            STATUS PENGUMPULAN
          </span>
          <span className="font-mono text-xs font-extrabold">
            {answeredCount}/{players.length}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => {
            const done = room.answers?.[p.id] !== undefined;
            return (
              <div
                key={p.id}
                className={`px-2.5 py-2 border-2 border-[#1C1917] flex items-center justify-between text-xs font-bold ${
                  done ? 'bg-[#DCFCE7]' : 'bg-[#FCF9F3]'
                }`}
              >
                <span className="truncate">{p.name}</span>
                {done ? (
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
