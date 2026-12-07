import {
  get,
  onDisconnect,
  onValue,
  ref,
  remove,
  update,
} from 'firebase/database';
import { db } from './firebase';
import type { Player, RoomData } from '../types/game';

function sortPlayersByJoinedAt(playersMap: Record<string, Player>): Player[] {
  return Object.values(playersMap).sort((a, b) => {
    const diff = (a.joinedAt || 0) - (b.joinedAt || 0);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Memantau `.info/connected` dan `rooms/{roomCode}` untuk:
 * 1. Mengatur `onDisconnect` dinamis (hapus player jika ada pemain lain, atau hapus seluruh room jika pemain terakhir).
 * 2. Memindahkan `hostId` otomatis ke pemain dengan `joinedAt` paling awal jika host keluar/terputus.
 */
export function setupRoomPresence(
  roomCode: string,
  currentUid: string
): () => void {
  if (!db || !roomCode || !currentUid) {
    return () => {};
  }

  const database = db;
  const connectedInfoRef = ref(database, '.info/connected');
  const roomRef = ref(database, `rooms/${roomCode}`);
  const playerRef = ref(database, `rooms/${roomCode}/players/${currentUid}`);
  const playerConnectedRef = ref(
    database,
    `rooms/${roomCode}/players/${currentUid}/connected`
  );

  let isConnected = false;
  let latestRoom: RoomData | null = null;
  let activeDisconnectTarget: 'room' | 'player' | null = null;

  const syncDisconnectHandlers = async () => {
    if (!isConnected || !latestRoom?.players?.[currentUid]) return;

    const playerIds = Object.keys(latestRoom.players);
    const desiredTarget: 'room' | 'player' =
      playerIds.length <= 1 ? 'room' : 'player';

    // Ensure player is marked connected
    update(playerRef, { connected: true }).catch(() => {});

    if (activeDisconnectTarget === desiredTarget) return;

    try {
      if (activeDisconnectTarget === 'room') {
        await onDisconnect(roomRef).cancel();
      } else if (activeDisconnectTarget === 'player') {
        await onDisconnect(playerRef).cancel();
        await onDisconnect(playerConnectedRef).cancel();
      }

      if (desiredTarget === 'room') {
        await onDisconnect(roomRef).remove();
      } else {
        await onDisconnect(playerRef).remove();
      }
      activeDisconnectTarget = desiredTarget;
    } catch {
      // Ignore transient disconnect registration errors
    }
  };

  const unsubConnected = onValue(connectedInfoRef, (snap) => {
    isConnected = Boolean(snap.val());
    if (isConnected) {
      activeDisconnectTarget = null;
      void syncDisconnectHandlers();
    }
  });

  const unsubRoom = onValue(roomRef, (snap) => {
    if (!snap.exists()) {
      latestRoom = null;
      return;
    }

    const data = snap.val() as RoomData;
    latestRoom = data;

    void syncDisconnectHandlers();

    // Auto host migration if current hostId is no longer in players
    const playersMap = data.players;
    if (playersMap && data.hostId && !playersMap[data.hostId]) {
      const sorted = sortPlayersByJoinedAt(playersMap);
      const nextHost = sorted[0];
      // Only the winning candidate executes the update to prevent race conditions
      if (nextHost && nextHost.id === currentUid) {
        update(roomRef, {
          hostId: currentUid,
          [`players/${currentUid}/isHost`]: true,
        }).catch(() => {});
      }
    }
  });

  return () => {
    unsubConnected();
    unsubRoom();
    if (activeDisconnectTarget === 'room') {
      onDisconnect(roomRef).cancel().catch(() => {});
    } else if (activeDisconnectTarget === 'player') {
      onDisconnect(playerRef).cancel().catch(() => {});
    }
  };
}

/**
 * Dipanggil saat pemain menekan tombol "Keluar Room" secara manual.
 * Menghapus seluruh room jika pemain terakhir, atau menghapus node pemain
 * dan memindahkan `hostId` ke pemain berikutnya berdasarkan `joinedAt`.
 */
export async function leaveRoomExplicitly(
  roomCode: string,
  currentUid: string
): Promise<void> {
  if (!db || !roomCode || !currentUid) return;

  const roomRef = ref(db, `rooms/${roomCode}`);
  const playerRef = ref(db, `rooms/${roomCode}/players/${currentUid}`);

  // Cancel any pending onDisconnect actions first
  await Promise.allSettled([
    onDisconnect(roomRef).cancel(),
    onDisconnect(playerRef).cancel(),
  ]);

  const snap = await get(roomRef);
  if (!snap.exists()) return;

  const data = snap.val() as RoomData;
  const playersMap = data.players || {};
  const remaining = sortPlayersByJoinedAt(playersMap).filter(
    (p) => p.id !== currentUid
  );

  if (remaining.length === 0) {
    await remove(roomRef);
    return;
  }

  const updates: Record<string, unknown> = {
    [`players/${currentUid}`]: null,
  };

  if (data.hostId === currentUid) {
    const nextHost = remaining[0];
    updates.hostId = nextHost.id;
    updates[`players/${nextHost.id}/isHost`] = true;
  }

  await update(roomRef, updates);
}
