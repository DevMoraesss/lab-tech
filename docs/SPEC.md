# Lab Tech: especificação do sistema

> Nome provisório: **Lab Tech**. Plataforma aberta e gratuita para aprender tecnologia do zero, com cenas 3D isométricas que mostram **como os dados vão e voltam** dentro de um código, um sistema ou uma rede.

## 1. Produto

**Para quem:** pessoas que não sabem nada de programação e querem chegar a um emprego em TI (frontend, backend, DevOps, AppSec, dados).

**Princípios:**
1. O usuário não sabe nada. Tudo é explicado na primeira vez.
2. **Ver antes de ler**: cada conceito tem uma cena animada passo a passo.
3. **Pense como dev**: o mesmo método de 6 passos (Entender → Quebrar → Planejar → Fazer → Verificar → Melhorar) aparece em toda a plataforma, com quadros "Se quebrar aqui" que ensinam a debugar.
4. **Várias linguagens**: todo código aparece em pseudocódigo, C#, Python, C++, TypeScript e Java.
5. **Lembrar, não só ver**: teste "sem olhar" a cada passo e revisões espaçadas (aba Provas).
6. Prática no VS Code do próprio aluno por enquanto. Prática dentro da plataforma (Laboratório) fica para o futuro.

**Navegação principal:** Aprender · Prática · Laboratório · Resumos · Provas.
Nesta fase, só **Aprender** e **Provas** funcionam. As outras abas aparecem com o selo "em breve".

## 2. Telas (já desenhadas no canvas de design)

| Rota | Tela | Fonte do conteúdo |
|---|---|---|
| `/` | Início: hero, faixa "Pense como dev", trilhas em 5 etapas + "Sempre junto", "Como cada lição funciona" | `content/tracks.json` |
| `/metodo` | Pense como dev: abas Criar / Alterar / Debugar, 6 passos com pergunta e exemplo resolvido, "Siga o dado", regras de ouro | `content/metodo.json` |
| `/ambiente` | Preparar o ambiente: escolha de sistema (Windows/macOS/Linux) × ferramenta (Base, Python, C#/.NET, Node/TS, Java, C/C++), passos com comandos, primeiro programa, "do código até a CPU", erros comuns | `content/ambiente.json` |
| `/trilhas/:trackCode` | Lista de lições de uma trilha (simples, a desenhar no mesmo estilo dos cards) | `tracks.json` + `lessons/index.json` |
| `/licao/:id` | Lição (motor único, ver `docs/CONTEUDO.md`) | `content/lessons/<id>.json` |
| `/provas` | Revisões do dia (perguntas dos quizzes das lições estudadas, em D+1, D+3, D+7 e D+30) | progresso do usuário |
| `/entrar`, `/criar-conta`, `/conta` | Fase 4 (ver `docs/AUTH-SEGURANCA.md`) | API |

## 3. Arquitetura

```
/                       monorepo
├─ apps/web             Angular (standalone components, signals, SSR/prerender)  → deploy Vercel
├─ apps/api             NestJS + Prisma + Better Auth (Postgres na Railway)      → Fase 4
├─ content/             JSON do conteúdo + schema (fonte da verdade do conteúdo)
├─ docs/                esta especificação
└─ CLAUDE.md            regras para o Claude Code
```

- **Fases 1 a 3 não têm backend.** O site é estático/prerenderizado e o progresso fica no `localStorage`. Assim dá para lançar rápido e o conteúdo vem primeiro.
- **Fase 4** adiciona a API em **NestJS + Prisma**, com login pela **Better Auth** (Node + TypeScript decidido em 08/12/2026; o resto em 09/12/2026). A API e o Postgres ficam na **Railway**.
- **Mesmo domínio para o front e a API:** o front chama `/api/*` e a Vercel faz *rewrite* para a API. Assim os cookies de sessão são da mesma origem (mais seguro e sem CORS). Detalhes em `AUTH-SEGURANCA.md`.
- **Banco:** Postgres na Railway. As migrations do Prisma ficam versionadas em `apps/api/prisma/migrations` (quem roda é o Juan). Na máquina local, o banco é o `prisma dev`, sem Docker.

### Frontend: componentes principais

| Componente | Papel |
|---|---|
| `AppShellComponent` | Cabeçalho (logo, abas, busca, tema), layout responsivo |
| `TrackStagesComponent` | Etapas e cards de trilha (Início) |
| `LessonPlayer` | Motor da lição: recebe um `Lesson` e controla o passo atual; desenha cabeçalho, métricas, stepper e atalhos de teclado |
| `IsoScene` | Cena em **SVG** com `viewBox="0 0 680 430"` (escala sozinha no celular): plano em losango com grade, blocos isométricos (3 polígonos + rótulo), linhas, pacote, balão. A geometria fica em `scene-geometry.ts` (funções puras, testadas) |
| `PacketAnimator` (serviço/signal) | `requestAnimationFrame`, posição por distância no `path`, pausa/repete, respeita `prefers-reduced-motion` |
| `CodePanel` | Abas das 6 linguagens, linhas numeradas, destaque, rodapé "Como rodar" (comandos de `ambiente.json`); a linguagem escolhida fica salva (`ProgressStore`) para todas as lições |
| `StepPanel` | Painel ao lado da cena: explicação do passo, analogia, ideia-chave, vocabulário, Voltar/Próximo, teste rápido e "Se quebrar aqui" |
| `MethodPageComponent`, `EnvironmentPageComponent` | Telas especiais |
| `ProgressStore` | Signals + `localStorage` numa chave só (`labtech.progress`, com número de versão): onde o aluno parou em cada lição, lições concluídas, fila de revisões, linguagem e sistema. As contas (dias, D+1 → D+30, leitura do salvo) ficam em `progress.ts`, funções puras testadas. Sincronização com a API na Fase 4 |
| `ReviewsPage` | `/provas`: as perguntas vencidas, uma por vez, com "Lembrei" e "Não lembrei", e a fila por etapa |

**Atalhos de teclado na lição:** ← → mudam o passo, `R` repete, `Espaço` pausa. Mas só quando o foco não está num campo de texto.

## 4. Design system (tirado das telas)

**Cores**
| Token | Valor | Uso |
|---|---|---|
| `--ground` | `#F3EEE4` | fundo da página |
| `--surface` | `#FBF8F2` | cards, painéis |
| `--scene` | `#F7F2E8` / plano `#EFE8DA`, grade `#DDD3C1` | cena |
| `--ink` | `#1E1C19` | texto, bordas (2px), sombra dura |
| `--muted` | `#4A463F` / `#5E5A53` | texto secundário |
| `--req` | `#E8935A` | pacote de pedido/dado |
| `--res` | `#6DBB7F` | pacote de resposta/resultado |
| `--ok` | `#9FCB98` / `#D6EBC9` | botão principal, ativo |
| `--warn-bg` | `#FBE9E7` | quadro "Se quebrar aqui" |
| `--code-bg` | `#1E1C19`, linha ativa `#3A4F3C` com barra `#9FCB98` | painel de código |
| tons de trilha | `#F6D98B` amarelo, `#DCD3F3` lilás, `#B9D3EE` azul, `#F4C3A6` pêssego, `#F2B8B5` rosa, `#C8E6E0` verde-água, `#E5DDCB` areia | selos, etapas |

**Tipografia:** *Space Grotesk* (títulos), *Inter* (texto), *JetBrains Mono* (rótulos, selos, código, botões).
**Forma:** bordas de 2px na cor `--ink`, raio de 10/12/16px, sombra dura `3px 3px 0 var(--ink)` no elemento ativo, alvos de toque com pelo menos 44px.
**Acessibilidade:** contraste mínimo 4.5:1, `aria-label` nos botões só com ícone, abas com `role="tab"`, tudo usável por teclado, `prefers-reduced-motion`.
**Tema escuro:** o botão já existe no cabeçalho. Defina os tokens escuros na Fase 6.

## 5. Fases (uma fase por sessão do Claude Code; cada fase termina com tudo verde)

### Fase 0: fundação
- Monorepo, Angular em `apps/web`, scripts `dev`, `build`, `test`, `lint`, `content:check`.
- CI no GitHub Actions: lint + testes + build + `content:check`.
- **Pronto quando:** `npm run build` e `npm test` passam no CI; o README explica como rodar.

### Fase 1: base visual e Início
- Tokens do design system, `AppShell`, rota `/` lendo `tracks.json`, `/metodo`, `/ambiente`.
- **Pronto quando:** as três telas ficam iguais ao canvas no desktop e funcionam em 375px de largura.

### Fase 2: motor de lição
- `LessonPlayer` + `IsoScene` + `CodePanel` lendo `content/lessons/*.json`, rota `/licao/:id`, `/trilhas/:code`.
- `content:check` valida: schema, `path`/`focus`/`links` apontando para nós existentes, `highlight` dentro do número de linhas, mesmo nº de passos em todos os campos.
- Testes: animação (posição do pacote em t = 0, 0,5 e 1), troca de passo, troca de linguagem, reduced motion.
- **Pronto quando:** as 10 lições abrem, animam e navegam por teclado, e a linguagem escolhida persiste.

### Fase 3: progresso e Provas (sem login)
- `ProgressStore` no `localStorage`: último passo por lição, lições concluídas, linguagem e sistema preferidos.
- Provas: cada quiz respondido entra numa fila de revisão (D+1, D+3, D+7, D+30). O aluno marca "lembrei" ou "não lembrei" (não lembrei = volta para D+1).
- Regras decididas em 09/12/2026:
  - "Respondido" = o aluno clicou em "Mostrar resposta" no teste rápido. A pergunta entra para amanhã (D+1); abrir de novo não muda a data.
  - "Lembrei" sobe uma etapa. A próxima revisão fica à mesma distância do calendário original (D+1 → D+3 = 2 dias, D+3 → D+7 = 4, D+7 → D+30 = 23), contada do dia da revisão, para quem revisa atrasado não receber a próxima já vencida. Depois da D+30, a pergunta fica dominada e sai da fila.
  - Lição concluída = o aluno chegou ao último passo. A lição reabre no passo onde parou; se já foi concluída, reabre no passo 1.
  - O HTML do build sai sem progresso; o salvo entra logo depois que a página carrega.
- **Pronto quando:** recarregar a página mantém o progresso; a tela `/provas` mostra as revisões do dia.

### Fase 4: backend + login (ver `AUTH-SEGURANCA.md`)
- API em NestJS + Prisma, com login pela Better Auth: e-mail e senha, Google e GitHub.
- Decidido em 09/12/2026: API e Postgres na Railway. Ainda não há domínio, então os e-mails de confirmação e de troca de senha só aparecem no terminal da API local até haver domínio e serviço de e-mail (antes de publicar).
- Sincronização do progresso: ao entrar, o progresso do `localStorage` é **mesclado** com o da conta (fica o mais avançado de cada lição).
- Plano em PRs pequenas, cada uma terminando com tudo verde:
  1. Documentação: decisões, este plano e o `AUTH-SEGURANCA.md` reescrito.
  2. Base da API: Nest + Prisma, `/api/health`, banco local (`prisma dev`), `npm run dev` encaminhando `/api` para a API local, CI com Postgres. Resolver ESM × CommonJS (a Better Auth não roda em CommonJS).
  3. E-mail e senha: cadastro, confirmação de e-mail, login, logout e esqueci a senha, com testes de integração.
  4. Google e GitHub (o Juan cria os apps nos painéis deles) e as regras de vínculo de contas.
  5. Telas `/entrar`, `/criar-conta` e `/conta`.
  6. Sincronização do progresso (a regra de mescla é decidida neste passo).
  7. Checklist de segurança, domínio e e-mail, deploy na Railway e rewrite da Vercel.
- **Pronto quando:** os fluxos de cadastro, confirmação de e-mail, login, logout, esqueci a senha, Google e GitHub têm testes de integração passando, e o checklist de segurança está todo marcado.

### Fase 5: segurança extra e LGPD
- Passkeys, 2FA por app autenticador, exportar dados (JSON), excluir conta, página de privacidade.

### Fase 6: qualidade
- SEO (prerender de todas as lições, `title`/`description` por lição, sitemap), tema escuro, auditoria de acessibilidade, botão "reportar erro neste passo" (abre uma issue no GitHub com o id da lição e do passo).

### Futuro: Laboratório
- Exercícios rodando dentro da plataforma: JS/TS no navegador; outras linguagens exigem um executor isolado (sandbox). Planejar à parte, porque rodar código de terceiros é a parte mais sensível do sistema.
