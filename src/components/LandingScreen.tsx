import { useState, type FormEvent } from 'react';
import { AlertTriangle, KeyRound, Plus, Search, ShieldAlert } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';

interface LandingScreenProps {
  loading: boolean;
  error: string | null;
  onClearError: () => void;
  onCreateRoom: (name: string) => void;
  onJoinRoom: (code: string, name: string) => void;
}

export function LandingScreen({
  loading,
  error,
  onClearError,
  onCreateRoom,
  onJoinRoom,
}: LandingScreenProps) {
  const [name, setName] = useState(() => localStorage.getItem('impostor_name') || '');
  const [joinCode, setJoinCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 4);
  });

  const saveName = (val: string) => {
    setName(val);
    localStorage.setItem('impostor_name', val);
    if (error) onClearError();
  };

  const handleCreate = () => {
    onCreateRoom(name);
  };

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    onJoinRoom(joinCode, name);
  };

  return (
    <div className="space-y-5">
      {/* Header Dossier */}
      <div className="card-tactile p-5 relative overflow-hidden">
        <div className="inline-block border-2 border-[#DC2626] text-[#DC2626] font-mono text-[11px] font-extrabold tracking-widest px-2 py-0.5 uppercase -rotate-2 mb-3">
          BERKAS RAHASIA // TONGKRONGAN
        </div>
        <h1 className="text-3xl font-bold tracking-tight leading-none text-[#1C1917]">
          WHO&apos;S THE IMPOSTOR?
        </h1>
        <p className="mt-2 text-sm text-[#57534E] leading-snug">
          Semua dapat pertanyaan angka yang sama—kecuali{' '}
          <span className="font-bold text-[#DC2626]">1 Impostor</span> yang dapat
          pertanyaan jebakan. Tebak siapa yang paling mencurigakan!
        </p>
      </div>

      {!isFirebaseConfigured && (
        <div className="card-manila p-4 border-[#DC2626] flex gap-3 items-start text-sm">
          <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-[#DC2626]">Firebase Belum Dikonfigurasi</p>
            <p className="text-[#57534E] text-xs mt-1">
              Salin <code className="font-mono bg-white px-1 border border-[#1C1917]">.env.example</code> ke{' '}
              <code className="font-mono bg-white px-1 border border-[#1C1917]">.env</code> lalu isi kredensial Firebase Realtime Database &amp; Anonymous Auth.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-[#FEE2E2] border-2 border-[#DC2626] p-3 text-sm font-semibold text-[#991B1B] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Nickname & Actions */}
      <div className="card-tactile p-5 space-y-5">
        <div>
          <label
            htmlFor="player-name"
            className="block font-mono text-xs font-bold uppercase tracking-wider mb-1.5"
          >
            Nama Panggilan Detektif
          </label>
          <input
            id="player-name"
            type="text"
            maxLength={18}
            placeholder="cth: Budi, Caca, Mas Kos"
            value={name}
            onChange={(e) => saveName(e.target.value)}
            className="input-tactile w-full px-3.5 py-3 text-base font-semibold placeholder:text-[#A8A29E]"
          />
        </div>

        <button
          type="button"
          disabled={loading || !name.trim()}
          onClick={handleCreate}
          className="btn-tactile w-full bg-[#EAB308] text-[#1C1917] font-bold py-3.5 px-4 flex items-center justify-center gap-2 text-base cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          {loading ? 'MEMBUAT MEJA...' : 'BUAT ROOM BARU'}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t-2 border-dashed border-[#1C1917]/30" />
          <span className="mx-3 font-mono text-xs font-bold text-[#57534E] uppercase">
            atau gabung room
          </span>
          <div className="flex-grow border-t-2 border-dashed border-[#1C1917]/30" />
        </div>

        <form onSubmit={handleJoin} className="flex gap-2.5">
          <div className="relative flex-1">
            <KeyRound className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              maxLength={4}
              placeholder="KOP4"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                if (error) onClearError();
              }}
              className="input-tactile w-full pl-9 pr-3 py-3 font-mono text-lg font-extrabold tracking-[0.25em] uppercase placeholder:tracking-normal placeholder:font-normal placeholder:text-[#A8A29E]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !name.trim() || joinCode.length !== 4}
            className="btn-tactile bg-[#1C1917] text-[#FCF9F3] font-bold px-5 py-3 flex items-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            GABUNG
          </button>
        </form>
      </div>

      {/* Mini Rules */}
      <div className="card-manila p-4 text-xs text-[#57534E] space-y-1.5">
        <p className="font-mono font-bold text-[#1C1917] uppercase tracking-wider">
          Prosedur Interogasi:
        </p>
        <p>1. Minimal 3 pemain di satu meja.</p>
        <p>2. Tahan kartu untuk mengintip pertanyaan rahasiamu, lalu isi jawaban angka.</p>
        <p>3. Diskusikan keanehan angka temanmu dan voting siapa Impostor-nya!</p>
      </div>
    </div>
  );
}
