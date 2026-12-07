import { LogOut, RotateCcw } from 'lucide-react';
import { AnsweringScreen } from './components/AnsweringScreen';
import { DiscussingScreen } from './components/DiscussingScreen';
import { LandingScreen } from './components/LandingScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { ResultScreen } from './components/ResultScreen';
import { VotingScreen } from './components/VotingScreen';
import { useRoom } from './hooks/useRoom';

export function App() {
  const {
    uid,
    room,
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
  } = useRoom();

  const isHost = Boolean(room && uid && room.hostId === uid);

  return (
    <div className="min-h-svh w-full flex flex-col items-center px-4 py-5">
      <main className="w-full max-w-[480px] flex-1 flex flex-col">
        {/* Top bar during active game */}
        {room && uid && room.status !== 'LOBBY' && (
          <header className="flex items-center justify-between mb-3 pb-2 border-b-2 border-dashed border-[#1C1917]/25">
            <span className="font-mono text-xs font-extrabold tracking-wider">
              ROOM: {room.roomCode}
            </span>
            <div className="flex items-center gap-3">
              {isHost && room.status !== 'GAME_OVER' && (
                <button
                  type="button"
                  onClick={resetToLobby}
                  className="font-mono text-[11px] font-bold text-[#57534E] hover:text-[#1C1917] flex items-center gap-1 cursor-pointer"
                  title="Reset ke Lobby"
                >
                  <RotateCcw className="w-3 h-3" />
                  RESET
                </button>
              )}
              <button
                type="button"
                onClick={leaveRoom}
                className="font-mono text-[11px] font-bold text-[#DC2626] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                KELUAR
              </button>
            </div>
          </header>
        )}

        {!room || !uid ? (
          <LandingScreen
            loading={loading}
            error={error}
            onClearError={() => setError(null)}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
          />
        ) : room.status === 'LOBBY' ? (
          <LobbyScreen
            room={room}
            uid={uid}
            onSetRounds={setTotalRounds}
            onSubmitCustomQuestion={submitCustomQuestion}
            onStartGame={startGame}
            onLeaveRoom={leaveRoom}
            onClaimHost={claimHost}
          />
        ) : room.status === 'ANSWERING' ? (
          <AnsweringScreen
            room={room}
            uid={uid}
            onSubmitAnswer={submitAnswer}
          />
        ) : room.status === 'DISCUSSING' ? (
          <DiscussingScreen
            room={room}
            uid={uid}
            onProceedToVoting={proceedToVoting}
          />
        ) : room.status === 'VOTING' ? (
          <VotingScreen
            room={room}
            uid={uid}
            onSubmitVote={submitVote}
          />
        ) : (
          <ResultScreen
            room={room}
            uid={uid}
            onNextRound={nextRound}
            onResetToLobby={resetToLobby}
            onLeaveRoom={leaveRoom}
          />
        )}
      </main>
    </div>
  );
}

export default App;
