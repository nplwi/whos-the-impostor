import { useCallback, useEffect, useState } from 'react';
import {
  get,
  onValue,
  ref,
  runTransaction,
  set,
  update,
} from 'firebase/database';
import { db, ensureSignedIn, isFirebaseConfigured } from '../lib/firebase';
import { leaveRoomExplicitly, setupRoomPresence } from '../lib/roomPresence';
import { QUESTION_BANK, type QuestionPair } from '../data/questions';
import type { CustomQuestionPair, Player, RoomData, RoundResult } from '../types/game';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

function pickNextQuestion(
  usedIds: string[],
  customQuestions?: Record<string, CustomQuestionPair>
): QuestionPair {
  const usedSet = new Set(usedIds);

  // Prioritize unused custom questions submitted in this room
  if (customQuestions) {
    const unusedCustom = Object.values(customQuestions).filter(
      (q) => !usedSet.has(q.id)
    );
    if (unusedCustom.length > 0) {
      const chosen = unusedCustom[Math.floor(Math.random() * unusedCustom.length)];
      return {
        id: chosen.id,
        crewQuestion: chosen.crewQuestion,
        impostorQuestion: chosen.impostorQuestion,
        unit: chosen.unit,
      };
    }
  }

  const unusedBank = QUESTION_BANK.filter((q) => !usedSet.has(q.id));
  const pool = unusedBank.length > 0 ? unusedBank : QUESTION_BANK;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickRandomImpostor(players: Player[], previousImpostorId?: string | null): string {
  const active = players.filter((p) => p.connected);
  const candidates = active.length >= 3 ? active : players;
  if (candidates.length > 1 && previousImpostorId) {
    const filtered = candidates.filter((p) => p.id !== previousImpostorId);
    if (filtered.length > 0) {
      return filtered[Math.floor(Math.random() * filtered.length)].id;
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)].id;
}

export function useRoom() {
  const [uid, setUid] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(() => {
    return sessionStorage.getItem('impostor_room_code');
  });
  const [room, setRoom] = useState<RoomData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Persist roomCode in sessionStorage so refresh reconnects cleanly
  useEffect(() => {
    if (roomCode) {
      sessionStorage.setItem('impostor_room_code', roomCode);
    } else {
      sessionStorage.removeItem('impostor_room_code');
    }
  }, [roomCode]);

  // Subscribe to room updates and configure onDisconnect
  useEffect(() => {
    if (!roomCode || !db || !isFirebaseConfigured) {
      return;
    }

    let cancelled = false;
    const roomRef = ref(db, `rooms/${roomCode}`);

    const unsubscribe = onValue(
      roomRef,
      (snapshot) => {
        if (cancelled) return;
        if (!snapshot.exists()) {
          setRoom(null);
          setRoomCode(null);
          setError('Room sudah ditutup atau tidak ditemukan.');
          return;
        }
        setRoom(snapshot.val() as RoomData);
      },
      (err) => {
        if (cancelled) return;
        setError(err.message);
      }
    );

    // Ensure auth so uid is available for presence & room actions
    ensureSignedIn()
      .then((user) => {
        if (cancelled) return;
        setUid(user.uid);
      })
      .catch(() => {
        // Handled on explicit actions
      });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [roomCode]);

  // Setup presence, dynamic onDisconnect, and automatic host migration
  useEffect(() => {
    if (!roomCode || !uid || !isFirebaseConfigured) {
      return;
    }
    return setupRoomPresence(roomCode, uid);
  }, [roomCode, uid]);

  const createRoom = useCallback(async (playerName: string) => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setError('Masukkan nama panggilan dulu!');
      return;
    }
    if (!db || !isFirebaseConfigured) {
      setError('Firebase belum dikonfigurasi. Cek file .env.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const user = await ensureSignedIn();
      setUid(user.uid);

      let newCode = generateRoomCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const existing = await get(ref(db, `rooms/${newCode}`));
        if (!existing.exists()) break;
        newCode = generateRoomCode();
      }

      const initialRoom: RoomData = {
        roomCode: newCode,
        status: 'LOBBY',
        hostId: user.uid,
        totalRounds: 5,
        currentRound: 0,
        impostorId: null,
        question: null,
        usedQuestionIds: [],
        createdAt: Date.now(),
        players: {
          [user.uid]: {
            id: user.uid,
            name: trimmed,
            score: 0,
            isHost: true,
            connected: true,
            joinedAt: Date.now(),
            survivedImpostorCount: 0,
            correctVoteCount: 0,
            suspectedCount: 0,
          },
        },
      };

      await set(ref(db, `rooms/${newCode}`), initialRoom);
      setRoomCode(newCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat room.');
    } finally {
      setLoading(false);
    }
  }, []);

  const joinRoom = useCallback(async (codeInput: string, playerName: string) => {
    const cleanCode = codeInput.trim().toUpperCase();
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setError('Masukkan nama panggilan dulu!');
      return;
    }
    if (cleanCode.length !== 4) {
      setError('Kode room harus 4 karakter!');
      return;
    }
    if (!db || !isFirebaseConfigured) {
      setError('Firebase belum dikonfigurasi. Cek file .env.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const user = await ensureSignedIn();
      setUid(user.uid);

      const roomRef = ref(db, `rooms/${cleanCode}`);
      const snap = await get(roomRef);
      if (!snap.exists()) {
        setError(`Room "${cleanCode}" tidak ditemukan.`);
        return;
      }

      const data = snap.val() as RoomData;
      const existingPlayer = data.players?.[user.uid];

      if (data.status !== 'LOBBY' && !existingPlayer) {
        setError('Permainan sudah berjalan. Tunggu ronde selesai atau buat room baru.');
        return;
      }

      if (existingPlayer) {
        await update(ref(db, `rooms/${cleanCode}/players/${user.uid}`), {
          name: trimmedName,
          connected: true,
        });
      } else {
        const newPlayer: Player = {
          id: user.uid,
          name: trimmedName,
          score: 0,
          isHost: false,
          connected: true,
          joinedAt: Date.now(),
          survivedImpostorCount: 0,
          correctVoteCount: 0,
          suspectedCount: 0,
        };
        await set(ref(db, `rooms/${cleanCode}/players/${user.uid}`), newPlayer);
      }

      setRoomCode(cleanCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung ke room.');
    } finally {
      setLoading(false);
    }
  }, []);

  const leaveRoom = useCallback(async () => {
    if (db && roomCode && uid) {
      try {
        await leaveRoomExplicitly(roomCode, uid);
      } catch {
        // Ignore cleanup errors on leave
      }
    }
    setRoomCode(null);
    setRoom(null);
  }, [roomCode, uid]);

  const setTotalRounds = useCallback(
    async (rounds: 3 | 5 | 7) => {
      if (!db || !roomCode) return;
      await update(ref(db, `rooms/${roomCode}`), { totalRounds: rounds });
    },
    [roomCode]
  );

  const submitCustomQuestion = useCallback(
    async (crewQuestion: string, impostorQuestion: string, unit: string) => {
      if (!db || !roomCode || !uid || !room) return;
      const me = room.players?.[uid];
      if (!me) return;

      const custom: CustomQuestionPair = {
        id: `custom_${uid}`,
        authorId: uid,
        authorName: me.name,
        crewQuestion: crewQuestion.trim(),
        impostorQuestion: impostorQuestion.trim(),
        unit: unit.trim() || 'angka',
      };

      await set(ref(db, `rooms/${roomCode}/customQuestions/${uid}`), custom);
    },
    [roomCode, uid, room]
  );

  const startGame = useCallback(async () => {
    if (!db || !roomCode || !room) return;
    const playersList = Object.values(room.players || {});
    const activePlayers = playersList.filter((p) => p.connected);
    if (activePlayers.length < 3) {
      setError('Minimal 3 pemain aktif untuk memulai permainan!');
      return;
    }

    const usedIds = room.usedQuestionIds || [];
    const nextQ = pickNextQuestion(usedIds, room.customQuestions);
    const impostorId = pickRandomImpostor(activePlayers, null);

    await update(ref(db, `rooms/${roomCode}`), {
      status: 'ANSWERING',
      currentRound: 1,
      impostorId,
      question: nextQ,
      usedQuestionIds: [...usedIds, nextQ.id],
      answers: null,
      votes: null,
      roundResult: null,
    });
  }, [roomCode, room]);

  const submitAnswer = useCallback(
    async (value: number) => {
      if (!db || !roomCode || !uid) return;
      const roomRef = ref(db, `rooms/${roomCode}`);

      await runTransaction(roomRef, (current: RoomData | null) => {
        if (!current || current.status !== 'ANSWERING') return current;
        const answers = { ...(current.answers || {}) };
        if (answers[uid] !== undefined) return current; // Prevent double submit

        answers[uid] = value;
        current.answers = answers;

        const players = Object.values(current.players || {});
        const activePlayers = players.filter((p) => p.connected);
        const targetPlayers = activePlayers.length >= 2 ? activePlayers : players;

        const allAnswered = targetPlayers.every((p) => answers[p.id] !== undefined);
        if (allAnswered) {
          current.status = 'DISCUSSING';
        }
        return current;
      });
    },
    [roomCode, uid]
  );

  const proceedToVoting = useCallback(async () => {
    if (!db || !roomCode) return;
    await update(ref(db, `rooms/${roomCode}`), {
      status: 'VOTING',
      votes: null,
    });
  }, [roomCode]);

  const submitVote = useCallback(
    async (targetId: string) => {
      if (!db || !roomCode || !uid) return;
      const roomRef = ref(db, `rooms/${roomCode}`);

      await runTransaction(roomRef, (current: RoomData | null) => {
        if (!current || current.status !== 'VOTING') return current;
        const votes = { ...(current.votes || {}) };
        if (votes[uid] !== undefined) return current; // Prevent double vote

        votes[uid] = targetId;
        current.votes = votes;

        const playersMap = current.players || {};
        const players = Object.values(playersMap);
        const activePlayers = players.filter((p) => p.connected);
        const targetPlayers = activePlayers.length >= 2 ? activePlayers : players;

        const allVoted = targetPlayers.every((p) => votes[p.id] !== undefined);
        if (allVoted && current.roundResult?.round !== current.currentRound) {
          const voteCounts: Record<string, number> = {};
          Object.values(votes).forEach((votedId) => {
            voteCounts[votedId] = (voteCounts[votedId] || 0) + 1;
          });

          const maxVotes = Math.max(0, ...Object.values(voteCounts));
          const topVotedIds = Object.keys(voteCounts).filter(
            (id) => voteCounts[id] === maxVotes
          );

          const impostorId = current.impostorId || '';
          const impostorCaught =
            topVotedIds.length === 1 && topVotedIds[0] === impostorId;

          const pointsAwarded: Record<string, number> = {};
          const updatedPlayers: Record<string, Player> = { ...playersMap };

          Object.keys(updatedPlayers).forEach((pid) => {
            const p = { ...updatedPlayers[pid] };
            const gotVotes = voteCounts[pid] || 0;
            p.suspectedCount = (p.suspectedCount || 0) + gotVotes;

            if (pid === impostorId) {
              if (!impostorCaught) {
                p.score = (p.score || 0) + 200;
                p.survivedImpostorCount = (p.survivedImpostorCount || 0) + 1;
                pointsAwarded[pid] = 200;
              } else {
                pointsAwarded[pid] = 0;
              }
            } else {
              if (votes[pid] === impostorId) {
                p.correctVoteCount = (p.correctVoteCount || 0) + 1;
              }
              if (impostorCaught) {
                p.score = (p.score || 0) + 100;
                pointsAwarded[pid] = 100;
              } else {
                pointsAwarded[pid] = 0;
              }
            }
            updatedPlayers[pid] = p;
          });

          const result: RoundResult = {
            round: current.currentRound,
            impostorId,
            impostorCaught,
            topVotedIds,
            voteCounts,
            pointsAwarded,
          };

          current.players = updatedPlayers;
          current.roundResult = result;
          current.status = 'RESULT';
        }
        return current;
      });
    },
    [roomCode, uid]
  );

  const nextRound = useCallback(async () => {
    if (!db || !roomCode || !room) return;
    if (room.currentRound >= room.totalRounds) {
      await update(ref(db, `rooms/${roomCode}`), {
        status: 'GAME_OVER',
      });
      return;
    }

    const playersList = Object.values(room.players || {});
    const usedIds = room.usedQuestionIds || [];
    const nextQ = pickNextQuestion(usedIds, room.customQuestions);
    const nextImpostor = pickRandomImpostor(playersList, room.impostorId);

    await update(ref(db, `rooms/${roomCode}`), {
      status: 'ANSWERING',
      currentRound: room.currentRound + 1,
      impostorId: nextImpostor,
      question: nextQ,
      usedQuestionIds: [...usedIds, nextQ.id],
      answers: null,
      votes: null,
      roundResult: null,
    });
  }, [roomCode, room]);

  const resetToLobby = useCallback(async () => {
    if (!db || !roomCode || !room) return;
    const resetPlayers: Record<string, Player> = {};
    Object.values(room.players || {}).forEach((p) => {
      resetPlayers[p.id] = {
        ...p,
        score: 0,
        survivedImpostorCount: 0,
        correctVoteCount: 0,
        suspectedCount: 0,
      };
    });

    await update(ref(db, `rooms/${roomCode}`), {
      status: 'LOBBY',
      currentRound: 0,
      impostorId: null,
      question: null,
      answers: null,
      votes: null,
      roundResult: null,
      players: resetPlayers,
    });
  }, [roomCode, room]);

  const claimHost = useCallback(async () => {
    if (!db || !roomCode || !uid || !room) return;
    const oldHostId = room.hostId;
    const updates: Record<string, unknown> = {
      hostId: uid,
      [`players/${uid}/isHost`]: true,
    };
    if (oldHostId && room.players?.[oldHostId]) {
      updates[`players/${oldHostId}/isHost`] = false;
    }
    await update(ref(db, `rooms/${roomCode}`), updates);
  }, [roomCode, uid, room]);

  return {
    uid,
    roomCode,
    room: roomCode ? room : null,
    loading,
    error,
    setError,
    createRoom,
    joinRoom,
    leaveRoom,
    setTotalRounds,
    submitCustomQuestion,
    startGame,
    submitAnswer,
    proceedToVoting,
    submitVote,
    nextRound,
    resetToLobby,
    claimHost,
  };
}
