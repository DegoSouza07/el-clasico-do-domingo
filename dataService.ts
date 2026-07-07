import { supabase } from './supabase';
import type {
  Player,
  Match,
  GoalEvent,
  CardEvent,
  MatchLineupEntry,
  FinancialRecord,
  TeamId,
  CardType,
} from '../types';

// ============================================================
// MAPEADORES (linha do banco em snake_case → tipo do app em camelCase)
// ============================================================

function mapPlayer(row: any): Player {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    photo: row.photo,
    defaultTeam: row.default_team,
    position: row.position ?? undefined,
    active: row.active,
  };
}

function mapGoal(row: any): GoalEvent {
  return {
    id: row.id,
    playerId: row.player_id,
    team: row.team,
    minute: row.minute,
    half: row.half,
    assistPlayerId: row.assist_player_id ?? undefined,
  };
}

function mapCard(row: any): CardEvent {
  return {
    id: row.id,
    playerId: row.player_id,
    team: row.team,
    type: row.type,
    minute: row.minute,
    half: row.half,
    reason: row.reason ?? undefined,
  };
}

function mapLineup(row: any): MatchLineupEntry {
  return {
    playerId: row.player_id,
    team: row.team,
    isGuest: row.is_guest,
    replacingPlayerId: row.replacing_player_id ?? undefined,
  };
}

// ============================================================
// PLAYERS
// ============================================================

export async function fetchPlayers(): Promise<Player[]> {
  const { data, error } = await supabase.from('players').select('*').order('name');
  if (error) throw error;
  return (data ?? []).map(mapPlayer);
}

export async function createGuestPlayer(name: string): Promise<Player> {
  const { data, error } = await supabase
    .from('players')
    .insert({ name, status: 'convidado', default_team: null, active: true })
    .select()
    .single();
  if (error) throw error;
  return mapPlayer(data);
}

// ============================================================
// MATCHES
// ============================================================

export async function fetchSeasonMatches(): Promise<Match[]> {
  const { data: matches, error } = await supabase
    .from('matches')
    .select('*')
    .order('date', { ascending: true });
  if (error) throw error;

  const matchIds = (matches ?? []).map((m) => m.id);

  const [{ data: goals }, { data: cards }, { data: lineup }] = await Promise.all([
    supabase.from('goals').select('*').in('match_id', matchIds),
    supabase.from('cards').select('*').in('match_id', matchIds),
    supabase.from('match_lineup').select('*').in('match_id', matchIds),
  ]);

  return (matches ?? []).map((m) => ({
    id: m.id,
    date: m.date,
    status: m.status,
    scoreBoca: m.score_boca,
    scoreRiver: m.score_river,
    mvpId: m.mvp_id ?? undefined,
    lineup: (lineup ?? []).filter((l) => l.match_id === m.id).map(mapLineup),
    goals: (goals ?? []).filter((g) => g.match_id === m.id).map(mapGoal),
    cards: (cards ?? []).filter((c) => c.match_id === m.id).map(mapCard),
    assistances: [], // assistência já embutida em goal.assistPlayerId
  }));
}

export async function fetchNextMatch(): Promise<Match | null> {
  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .eq('status', 'agendado')
    .order('date', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    date: data.date,
    status: data.status,
    scoreBoca: data.score_boca,
    scoreRiver: data.score_river,
    lineup: [],
    goals: [],
    cards: [],
    assistances: [],
  };
}

// ============================================================
// SÚMULA AO VIVO — gols, cartões, placar
// ============================================================

export async function registerGoal(params: {
  matchId: string;
  playerId: string;
  team: TeamId;
  minute: number;
  half: 1 | 2;
  assistPlayerId?: string;
}) {
  const { error: goalError } = await supabase.from('goals').insert({
    match_id: params.matchId,
    player_id: params.playerId,
    team: params.team,
    minute: params.minute,
    half: params.half,
    assist_player_id: params.assistPlayerId ?? null,
  });
  if (goalError) throw goalError;

  // Atualiza o placar agregado da partida (poderia também ser um trigger no banco)
  const column = params.team === 'Boca' ? 'score_boca' : 'score_river';
  const { error: rpcError } = await supabase.rpc('increment_score', {
    match_id_input: params.matchId,
    column_name: column,
  });
  if (rpcError) throw rpcError;
}

export async function registerCard(params: {
  matchId: string;
  playerId: string;
  team: TeamId;
  type: CardType;
  minute: number;
  half: 1 | 2;
}) {
  const { error } = await supabase.from('cards').insert({
    match_id: params.matchId,
    player_id: params.playerId,
    team: params.team,
    type: params.type,
    minute: params.minute,
    half: params.half,
  });
  if (error) throw error;
}

// ============================================================
// PRESENÇA / ESCALAÇÃO
// ============================================================

export async function setLineupEntry(params: {
  matchId: string;
  playerId: string;
  team: TeamId;
  isGuest: boolean;
  replacingPlayerId?: string;
}) {
  const { error } = await supabase.from('match_lineup').upsert(
    {
      match_id: params.matchId,
      player_id: params.playerId,
      team: params.team,
      is_guest: params.isGuest,
      replacing_player_id: params.replacingPlayerId ?? null,
    },
    { onConflict: 'match_id,player_id' }
  );
  if (error) throw error;
}

// ============================================================
// FINANCEIRO
// ============================================================

export async function fetchFinancialRecords(month: string): Promise<FinancialRecord[]> {
  const { data, error } = await supabase.from('financial_records').select('*').eq('month', month);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    playerId: r.player_id,
    month: r.month,
    amountPaid: r.amount_paid,
    status: r.status,
    paidAt: r.paid_at ?? undefined,
  }));
}

// ============================================================
// REALTIME — placar/gols/cartões ao vivo em todos os celulares
// ============================================================

export function subscribeToMatchLive(
  matchId: string,
  onChange: (payload: { table: 'matches' | 'goals' | 'cards'; row: any }) => void
) {
  const channel = supabase
    .channel(`match-${matchId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` },
      (payload) => onChange({ table: 'matches', row: payload.new })
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'goals', filter: `match_id=eq.${matchId}` },
      (payload) => onChange({ table: 'goals', row: payload.new })
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'cards', filter: `match_id=eq.${matchId}` },
      (payload) => onChange({ table: 'cards', row: payload.new })
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
