# El Clásico do Domingo — PWA (vanilla JS + Supabase)

Mesmo padrão do KaraokeLive e do PrimoBytes: um `index.html` único,
sem build, sem npm, direto pro GitHub Pages.

## Antes de subir

1. Abre `index.html` e preenche as duas constantes no topo do `<script>`:
   ```js
   const SUPABASE_URL = 'https://SEU-PROJETO.supabase.co';
   const SUPABASE_ANON_KEY = 'SUA-ANON-KEY-AQUI';
   ```
   Pega esses valores em: Supabase → Classico de Domingo → Project Settings → API.
   A `anon public` key é segura pra commitar — ela só funciona dentro dos limites
   das policies de RLS que já estão no `schema.sql`.

2. (Opcional, mas recomendado antes de instalar no celular) Gera os ícones
   `icon-192.png` e `icon-512.png` referenciados no `manifest.json` e coloca
   na mesma pasta do `index.html`. Sem eles o app ainda funciona, só não
   mostra ícone bonito na tela inicial.

## Deploy (GitHub Pages)

Mesmo comando que você já usa nos outros projetos:

```bash
git add .
git commit -m "MVP: dashboard, sumula, presenca e leaderboard"
git push origin master:main --force
```

Ativa o GitHub Pages em **Settings → Pages → Branch: main** (se ainda não
estiver ativo) e o app fica em algo como:
`https://degosouza07.github.io/el-clasico-do-domingo/`

## Testando localmente antes de subir

Como é tudo estático, dá pra só abrir o `index.html` direto no navegador
(duplo clique) — mas o `fetch` do Supabase funciona melhor servido por http.
Se quiser rodar um servidor local rápido sem Node, o próprio Python do Windows
(se tiver) resolve:

```powershell
python -m http.server 8080
```

Aí acessa `http://localhost:8080` no navegador.

## Estrutura de arquivos

```
el-clasico-do-domingo/
├── index.html       ← app inteiro (HTML + CSS + JS)
├── manifest.json    ← metadata do PWA (nome, cor, ícones)
├── sw.js            ← service worker (cache offline do shell)
├── icon-192.png     ← você precisa gerar/adicionar
└── icon-512.png     ← você precisa gerar/adicionar
```

## O que já funciona no MVP
- **Dashboard**: placar geral do ano, saldo de gols, próximo jogo, artilheiro, últimos 5 resultados.
- **Súmula**: botões grandes de gol/cartão, modal de seleção de jogador + assistência,
  timeline ao vivo, sincronização em tempo real via Supabase Realtime (se dois celulares
  abrirem a súmula da mesma partida, o placar de um aparece no outro).
- **Presença**: toggle vou/não vou por mensalista, com o botão "+ Adicionar Convidado"
  aparecendo automaticamente quando alguém falta — igual ao mockup que já vimos.
- **Leaderboard**: ranking de artilharia e assistências (ainda sem notas/MVP, fica pro próximo passo).

## Limitações conhecidas (documentando pra não esquecer)
- **Sem fila offline de verdade**: se cair o 4G no meio do jogo, o gol aparece na tela
  (otimista) mas não salva no Supabase — só avisa com um `alert()`. Registra na sua
  cabeça pra relançar depois. Uma fila real com `localStorage` é o próximo passo natural.
- **Minuto do gol é aleatório**: não tem cronômetro de verdade rodando ainda.
- **Sem autenticação**: qualquer pessoa com o link pode lançar a súmula. Para o grupo
  fechado de vocês tudo bem por enquanto; dá pra adicionar Supabase Auth depois.
