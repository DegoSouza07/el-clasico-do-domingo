// ============================================================
// TIPOS BASE
// ============================================================

export type TeamId = 'Boca' | 'River';
export type PlayerStatus = 'mensalista' | 'convidado';
export type PaymentStatus = 'pago' | 'pendente';
export type CardType = 'amarelo' | 'vermelho';
export type MatchStatus = 'agendado' | '1_tempo' | 'intervalo' | '2_tempo' | 'encerrado';

// ============================================================
// PLAYER
// ============================================================

export interface Player {
  id: string;
  name: string;
  status: PlayerStatus;
  photo: string | null;          // URL ou path local; null = usa avatar com iniciais
  defaultTeam: TeamId | null;    // null só é válido para convidados avulsos
  position?: string;             // ex: "Zagueiro", "Atacante" (opcional, livre)
  active: boolean;               // mensalista pode ficar inativo sem ser removido do histórico
}

// ============================================================
// EVENTOS DE PARTIDA
// ============================================================

export interface GoalEvent {
  id: string;
  playerId: string;
  team: TeamId;
  minute: number;         // minuto dentro do tempo (0-45+)
  half: 1 | 2;
  assistPlayerId?: string; // opcional
}

export interface AssistEvent {
  id: string;
  playerId: string;
  goalEventId: string;    // vincula à assistência ao gol correspondente
}

export interface CardEvent {
  id: string;
  playerId: string;
  team: TeamId;
  type: CardType;
  minute: number;
  half: 1 | 2;
  reason?: string;
}

// ============================================================
// MATCH (Súmula do domingo)
// ============================================================

export interface MatchLineupEntry {
  playerId: string;
  team: TeamId;
  isGuest: boolean;        // true = entrou como convidado no lugar de um mensalista
  replacingPlayerId?: string; // qual mensalista faltou (se isGuest = true)
}

export interface Match {
  id: string;
  date: string;             // ISO date, ex: "2026-07-12"
  status: MatchStatus;
  scoreBoca: number;
  scoreRiver: number;
  lineup: MatchLineupEntry[];
  goals: GoalEvent[];
  assistances: AssistEvent[];
  cards: CardEvent[];
  mvpId?: string;           // preenchido após votação
  mvpVotes?: Record<string, string>; // voterId -> votedPlayerId
  playerRatings?: Record<string, number>; // playerId -> nota (0-10)
}

// ============================================================
// FINANCEIRO
// ============================================================

export interface FinancialRecord {
  id: string;
  playerId: string;
  month: string;           // "2026-07"
  amountPaid: number;
  status: PaymentStatus;
  paidAt?: string;          // ISO date
}

// ============================================================
// PROJEÇÕES / ESTATÍSTICAS DERIVADAS (calculadas em runtime, não persistidas)
// ============================================================

export interface SeasonTeamStats {
  team: TeamId;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
}

export interface PlayerSeasonStats {
  playerId: string;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  matchesPlayed: number;
  averageRating: number;
  mvpCount: number;
}
