import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  Animated,
  Easing,
} from 'react-native';
import { colors, touch } from '../theme/tokens';
import { fetchPlayers, registerGoal, registerCard, subscribeToMatchLive } from '../lib/dataService';
import type { CardType, GoalEvent, CardEvent, Player, TeamId } from '../types';

// matchId da partida de domingo em andamento — no app real vem de navegação/rota
type Props = { matchId: string };

type TimelineItem =
  | { kind: 'goal'; data: GoalEvent }
  | { kind: 'card'; data: CardEvent };

// ------------------------------------------------------------
// Flash de tela na cor do time que marcou (feedback visual dinâmico)
// ------------------------------------------------------------
function useGoalFlash() {
  const opacity = useRef(new Animated.Value(0)).current;

  const trigger = () => {
    opacity.setValue(0.55);
    Animated.timing(opacity, {
      toValue: 0,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  return { opacity, trigger };
}

// ------------------------------------------------------------
// Placar com "pulo" (spring) quando o número muda
// ------------------------------------------------------------
function AnimatedScoreNumber({ value }: { value: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const prev = useRef(value);

  React.useEffect(() => {
    if (value !== prev.current) {
      prev.current = value;
      scale.setValue(1.4);
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
    }
  }, [value]);

  return (
    <Animated.Text
      style={{
        color: '#fff',
        fontSize: 64,
        fontWeight: '800',
        transform: [{ scale }],
      }}
    >
      {value}
    </Animated.Text>
  );
}

// ------------------------------------------------------------
// Modal de seleção de jogador (autor do gol / cartão / assistência)
// ------------------------------------------------------------
function PlayerPickerModal({
  visible,
  title,
  players,
  onSelect,
  onClose,
  allowSkip,
}: {
  visible: boolean;
  title: string;
  players: Player[];
  onSelect: (playerId: string) => void;
  onClose: () => void;
  allowSkip?: boolean;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: colors.bgCard,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 20,
            maxHeight: '70%',
          }}
        >
          <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginBottom: 12 }}>
            {title}
          </Text>
          <FlatList
            data={players}
            keyExtractor={(p) => p.id}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onSelect(item.id)}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 12,
                  minHeight: touch.minTarget,
                  borderRadius: 12,
                  marginBottom: 6,
                  backgroundColor: colors.bgCardAlt,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.textPrimary, fontSize: 16 }}>{item.name}</Text>
                {item.status === 'convidado' && (
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>convidado</Text>
                )}
              </Pressable>
            )}
          />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            {allowSkip && (
              <Pressable
                onPress={() => onSelect('')}
                style={{
                  flex: 1,
                  minHeight: touch.minTarget,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderRadius: 12,
                  backgroundColor: colors.bgCardAlt,
                }}
              >
                <Text style={{ color: colors.textMuted }}>Sem assistência</Text>
              </Pressable>
            )}
            <Pressable
              onPress={onClose}
              style={{
                flex: 1,
                minHeight: touch.minTarget,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 12,
                backgroundColor: colors.cardRed,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ------------------------------------------------------------
// Tela principal — Súmula do Domingo
// ------------------------------------------------------------
export default function SumulaDomingo({ matchId }: Props) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [half, setHalf] = useState<1 | 2>(1);
  const [scoreBoca, setScoreBoca] = useState(0);
  const [scoreRiver, setScoreRiver] = useState(0);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);

  // Carrega o elenco do Supabase ao abrir a súmula
  React.useEffect(() => {
    fetchPlayers().then(setPlayers).catch((err) => console.error('Erro ao carregar jogadores:', err));
  }, []);

  // Assina o placar/gols/cartões em tempo real — se outro celular lançar
  // um gol nessa mesma partida, o placar aqui atualiza sozinho.
  React.useEffect(() => {
    const unsubscribe = subscribeToMatchLive(matchId, ({ table, row }) => {
      if (table === 'matches') {
        setScoreBoca(row.score_boca);
        setScoreRiver(row.score_river);
      }
    });
    return unsubscribe;
  }, [matchId]);

  const [flowStep, setFlowStep] = useState<'idle' | 'pick_scorer' | 'pick_assist' | 'pick_card'>('idle');
  const [pendingTeam, setPendingTeam] = useState<TeamId | null>(null);
  const [pendingCardType, setPendingCardType] = useState<CardType | null>(null);
  const [pendingScorerId, setPendingScorerId] = useState<string | null>(null);

  const flashBoca = useGoalFlash();
  const flashRiver = useGoalFlash();

  const rosterFor = (team: TeamId) => players.filter((p) => p.defaultTeam === team || p.defaultTeam === null);

  function openGoalFlow(team: TeamId) {
    setPendingTeam(team);
    setFlowStep('pick_scorer');
  }

  function openCardFlow(team: TeamId, type: CardType) {
    setPendingTeam(team);
    setPendingCardType(type);
    setFlowStep('pick_card');
  }

  function handleScorerSelected(playerId: string) {
    setPendingScorerId(playerId);
    setFlowStep('pick_assist');
  }

  async function handleAssistSelected(assistId: string) {
    if (!pendingTeam || !pendingScorerId) return;

    const minute = Math.floor(Math.random() * 45); // MVP: no app real viria de um cronômetro real
    const goal: GoalEvent = {
      id: `gl_${Date.now()}`,
      playerId: pendingScorerId,
      team: pendingTeam,
      minute,
      half,
      assistPlayerId: assistId || undefined,
    };

    // Atualização otimista: mostra na hora, sincroniza com o Supabase em seguida.
    // O Realtime cuida de refletir isso nos outros celulares (inclusive o placar,
    // que aqui é atualizado localmente e também vem de volta via subscribeToMatchLive).
    setTimeline((prev) => [{ kind: 'goal', data: goal }, ...prev]);

    if (pendingTeam === 'Boca') {
      setScoreBoca((s) => s + 1);
      flashBoca.trigger();
    } else {
      setScoreRiver((s) => s + 1);
      flashRiver.trigger();
    }

    try {
      await registerGoal({
        matchId,
        playerId: pendingScorerId,
        team: pendingTeam,
        minute,
        half,
        assistPlayerId: assistId || undefined,
      });
    } catch (err) {
      console.error('Erro ao salvar gol no Supabase:', err);
      // Em produção: reverter o estado otimista e avisar o usuário para tentar de novo.
    }

    resetFlow();
  }

  async function handleCardTargetSelected(playerId: string) {
    if (!pendingTeam || !pendingCardType || !playerId) return resetFlow();

    const minute = Math.floor(Math.random() * 45);
    const card: CardEvent = {
      id: `cd_${Date.now()}`,
      playerId,
      team: pendingTeam,
      type: pendingCardType,
      minute,
      half,
    };
    setTimeline((prev) => [{ kind: 'card', data: card }, ...prev]);

    try {
      await registerCard({ matchId, playerId, team: pendingTeam, type: pendingCardType, minute, half });
    } catch (err) {
      console.error('Erro ao salvar cartão no Supabase:', err);
    }

    resetFlow();
  }

  function resetFlow() {
    setFlowStep('idle');
    setPendingTeam(null);
    setPendingCardType(null);
    setPendingScorerId(null);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}>
      {/* Overlays de flash de gol */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.bocaYellow,
          opacity: flashBoca.opacity,
          zIndex: 10,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: colors.riverRed,
          opacity: flashRiver.opacity,
          zIndex: 10,
        }}
      />

      {/* Header do tempo de jogo */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={{ color: colors.textMuted, fontWeight: '700', letterSpacing: 1 }}>
          {half}º TEMPO
        </Text>
        <Pressable
          onPress={() => setHalf((h) => (h === 1 ? 2 : 1))}
          style={{ minHeight: touch.minTarget, paddingHorizontal: 14, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.grass, fontWeight: '700' }}>
            {half === 1 ? 'Ir para o 2º tempo →' : '← Voltar ao 1º tempo'}
          </Text>
        </Pressable>
      </View>

      {/* Placar ao vivo */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.bgCard,
          borderRadius: 20,
          overflow: 'hidden',
          marginBottom: 20,
        }}
      >
        <View style={{ flex: 1, backgroundColor: colors.bocaBlue, alignItems: 'center', paddingVertical: 20 }}>
          <Text style={{ color: colors.bocaYellow, fontWeight: '700' }}>BOCA</Text>
          <AnimatedScoreNumber value={scoreBoca} />
        </View>
        <View style={{ flex: 1, backgroundColor: '#EDEDED', alignItems: 'center', paddingVertical: 20 }}>
          <Text style={{ color: colors.riverRed, fontWeight: '700' }}>RIVER</Text>
          <Text style={{ color: '#111', fontSize: 64, fontWeight: '800' }}>{scoreRiver}</Text>
        </View>
      </View>

      {/* Botões grandes de gol — 64dp de altura, um por time */}
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <Pressable
          onPress={() => openGoalFlow('Boca')}
          style={{
            flex: 1,
            height: touch.goalButton,
            backgroundColor: colors.bocaBlue,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.bocaYellow,
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>⚽ GOL BOCA</Text>
        </Pressable>
        <Pressable
          onPress={() => openGoalFlow('River')}
          style={{
            flex: 1,
            height: touch.goalButton,
            backgroundColor: colors.riverRed,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: '#fff',
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>⚽ GOL RIVER</Text>
        </Pressable>
      </View>

      {/* Botões de cartão — touch target mínimo 48dp */}
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
        <Pressable
          onPress={() => openCardFlow('Boca', 'amarelo')}
          style={{
            flex: 1,
            minHeight: touch.minTarget,
            backgroundColor: colors.bgCard,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.cardYellow,
          }}
        >
          <Text style={{ color: colors.cardYellow, fontWeight: '700' }}>🟨 Cartão Boca</Text>
        </Pressable>
        <Pressable
          onPress={() => openCardFlow('River', 'vermelho')}
          style={{
            flex: 1,
            minHeight: touch.minTarget,
            backgroundColor: colors.bgCard,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.cardRed,
          }}
        >
          <Text style={{ color: colors.cardRed, fontWeight: '700' }}>🟥 Cartão River</Text>
        </Pressable>
      </View>

      {/* Timeline do jogo */}
      <Text style={{ color: colors.textMuted, fontSize: 12, letterSpacing: 1, marginBottom: 8 }}>
        LINHA DO TEMPO
      </Text>
      <FlatList
        data={timeline}
        keyExtractor={(item) => item.data.id}
        renderItem={({ item }) => {
          const player = players.find((p) => p.id === item.data.playerId);
          if (item.kind === 'goal') {
            const assist = item.data.assistPlayerId
              ? players.find((p) => p.id === item.data.assistPlayerId)
              : null;
            return (
              <Text style={{ color: colors.textPrimary, marginBottom: 6 }}>
                ⚽ {item.data.minute}' {player?.name} ({item.data.team})
                {assist ? ` — assist. ${assist.name}` : ''}
              </Text>
            );
          }
          return (
            <Text style={{ color: colors.textPrimary, marginBottom: 6 }}>
              {item.data.type === 'amarelo' ? '🟨' : '🟥'} {item.data.minute}' {player?.name} ({item.data.team})
            </Text>
          );
        }}
      />

      {/* Modais do fluxo de registro */}
      <PlayerPickerModal
        visible={flowStep === 'pick_scorer'}
        title="Quem marcou o gol?"
        players={pendingTeam ? rosterFor(pendingTeam) : []}
        onSelect={handleScorerSelected}
        onClose={resetFlow}
      />
      <PlayerPickerModal
        visible={flowStep === 'pick_assist'}
        title="Quem deu a assistência?"
        players={pendingTeam ? rosterFor(pendingTeam).filter((p) => p.id !== pendingScorerId) : []}
        onSelect={handleAssistSelected}
        onClose={resetFlow}
        allowSkip
      />
      <PlayerPickerModal
        visible={flowStep === 'pick_card'}
        title={`Quem recebeu o cartão ${pendingCardType}?`}
        players={pendingTeam ? rosterFor(pendingTeam) : []}
        onSelect={handleCardTargetSelected}
        onClose={resetFlow}
      />
    </View>
  );
}
