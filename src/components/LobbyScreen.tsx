import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Play,
  PlusCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { RoomData } from '../types/game';

interface LobbyScreenProps {
  room: RoomData;
  uid: string;
  onSetRounds: (rounds: 3 | 5 | 7) => void;
  onSubmitCustomQuestion: (
    crewQuestion: string,
    impostorQuestion: string,
    unit: string
  ) => Promise<void>;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onClaimHost: () => void;
}

export function LobbyScreen({
  room,
  uid,
  onSetRounds,
  onSubmitCustomQuestion,
  onStartGame,
  onLeaveRoom,
  onClaimHost,
}: LobbyScreenProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [crewQ, setCrewQ] = useState('');
  const [impostorQ, setImpostorQ] = useState('');
  const [unit, setUnit] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  const isHost = room.hostId === uid;
  const players = Object.values(room.players || {}).sort(
    (a, b) => a.joinedAt - b.joinedAt
  );
  const connectedPlayers = players.filter((p) => p.connected);
  const hostConnected = room.players?.[room.hostId]?.connected ?? false;
  const myCustomQuestion = room.customQuestions?.[uid];
  const customCount = Object.keys(room.customQuestions || {}).length;

  const copyRoomCode = async () => {
    await navigator.clipboard.writeText(room.roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!crewQ.trim() || !impostorQ.trim()) return;
    setSavingCustom(true);
    try {
      await onSubmitCustomQuestion(crewQ, impostorQ, unit || 'angka');
      setShowCustomForm(false);
    } finally {
      setSavingCustom(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Room Code Card */}
      <div className="card-tactile p-5 text-center relative">
        <div className="flex justify-between items-center mb-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#57534E]">
            KODE MEJA INTEROGASI
          </span>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="text-xs font-mono font-bold text-[#DC2626] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            KELUAR
          </button>
        </div>

        <div className="my-2 py-3 bg-[#EFE6D5] border-2 border-[#1C1917] font-mono text-5xl font-extrabold tracking-[0.25em] text-[#1C1917] select-all">
          {room.roomCode}
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <button
            type="button"
            onClick={copyRoomCode}
            className="btn-tactile bg-[#FCF9F3] py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedCode ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" /> TERSALIN
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> SALIN KODE
              </>
            )}
          </button>
          <button
            type="button"
            onClick={copyInviteLink}
            className="btn-tactile bg-[#FCF9F3] py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" /> LINK TERSALIN
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" /> SALIN TAUTAN
              </>
            )}
          </button>
        </div>
      </div>

      {/* Host disconnected warning */}
      {!hostConnected && !isHost && (
        <div className="card-manila p-3.5 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-[#991B1B]">
            Host sedang terputus koneksi.
          </p>
          <button
            type="button"
            onClick={onClaimHost}
            className="btn-tactile bg-[#EAB308] text-xs font-bold px-3 py-1.5 shrink-0 cursor-pointer"
          >
            Ambil Alih Host
          </button>
        </div>
      )}

      {/* Player List */}
      <div className="card-tactile p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            PESERTA ({connectedPlayers.length} AKTIF)
          </h2>
          {connectedPlayers.length < 3 && (
            <span className="font-mono text-[11px] font-bold text-[#DC2626]">
              Butuh min. 3 pemain
            </span>
          )}
        </div>

        <div className="space-y-2">
          {players.map((player) => (
            <div
              key={player.id}
              className={`flex items-center justify-between px-3 py-2.5 border-2 border-[#1C1917] ${
                player.id === uid ? 'bg-[#FEF9C3]' : 'bg-[#FCF9F3]'
              } ${!player.connected ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full border border-[#1C1917] ${
                    player.connected ? 'bg-emerald-500' : 'bg-stone-400'
                  }`}
                />
                <span className="font-bold text-sm">
                  {player.name}
                  {player.id === uid && (
                    <span className="ml-1.5 font-mono text-[10px] text-[#57534E]">
                      (KAMU)
                    </span>
                  )}
                </span>
              </div>
              {player.isHost && (
                <span className="inline-flex items-center gap-1 bg-[#EAB308] border border-[#1C1917] px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase">
                  <Crown className="w-3 h-3" /> HOST
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Round Settings */}
      <div className="card-tactile p-4">
        <div className="flex items-center justify-between mb-2.5">
          <span className="font-mono text-xs font-bold uppercase tracking-wider">
            JUMLAH RONDE
          </span>
          {!isHost && (
            <span className="font-mono text-[11px] text-[#57534E]">
              Diatur oleh Host
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([3, 5, 7] as const).map((r) => {
            const active = room.totalRounds === r;
            return (
              <button
                key={r}
                type="button"
                disabled={!isHost}
                onClick={() => onSetRounds(r)}
                className={`btn-tactile py-2.5 font-mono text-sm font-extrabold cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-[#FCF9F3]'
                    : 'bg-[#FCF9F3] text-[#1C1917]'
                }`}
              >
                {r} RONDE
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Question Contribution */}
      <div className="card-manila p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" />
              Sumbang Soal Kustom ({customCount} masuk)
            </h3>
            <p className="text-xs text-[#57534E]">
              Opsional: Tiap pemain boleh titip 1 pasang soal sebelum mulai.
            </p>
          </div>
          {!myCustomQuestion && (
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="btn-tactile bg-[#FCF9F3] text-xs font-bold px-3 py-1.5 shrink-0 cursor-pointer"
            >
              {showCustomForm ? 'Tutup' : 'Tambah'}
            </button>
          )}
        </div>

        {myCustomQuestion && (
          <div className="bg-[#FCF9F3] border-2 border-[#1C1917] p-2.5 text-xs flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Soal kustommu sudah tersimpan (satuan:{' '}
              <strong className="font-mono">{myCustomQuestion.unit}</strong>) dan
              akan diprioritaskan!
            </span>
          </div>
        )}

        {showCustomForm && !myCustomQuestion && (
          <form onSubmit={handleCustomSubmit} className="space-y-2.5 pt-1">
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase mb-1">
                Pertanyaan Asli (Warga)
              </label>
              <input
                type="text"
                required
                placeholder="cth: Berapa hari terlama nggak keramas?"
                value={crewQ}
                onChange={(e) => setCrewQ(e.target.value)}
                className="input-tactile w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase mb-1 text-[#DC2626]">
                Pertanyaan Jebakan (Impostor)
              </label>
              <input
                type="text"
                required
                placeholder="cth: Berapa hari idealnya ganti sprei?"
                value={impostorQ}
                onChange={(e) => setImpostorQ(e.target.value)}
                className="input-tactile w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold uppercase mb-1">
                Satuan Jawaban Angka
              </label>
              <input
                type="text"
                required
                placeholder="cth: hari, jam, ribu Rp, kali"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="input-tactile w-full px-3 py-2 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={savingCustom || !crewQ.trim() || !impostorQ.trim()}
              className="btn-tactile w-full bg-[#1C1917] text-[#FCF9F3] text-xs font-bold py-2.5 cursor-pointer"
            >
              {savingCustom ? 'MENYIMPAN...' : 'SIMPAN SOAL KUSTOM'}
            </button>
          </form>
        )}
      </div>

      {/* Start Button */}
      {isHost ? (
        <button
          type="button"
          disabled={connectedPlayers.length < 3}
          onClick={onStartGame}
          className="btn-tactile w-full bg-[#DC2626] text-[#FCF9F3] font-bold py-4 text-base flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          MULAI PERMAINAN
        </button>
      ) : (
        <div className="card-tactile p-3.5 text-center font-mono text-xs font-bold text-[#57534E]">
          MENUNGGU HOST MEMULAI PERMAINAN...
        </div>
      )}
    </div>
  );
}
