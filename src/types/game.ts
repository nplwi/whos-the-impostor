import type { QuestionPair } from '../data/questions';

export type RoomStatus =
  | 'LOBBY'
  | 'ANSWERING'
  | 'DISCUSSING'
  | 'VOTING'
  | 'RESULT'
  | 'GAME_OVER';

export interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  connected: boolean;
  joinedAt: number;
  survivedImpostorCount: number;
  correctVoteCount: number;
  suspectedCount: number;
}

export interface CustomQuestionPair {
  id: string;
  authorId: string;
  authorName: string;
  crewQuestion: string;
  impostorQuestion: string;
  unit: string;
}

export interface RoundResult {
  round: number;
  impostorId: string;
  impostorCaught: boolean;
  topVotedIds: string[];
  voteCounts: Record<string, number>;
  pointsAwarded: Record<string, number>;
}

export interface RoomData {
  roomCode: string;
  status: RoomStatus;
  hostId: string;
  totalRounds: 3 | 5 | 7;
  currentRound: number;
  impostorId: string | null;
  question: QuestionPair | null;
  usedQuestionIds?: string[];
  players?: Record<string, Player>;
  customQuestions?: Record<string, CustomQuestionPair>;
  answers?: Record<string, number>;
  votes?: Record<string, string>;
  roundResult?: RoundResult | null;
  createdAt: number;
}
