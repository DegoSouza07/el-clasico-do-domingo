import { Player, Match, FinancialRecord } from './types';

// ============================================================
// JOGADORES (10 mensalistas por time + alguns convidados históricos)
// ============================================================

export const mockPlayers: Player[] = [
  // BOCA
  { id: 'p01', name: 'Diego Souza', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Meio-campo', active: true },
  { id: 'p02', name: 'Rafael Lima', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Atacante', active: true },
  { id: 'p03', name: 'Bruno Alves', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Zagueiro', active: true },
  { id: 'p04', name: 'Carlos Eduardo', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Goleiro', active: true },
  { id: 'p05', name: 'Thiago Nunes', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Lateral', active: true },
  { id: 'p06', name: 'Fábio Costa', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Atacante', active: true },
  { id: 'p07', name: 'Marcelo Dias', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Zagueiro', active: true },
  { id: 'p08', name: 'Igor Ramos', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Meio-campo', active: true },
  { id: 'p09', name: 'Vitor Hugo', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Lateral', active: true },
  { id: 'p10', name: 'André Luiz', status: 'mensalista', photo: null, defaultTeam: 'Boca', position: 'Meio-campo', active: true },

  // RIVER
  { id: 'p11', name: 'Felipe Rocha', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Atacante', active: true },
  { id: 'p12', name: 'Gustavo Pires', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Zagueiro', active: true },
  { id: 'p13', name: 'Leandro Souza', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Goleiro', active: true },
  { id: 'p14', name: 'Renato Silva', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Lateral', active: true },
  { id: 'p15', name: 'Douglas Melo', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Meio-campo', active: true },
  { id: 'p16', name: 'Eduardo Farias', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Atacante', active: true },
  { id: 'p17', name: 'Junior Barros', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Zagueiro', active: true },
  { id: 'p18', name: 'Wesley Trindade', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Lateral', active: true },
  { id: 'p19', name: 'Anderson Reis', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Meio-campo', active: true },
  { id: 'p20', name: 'Caio César', status: 'mensalista', photo: null, defaultTeam: 'River', position: 'Atacante', active: true },

  // CONVIDADOS (diaristas recorrentes, sem time fixo)
  { id: 'g01', name: 'Pedro (convidado)', status: 'convidado', photo: null, defaultTeam: null, active: true },
  { id: 'g02', name: 'Lucas (convidado)', status: 'convidado', photo: null, defaultTeam: null, active: true },
];

// ============================================================
// PARTIDAS (histórico simulado do ano + próxima partida agendada)
// ============================================================

export const mockMatches: Match[] = [
  {
    id: 'm01',
    date: '2026-06-28',
    status: 'encerrado',
    scoreBoca: 3,
    scoreRiver: 2,
    lineup: [
      { playerId: 'p01', team: 'Boca', isGuest: false },
      { playerId: 'g01', team: 'River', isGuest: true, replacingPlayerId: 'p14' },
    ],
    goals: [
      { id: 'gl01', playerId: 'p02', team: 'Boca', minute: 12, half: 1, assistPlayerId: 'p01' },
      { id: 'gl02', playerId: 'p11', team: 'River', minute: 20, half: 1 },
      { id: 'gl03', playerId: 'p02', team: 'Boca', minute: 5, half: 2, assistPlayerId: 'p10' },
      { id: 'gl04', playerId: 'p06', team: 'Boca', minute: 30, half: 2 },
      { id: 'gl05', playerId: 'g01', team: 'River', minute: 40, half: 2 },
    ],
    assistances: [
      { id: 'as01', playerId: 'p01', goalEventId: 'gl01' },
      { id: 'as02', playerId: 'p10', goalEventId: 'gl03' },
    ],
    cards: [
      { id: 'cd01', playerId: 'p12', team: 'River', type: 'amarelo', minute: 33, half: 2 },
    ],
    mvpId: 'p02',
    playerRatings: { p02: 9, p01: 7.5, p11: 6 },
  },
  {
    id: 'm02',
    date: '2026-07-12',
    status: 'agendado',
    scoreBoca: 0,
    scoreRiver: 0,
    lineup: [],
    goals: [],
    assistances: [],
    cards: [],
  },
];

// ============================================================
// FINANCEIRO (exemplo do mês corrente)
// ============================================================

export const mockFinancials: FinancialRecord[] = [
  { id: 'f01', playerId: 'p01', month: '2026-07', amountPaid: 50, status: 'pago', paidAt: '2026-07-02' },
  { id: 'f02', playerId: 'p02', month: '2026-07', amountPaid: 0, status: 'pendente' },
  { id: 'f03', playerId: 'p11', month: '2026-07', amountPaid: 50, status: 'pago', paidAt: '2026-07-03' },
];
