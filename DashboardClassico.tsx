import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { colors } from '../theme/tokens';
import { fetchPlayers, fetchSeasonMatches, fetchNextMatch } from '../lib/dataService';
import type { Match, Player, SeasonTeamStats, PlayerSeasonStats, TeamId } from '../types';

// ------------------------------------------------------------
// Cálculo de estatísticas da temporada a partir dos jogos mock
// ------------------------------------------------------------
function computeSeasonStats(matches: Match[], players: Player[]) {
  const teamStats: Record<TeamId, SeasonTeamStats> = {
    Boca: { team: 'Boca', wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
    River: { team: 'River', wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
  };

  const playerGoals: Record<string, number> = {};
  const form: Array<'Boca' | 'River' | 'Empate'> = [];

  for (const m of matches) {
    if (m.status !== 'encerrado') continue;

    teamStats.Boca.goalsFor += m.scoreBoca;
    teamStats.Boca.goalsAgainst += m.scoreRiver;
    teamStats.River.goalsFor += m.scoreRiver;
    teamStats.River.goalsAgainst += m.scoreBoca;

    if (m.scoreBoca > m.scoreRiver) {
      teamStats.Boca.wins += 1;
      teamStats.River.losses += 1;
      form.push('Boca');
    } else if (m.scoreRiver > m.scoreBoca) {
      teamStats.River.wins += 1;
      teamStats.Boca.losses += 1;
      form.push('River');
    } else {
      teamStats.Boca.draws += 1;
      teamStats.River.draws += 1;
      form.push('Empate');
    }

    for (const g of m.goals) {
      playerGoals[g.playerId] = (playerGoals[g.playerId] ?? 0) + 1;
    }
  }

  const topScorerId = Object.entries(playerGoals).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topScorer = players.find((p) => p.id === topScorerId);

  return { teamStats, form, topScorer, topScorerGoals: topScorerId ? playerGoals[topScorerId] : 0 };
}

function formatDateLong(iso: string) {
  const d = new Date(iso + 'T09:00:00');
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
}

// ------------------------------------------------------------
// Sub-componentes
// ------------------------------------------------------------

function ScoreboardHeader({ teamStats }: { teamStats: Record<TeamId, SeasonTeamStats> }) {
  const saldoBoca = teamStats.Boca.goalsFor - teamStats.Boca.goalsAgainst;
  const saldoRiver = teamStats.River.goalsFor - teamStats.River.goalsAgainst;

  return (
    <View style={{ borderRadius: 20, overflow: 'hidden', marginBottom: 20 }}>
      <View style={{ flexDirection: 'row' }}>
        {/* Metade Boca */}
        <View
          style={{
            flex: 1,
            backgroundColor: colors.bocaBlue,
            paddingVertical: 24,
            paddingLeft: 20,
            alignItems: 'flex-start',
          }}
        >
          <Text style={{ color: colors.bocaYellow, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>
            BOCA JUNIORS
          </Text>
          <Text style={{ color: '#FFF', fontSize: 56, fontWeight: '800', lineHeight: 60 }}>
            {teamStats.Boca.wins}
          </Text>
          <Text style={{ color: colors.bocaYellow, fontSize: 12 }}>
            vitórias · saldo {saldoBoca >= 0 ? '+' : ''}{saldoBoca}
          </Text>
        </View>

        {/* Metade River */}
        <View
          style={{
            flex: 1,
            backgroundColor: '#EDEDED',
            paddingVertical: 24,
            paddingRight: 20,
            alignItems: 'flex-end',
          }}
        >
          <Text style={{ color: colors.riverRed, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>
            RIVER PLATE
          </Text>
          <Text style={{ color: '#111', fontSize: 56, fontWeight: '800', lineHeight: 60 }}>
            {teamStats.River.wins}
          </Text>
          <Text style={{ color: colors.riverRed, fontSize: 12 }}>
            vitórias · saldo {saldoRiver >= 0 ? '+' : ''}{saldoRiver}
          </Text>
        </View>
      </View>

      {/* Faixa central "VS" */}
      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: [{ translateX: -22 }, { translateY: -14 }],
          backgroundColor: colors.bg,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 8,
        }}
      >
        <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14 }}>VS</Text>
      </View>
    </View>
  );
}

function FormStreak({ form }: { form: Array<'Boca' | 'River' | 'Empate'> }) {
  const last5 = form.slice(-5);
  const dot = (r: 'Boca' | 'River' | 'Empate') => {
    if (r === 'Boca') return colors.bocaYellow;
    if (r === 'River') return colors.riverRed;
    return colors.textMuted;
  };
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
      {last5.map((r, i) => (
        <View
          key={i}
          style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: dot(r) }}
        />
      ))}
    </View>
  );
}

function NextMatchCard({ match }: { match?: Match }) {
  if (!match) {
    return (
      <View style={cardStyle}>
        <Text style={{ color: colors.textMuted }}>Nenhum jogo agendado ainda.</Text>
      </View>
    );
  }
  return (
    <View style={cardStyle}>
      <Text style={{ color: colors.textMuted, fontSize: 12, letterSpacing: 1 }}>PRÓXIMO JOGO</Text>
      <Text style={{ color: colors.textPrimary, fontSize: 20, fontWeight: '700', marginTop: 4 }}>
        {formatDateLong(match.date)} · 09h
      </Text>
      <Pressable
        style={{
          marginTop: 12,
          backgroundColor: colors.grass,
          paddingVertical: 12,
          borderRadius: 12,
          alignItems: 'center',
          minHeight: 48,
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#fff', fontWeight: '700' }}>Ver Escalação →</Text>
      </Pressable>
    </View>
  );
}

const cardStyle = {
  backgroundColor: colors.bgCard,
  borderRadius: 16,
  padding: 16,
  borderWidth: 1,
  borderColor: colors.border,
  marginBottom: 16,
} as const;

// ------------------------------------------------------------
// Tela principal
// ------------------------------------------------------------
export default function DashboardClassico() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [nextMatch, setNextMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchSeasonMatches(), fetchPlayers(), fetchNextMatch()])
      .then(([m, p, next]) => {
        setMatches(m);
        setPlayers(p);
        setNextMatch(next);
      })
      .catch((err) => console.error('Erro ao carregar dados do Dashboard:', err))
      .finally(() => setLoading(false));
  }, []);

  const { teamStats, form, topScorer, topScorerGoals } = useMemo(
    () => computeSeasonStats(matches, players),
    [matches, players]
  );

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.grass} size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16 }}>
      <Text style={{ color: colors.textMuted, fontSize: 13, letterSpacing: 2, marginBottom: 4 }}>
        🏆 EL CLÁSICO 2026
      </Text>

      <ScoreboardHeader teamStats={teamStats} />

      <NextMatchCard match={nextMatch} />

      <View style={cardStyle}>
        <Text style={{ color: colors.textMuted, fontSize: 12, letterSpacing: 1 }}>ARTILHEIRO DO ANO</Text>
        <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 4 }}>
          {topScorer ? `${topScorer.name} · ${topScorerGoals} gols` : 'Ainda sem gols registrados'}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 10, letterSpacing: 1 }}>
          ÚLTIMOS RESULTADOS
        </Text>
        <FormStreak form={form} />
      </View>
    </ScrollView>
  );
}
