# Login, cadastro e segurança (Fases 4 e 5)

> **Decidido em 09/12/2026:** API em **NestJS + Prisma**, login pela **Better Auth**, API e Postgres na **Railway**. Versões de 09/12/2026: `@nestjs/core` 12.6 (com Express 5.3 por baixo), `better-auth` 1.7 e Prisma 7. O Prisma 8 ainda está em versão de teste (rc) e a documentação da Better Auth diz que ainda não o suporta.
>
> **Como ler este documento:** **(doc)** marca o que foi conferido na documentação oficial da Better Auth em 09/12/2026. **(conferir no passo N)** marca o que a documentação não diz: vira teste obrigatório no passo indicado do plano da Fase 4 (`docs/SPEC.md`).

## Decisão

- **Três formas de entrar, nenhuma obrigatória:** e-mail e senha, Google ou GitHub. O usuário escolhe.
- **Login é opcional.** Todo o conteúdo continua aberto sem conta. A conta serve para sincronizar o progresso e as revisões entre aparelhos e, no futuro, para usar o Laboratório.
- **Nada de autenticação feita à mão.** Senha, tokens de e-mail, sessão, Google e GitHub, limite de tentativas e, na Fase 5, passkeys e 2FA vêm da Better Auth.
- **Por que a Better Auth:** a Lucia foi descontinuada em março de 2025; o Auth.js passou a ser mantido pelo time da Better Auth em 2025; com o Passport, os fluxos (confirmação de e-mail, troca de senha, vínculo de contas) seriam escritos à mão.
- **Por que NestJS + Prisma:** decisão do Juan. Módulos, injeção de dependência e guards organizam a API conforme ela cresce (Fases 5 e Laboratório), e o Prisma é o mesmo do trabalho dele.

## Arquitetura

```
Navegador ──► <site>/api/*  ──(rewrite da Vercel)──►  API NestJS (Railway)
             (mesma origem)                             ├─ /api/auth/*    → Better Auth
             cookie de sessão HttpOnly                  ├─ /api/progress  → módulo de progresso
                                                        └─► Postgres (Railway, rede privada), via Prisma
```

- **Mesma origem:** o front chama `/api/*` e a Vercel repassa para a API. O cookie de sessão é do próprio site, sem CORS e sem cookie de terceiros.
- **Na máquina do Juan:** o `npm run dev` do site encaminha `/api` para a API local (proxy do Angular). O banco local é o `prisma dev`, um Postgres local sem Docker, baseado em PGlite. Na CI, um Postgres em container na máquina do GitHub.
- **Nest + Better Auth:** usar o handler **oficial** de Express da Better Auth, montado no `main.ts` em `/api/auth/*splat` com `toNodeHandler(auth)`, antes de qualquer `express.json()` (doc). O body parser do Nest fica desligado (`NestFactory.create(AppModule, { bodyParser: false })`, doc), e o JSON é religado só para as nossas rotas. As rotas que exigem login usam um guard nosso que só chama `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })` (doc). O pacote `@thallesp/nestjs-better-auth`, que a documentação lista como mantido pela comunidade, fica como plano B.
- **Risco a resolver no passo 2:** a documentação da Better Auth diz que CommonJS não é suportado, só ESM (doc). O Nest compila para CommonJS por padrão. O passo 2 prova a configuração que funciona antes de seguir.

## Sessão

- **Cookie:** `better-auth.session_token`. É `HttpOnly` e `Secure` em produção, com `SameSite=Lax` (doc). Dá para trocar o prefixo (`advanced.cookiePrefix`) e os atributos (`advanced.cookies`) (doc). Usar o prefixo `__Host-`, que prende o cookie ao endereço exato do site, é o objetivo. A documentação não diz se dá, então isso fica para conferir no passo 3. Se não der, o prefixo é `__Secure-`.
- **Nunca** guardar token em `localStorage` ou `sessionStorage`. O `labtech.progress` da Fase 3 continua sem nada de sessão.
- **Duração:** a sessão vale 7 dias (`session.expiresIn`) e é renovada uma vez por dia de uso (`session.updateAge` de 1 dia) (doc). Com "lembrar de mim" desmarcado (`rememberMe: false`), a sessão acaba quando o navegador fecha (doc). Esses são os padrões da biblioteca; a versão anterior deste documento dizia 14 dias e 12 horas.
- **Senha trocada derruba as outras sessões:**
  - Por padrão, trocar a senha pelo "esqueci a senha" **não** derruba as outras sessões (doc). Por isso, ligar `emailAndPassword.revokeSessionsOnPasswordReset: true`.
  - No "trocar senha" da tela `/conta`, mandar `revokeOtherSessions: true` (doc).
- **Segredos:** `BETTER_AUTH_SECRET` assina o cookie de sessão (doc). `BETTER_AUTH_URL` é o endereço do site; é o mesmo do front, por causa do rewrite.

## CSRF

- **Nas rotas da Better Auth (`/api/auth/*`):** ela confere o cabeçalho `Origin` contra `trustedOrigins` (por padrão, o próprio endereço) e usa os cabeçalhos `Sec-Fetch-*` (doc). Com cookie `SameSite=Lax`, não precisa de token CSRF (doc). **Nunca** ligar `advanced.disableCSRFCheck` nem `advanced.disableOriginCheck`.
- **Nas nossas rotas (`/api/progress`...):** a proteção da Better Auth não chega lá. Um guard nosso confere o `Origin` nos métodos que mudam dados (POST, PUT, DELETE) e exige `Content-Type: application/json`. Sem CORS liberado, um site de fora não consegue mandar JSON com o cookie do aluno.

## Formas de entrar

| Forma | Configuração | Cuidados |
|---|---|---|
| E-mail + senha | `emailAndPassword.enabled: true` e `requireEmailVerification: true` (doc) | Senha mínima de **12** caracteres, sem regra de símbolo. O padrão é de 8 a 128 (doc); o nome da opção fica para conferir no passo 3. O hash é scrypt, o padrão (doc). O plugin `haveIBeenPwned` recusa senha vazada e manda para fora só os 5 primeiros caracteres do hash SHA-1 dela (doc). |
| Google | callback `/api/auth/callback/google` (doc) | Aceitar só e-mail verificado pelo Google. O que a Better Auth faz com o `email_verified` não está na documentação (conferir no passo 4). |
| GitHub | escopo `user:email` obrigatório; callback `/api/auth/callback/github` (doc) | O GitHub devolve o e-mail vazio quando ele é privado (doc). Usar só o e-mail **primário e verificado** de `/user/emails`, com `mapProfileToUser` se a biblioteca não fizer isso sozinha (conferir no passo 4). |

**Vincular contas** (o mesmo e-mail entrando por outro caminho):
- A Better Auth vincula sozinha quando o provedor diz que o e-mail é verificado, ou quando o provedor está em `trustedProviders` (doc).
- **Não** pôr Google nem GitHub em `trustedProviders`, e manter `allowDifferentEmails` desligado (doc).
- **Caso de risco:** alguém cria uma conta com senha usando o e-mail de outra pessoa, sem confirmar, e espera a dona entrar pelo Google. Se a conta fosse vinculada, o invasor entraria com a senha dele na conta da vítima. Teste obrigatório no passo 4: conta com senha e e-mail **não confirmado** + Google com o mesmo e-mail → não vincula. Se a Better Auth não barrar, ligar `account.accountLinking.disableImplicitLinking` (doc) e vincular só pela tela `/conta`, já logado.

## Rotas

**Da Better Auth**, todas com o prefixo `/api/auth`:

| Método | Rota | Observação |
|---|---|---|
| POST | `/sign-up/email` | Com `requireEmailVerification`, a resposta é sempre 200, exista ou não o e-mail, e o tempo de resposta é igualado com um hash simulado (doc). Assim não dá para descobrir quem tem conta. |
| POST | `/sign-in/email` | Limite padrão: 3 tentativas a cada 10 segundos (doc). |
| POST | `/sign-out` | |
| POST | `/request-password-reset` | Manda o link se o e-mail existir (doc). A resposta precisa ser igual nos dois casos; a documentação não diz se é (conferir no passo 3). O link precisa vencer em até 1 hora; o nome e o padrão da opção ficam para conferir no passo 3. |
| POST | `/reset-password` | |
| GET | `/get-session` | Sessão e dados mínimos do usuário (doc). Substitui o `/api/me` planejado antes. |
| GET | `/callback/google`, `/callback/github` | Volta do provedor (doc). `state` e PKCE ficam para conferir no passo 4. |
| | confirmar e-mail, reenviar confirmação, entrar com Google ou GitHub | São rotas da Better Auth; os nomes exatos ficam para conferir nos passos 3 e 4. |

**Nossas (NestJS):**

| Método | Rota | Observação |
|---|---|---|
| GET | `/api/health` | Sem login. Diz se a API e o banco respondem. |
| GET | `/api/progress` | Progresso, revisões e preferências, no mesmo formato do `labtech.progress`. |
| PUT | `/api/progress` | O navegador manda o que tem; a API mescla, grava e devolve o resultado. |
| GET | `/api/account/export` | Fase 5 (LGPD): exportar os dados em JSON. |
| DELETE | `/api/account` | Fase 5 (LGPD): apagar a conta e os dados, pedindo a senha (ou o login) de novo. |
| | passkeys, 2FA | Fase 5: plugins `@better-auth/passkey` e `twoFactor` (doc). |

## Limite de tentativas e bloqueio

- **Limite por IP (doc):**
  - Vem ligado em produção e desligado em desenvolvimento. Os testes ligam com `rateLimit.enabled: true`.
  - O padrão é 100 pedidos a cada 10 segundos, e o login fica em 3 a cada 10 segundos.
  - Regras próprias (`rateLimit.customRules`) também para cadastro, pedir troca de senha e reenviar confirmação.
- **Contador no banco:** `rateLimit.storage: "database"` (doc). Guardado só na memória, ele zera a cada deploy.
- **Bloqueio da conta depois de N senhas erradas:** a Better Auth não traz pronto (a documentação não cita). Decisão pendente: escrever (pouco código, num hook) ou deixar para a Fase 5, junto com passkeys e 2FA.

## E-mail

- **Sem domínio por enquanto** (decisão de 09/12/2026). Em desenvolvimento e nos testes, os e-mails de confirmação e de troca de senha aparecem no terminal da API. Isso vale só fora de produção, porque o link carrega um token.
- **Em produção**, a API não sobe sem um serviço de e-mail configurado.
- **Antes de publicar a Fase 4:** domínio + serviço de e-mail (ex.: Resend, grátis até 100 e-mails por dia) + os registros SPF e DKIM no DNS do domínio.

## Modelo de dados

- **Tabelas da Better Auth:** o CLI `npx auth@latest generate` escreve as tabelas no `schema.prisma`, mas não aplica a migration (doc).
  - `user` e `session`;
  - `account`, uma linha por forma de entrar;
  - `verification`, com os tokens de e-mail;
  - `rateLimit`, o contador de tentativas;
  - na Fase 5, as de passkey e 2FA.
- **Nossas** (espelham o `labtech.progress` da Fase 3):
  - `lesson_progress (user_id, lesson_id, step, total, done, updated_at)`
  - `review_item (user_id, lesson_id, step, stage, due, since, updated_at)`: `stage` de 0 a 4; `due` é uma data, ou vazio quando a pergunta está dominada.
  - `user_settings (user_id, code_lang, os, updated_at)`
  - `auth_event (id, user_id null, type, ip_hash, user_agent, created_at)`: auditoria de login, falha e troca de senha. **Sem senha, token ou e-mail em texto.**
- **Mescla ao entrar** (regra proposta, decidir no passo 6):
  - lição: a concluída ganha; senão, fica o passo maior;
  - revisão: fica a etapa maior; na mesma etapa, a data mais tarde (a revisão feita por último);
  - preferências: as do aparelho que está entrando.
- **Migrations:** do Prisma, em `apps/api/prisma/migrations`, versionadas no Git. Quem roda (`npx prisma migrate dev`) é o Juan. Antes, o Claude mostra o SQL esperado.

## Checklist de segurança (precisa estar 100% antes de publicar a Fase 4)

- [ ] HTTPS em tudo; HSTS.
- [ ] Cabeçalhos no site (`vercel.json`) e na API (helmet):
  - `Content-Security-Policy` sem `unsafe-inline` em script (conferir os scripts inline que o build do Angular gera e liberar cada um por hash);
  - `X-Content-Type-Options: nosniff`;
  - `Referrer-Policy: strict-origin-when-cross-origin`;
  - `frame-ancestors 'none'`.
- [ ] Limite de tentativas gravado no banco, com regras para login, cadastro, troca de senha e reenvio de confirmação.
- [ ] Mensagens de erro genéricas (sem "e-mail não encontrado").
- [ ] Segredos **só em variáveis de ambiente**, nunca no Git:
  - quais: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DATABASE_URL`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` e a chave do serviço de e-mail;
  - local: `apps/api/.env`, fora do Git, mais um `.env.example` sem valores;
  - produção: as variáveis do serviço na Railway.
- [ ] Validação de entrada em todas as nossas rotas (DTO com `ValidationPipe` e `whitelist`). Prisma com parâmetros: nada de `$queryRawUnsafe` nem SQL concatenado.
- [ ] Logs sem dados pessoais nem segredos.
- [ ] `npm audit` no CI; Dependabot ativo.
- [ ] Testes de integração de todos os fluxos, incluindo os casos de erro:
  - token expirado e token reutilizado;
  - limite de tentativas estourado;
  - provedor com e-mail não verificado;
  - vínculo com conta não confirmada;
  - resposta igual no cadastro e no "esqueci a senha".
- [ ] LGPD (Fase 5): coletar só o necessário (e-mail e um nome de exibição opcional), página de privacidade, exportar e apagar a conta.

## Ameaças que este desenho cobre

| Ameaça | Defesa |
|---|---|
| Roubo de sessão por XSS | Cookie `HttpOnly` + CSP |
| CSRF | `SameSite=Lax` + conferência do `Origin`: pela Better Auth no login, por um guard nosso nas outras rotas |
| Força bruta / senhas vazadas de outros sites | Limite por IP + recusa de senhas vazadas + (Fase 5) passkeys e 2FA. Bloqueio por conta: decisão pendente. |
| Descobrir quem tem conta | Cadastro com resposta igual (doc) + teste do "esqueci a senha" |
| Tomada de conta pelo Google ou GitHub | Vínculo só com e-mail verificado, sem `trustedProviders`, e teste da conta não confirmada |
| Vazamento do banco | Senhas com scrypt; tokens de e-mail com validade; passkeys guardam só a chave pública |
| Segredo no repositório | Variáveis de ambiente + `.env` no `.gitignore` + varredura de segredos no CI |

## Fontes (lidas em 09/12/2026)

- Better Auth:
  - [e-mail e senha](https://better-auth.com/docs/authentication/email-password)
  - [e-mail](https://better-auth.com/docs/concepts/email)
  - [limite de tentativas](https://better-auth.com/docs/concepts/rate-limit)
  - [cookies](https://better-auth.com/docs/concepts/cookies)
  - [sessões](https://better-auth.com/docs/concepts/session-management)
  - [usuários e contas](https://better-auth.com/docs/concepts/users-accounts)
  - [segurança](https://better-auth.com/docs/reference/security)
  - [adaptador Prisma](https://better-auth.com/docs/adapters/prisma)
  - [Have I Been Pwned](https://better-auth.com/docs/plugins/have-i-been-pwned)
  - [GitHub](https://better-auth.com/docs/authentication/github)
  - [Google](https://better-auth.com/docs/authentication/google)
  - [Express](https://better-auth.com/docs/integrations/express)
  - [NestJS](https://better-auth.com/docs/integrations/nestjs)
  - [Auth.js agora é parte da Better Auth](https://better-auth.com/blog/authjs-joins-better-auth)
- Prisma: [Postgres local sem Docker](https://www.prisma.io/docs/local-development/postgres)
- Railway: [planos](https://docs.railway.com/pricing/plans)
