# El Clásico do Domingo — Especificação Técnica (MVP)

App de gestão de pelada recorrente: Boca Juniors vs River Plate, todo domingo às 09h,
com mensalistas fixos, convidados avulsos e estatísticas acumuladas ao longo do ano.

---

## 1. ARQUITETURA DA STACK

### Escolha: **React Native (Expo) + NativeWind + Supabase + AsyncStorage**

| Critério | Por quê essa combinação vence para este escopo |
|---|---|
| **Deploy fácil** | Expo EAS Build gera APK/IPA sem precisar configurar Xcode/Android Studio na maior parte do fluxo. Para um grupo fechado de ~20 jogadores, dá pra distribuir via **Expo Go** (dev) ou um APK direto (produção), sem precisar publicar nas lojas. |
| **Uso offline no campo** | Domingo de manhã, campo de várzea, sinal de 4G ruim. O app precisa **funcionar sem internet** e sincronizar depois. React Native + AsyncStorage (cache local) + fila de sincronização com Supabase resolve isso: a súmula é preenchida 100% offline, e sincroniza quando o sinal voltar. |
| **Backend** | Supabase (Postgres + Realtime + Auth) — você já domina essa stack (KaraokeLive, PrimoBytes), reaproveita conhecimento e o free tier cobre um grupo desse tamanho com folga. |
| **UI/Design** | NativeWind (Tailwind para RN) dá velocidade de estilização com dark mode nativo (`dark:` variants) sem reinventar StyleSheet toda hora. |
| **Animações** | `react-native-reanimated` + `Animated` API nativa do RN para a comemoração de gol (flash de tela, contador saltando, confete leve) — fluido a 60fps mesmo em celular de campo. |

### Por que não as outras opções?
- **Flutter**: ótimo motor de animação e performance, mas você teria que aprender Dart do zero e não reaproveita nada do seu ecossistema JS/Supabase atual.
- **Next.js PWA**: seria a opção mais alinhada ao seu padrão histórico (vanilla/GitHub Pages, sem build tooling pesado), e funciona bem offline com Service Workers. **Mas** para "clicar rápido na beira do campo" um app instalado (ícone na tela, sem abrir navegador, sem risco de aba fechar) ganha em fricção de uso. Se a restrição de Node.js/npm do ambiente corporativo pesar demais no seu fluxo de trabalho pessoal também, o Next.js PWA (ou até uma versão vanilla JS + Supabase, seu padrão comprovado) é um fallback perfeitamente viável — a modelagem de dados abaixo é agnóstica de framework.

### Estrutura de pastas sugerida
```
pelada-app/
├── app/                     # Expo Router (file-based routing)
│   ├── (tabs)/
│   │   ├── dashboard.tsx
│   │   ├── sumula.tsx
│   │   ├── leaderboard.tsx
│   │   └── escalacao.tsx
│   └── _layout.tsx
├── src/
│   ├── types/index.ts       # Interfaces
│   ├── mocks/mockData.ts    # Dados fake para o MVP
│   ├── lib/supabase.ts      # Client Supabase
│   ├── lib/offlineQueue.ts  # Fila de sync offline
│   ├── components/
│   │   ├── ScoreboardHeader.tsx
│   │   ├── GoalButton.tsx
│   │   ├── PlayerCard.tsx
│   │   └── TeamBadge.tsx
│   └── theme/tokens.ts      # Design tokens
```

---

## 2. MODELAGEM DE DADOS (TypeScript)

Ver arquivo `types.ts` para o código completo. Resumo das entidades:

- **Player**: mensalista ou convidado, vinculado a um time fixo (ou `null` se avulso).
- **Match**: uma partida de domingo, com placar, e arrays de eventos (`goals`, `assistances`, `cards`).
- **FinancialRecord**: controle de mensalidade por jogador/mês.
- **SeasonStats** (derivado): calculado a partir de todas as `Match[]` do ano — não precisa ser persistido, é uma projeção.

Decisão de design: gols/assistências/cartões são **eventos**, não contadores soltos, porque isso permite reconstruir a súmula completa (quem fez o quê, em que minuto/tempo) e alimentar tanto o Dashboard quanto o Leaderboard a partir da mesma fonte de verdade.

---

## 3. TELAS PRINCIPAIS

### Tela 1 — Dashboard do Clássico
```
┌─────────────────────────────────┐
│   🏆 EL CLÁSSICO 2026            │
│                                  │
│   BOCA        12  x  9    RIVER │
│   (azul/amar)      (branco/verm)│
│                                  │
│   Saldo de gols: Boca +14        │
│                                  │
│   ┌───────────────────────────┐  │
│   │ PRÓXIMO JOGO               │  │
│   │ Domingo, 09h - 12/07        │  │
│   │ [Ver Escalação →]           │  │
│   └───────────────────────────┘  │
│                                  │
│   Artilheiro do ano: Fulano (8)  │
│   Últimos 5 jogos: B V B B R    │
└─────────────────────────────────┘
```
Componentes: `ScoreboardHeader` (placar geral, divisão diagonal azul/vermelho),
`NextMatchCard`, `FormStreak` (últimos resultados como bolinhas coloridas).

### Tela 2 — Súmula do Domingo
```
┌─────────────────────────────────┐
│  1º TEMPO   00:00   [Iniciar ▶] │
│  BOCA 0  x  0  RIVER            │
├─────────────────────────────────┤
│  [  ⚽ GOL BOCA  ]  [ ⚽ GOL RIVER]│  ← botões 64dp, um por time
│  [  🟨 CARTÃO  ]  [  🟥 CARTÃO  ] │
├─────────────────────────────────┤
│  Selecionar jogador (modal):    │
│  ○ Jogador 1  ○ Jogador 2 ...   │
│  Assistência? ○ Jogador X       │
├─────────────────────────────────┤
│  Timeline do jogo:               │
│  ⚽ 12' Fulano (Boca) - assist. Beltrano │
│  🟨 20' Ciclano (River)          │
└─────────────────────────────────┘
```
Fluxo de toque: **1 toque grande** no botão do time → abre seletor de jogador →
confirma → animação de gol (flash + placar sobe com "spring") → evento entra na timeline.
Touch targets mínimos de 48dp, botões de gol com 64dp de altura para acerto fácil de dedo sujo/suado na beira do campo.

### Tela 3 — Leaderboard / Estatísticas
```
┌─────────────────────────────────┐
│ [Artilharia] [Assistências] [Notas]│  ← tabs
├─────────────────────────────────┤
│ 🥇 Fulano      Boca     8 gols  │
│ 🥈 Ciclano     River    6 gols  │
│ 🥉 Beltrano    Boca     5 gols  │
├─────────────────────────────────┤
│ 🌟 MVP da rodada: votação aberta │
│ [Votar no MVP →]                │
└─────────────────────────────────┘
```

### Tela 4 — Presença e Escalação
```
┌─────────────────────────────────┐
│ BOCA (10 titulares)              │
│ ✅ Jogador 1        [Vou]        │
│ ❌ Jogador 2        [Não vou]    │
│    └ vaga aberta → [+ Convidado] │
│ ...                              │
├─────────────────────────────────┤
│ RIVER (10 titulares)             │
│ ...                              │
└─────────────────────────────────┘
```
Regra de UI: ao marcar "Não vou", o card do jogador fica cinza/opaco e um botão
"+ Adicionar Convidado" aparece **naquele time específico**, abrindo um modal de
seleção de convidado (nome livre ou histórico de convidados anteriores).

---

## 4. DESIGN TOKENS (Dark Mode, tema futebol)

- **Fundo base (estádio à noite)**: `#0B0E14`
- **Boca**: azul `#0B3B8C`, amarelo `#FFD400`
- **River**: vermelho (banda) `#D1002A`, branco `#F5F5F5`
- **Grama / confirmação**: verde `#16A34A`
- **Alerta / cartão vermelho**: `#DC2626`
- **Cartão amarelo**: `#FACC15`
- **Fonte display (placar/scoreboard)**: Barlow Condensed / Oswald (caixa alta, condensada — visual de placar de estádio)
- **Fonte corpo**: Inter
- **Fonte de dados/stats**: JetBrains Mono (alinhamento tabular)
- **Elemento-assinatura**: cabeçalho do Dashboard dividido na diagonal, metade azul/amarelo (Boca) e metade vermelho/branco (River), como um escudo duplo — reaparece em miniatura no header de todas as telas para reforçar "é sempre o mesmo clássico".
