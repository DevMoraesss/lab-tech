# Login, cadastro e segurança (Fase 4 e 5)

> **Atenção (08/12/2026):** o backend passou a ser **Node + TypeScript**. Este documento ainda descreve a implementação com ASP.NET Core Identity. As regras de segurança continuam valendo: cookie de sessão, CSRF, provedores, vínculo de contas, endpoints e checklist. Só a parte específica de .NET será reescrita antes da Fase 4, quando o banco e a biblioteca de login forem escolhidos.

## Decisão

- **Três formas de entrar, nenhuma obrigatória:** e-mail e senha, Google ou GitHub. O usuário escolhe.
- **Login é opcional.** Todo o conteúdo continua aberto sem conta. A conta serve para sincronizar progresso e revisões entre aparelhos e, no futuro, para usar o Laboratório.
- **Implementação: ASP.NET Core Identity (.NET 10)** na API. Nada de autenticação feita à mão: senhas, tokens de e-mail, bloqueio por tentativas e passkeys vêm prontos e revisados do framework.

## Arquitetura da sessão

```
Navegador ──► app.<dominio>/api/*  ──(rewrite da Vercel)──►  API .NET
             (mesma origem)                                     │
             cookie de sessão HttpOnly                           └─► Postgres
```

- **Sessão por cookie**, não por token no navegador:
  - `HttpOnly` (o JavaScript não lê o cookie, o que protege contra XSS);
  - `Secure`;
  - `SameSite=Lax`;
  - nome com prefixo `__Host-`.
- **Nunca** guardar token de acesso em `localStorage` ou `sessionStorage`.
- Front e API na **mesma origem** via rewrite `/api/*`. Isso evita CORS e cookie de terceiros.
- **CSRF:** o antiforgery do ASP.NET Core é configurado com o cabeçalho `X-XSRF-TOKEN` e o cookie `XSRF-TOKEN`. O `HttpClient` do Angular já envia esse cabeçalho sozinho em requisições que mudam dados na mesma origem.
- **Duração da sessão:** expiração deslizante (ex.: 14 dias com "lembrar de mim" e 12 horas sem ele). Trocar o *security stamp* derruba as outras sessões quando a senha muda.

## Provedores

| Provedor | Pacote | Cuidados |
|---|---|---|
| E-mail + senha | Identity | Confirmação de e-mail **obrigatória** antes de sincronizar dados. Senha mínima de 12 caracteres, sem regras chatas de símbolo. Opcional: recusar senhas vazadas pela API de k-anonimato do Have I Been Pwned (Pwned Passwords). |
| Google | `Microsoft.AspNetCore.Authentication.Google` | Só aceitar e-mail com `email_verified = true`. |
| GitHub | `AspNet.Security.OAuth.GitHub` (aspnet-contrib) | Pedir o escopo `user:email` e usar só o e-mail **primário e verificado** (endpoint `/user/emails`). |

> Atenção: o `MapIdentityApi` do .NET não cobre login externo (Google/GitHub). Use endpoints próprios com `SignInManager` e `ExternalLoginInfo`.

**Vincular contas:** se alguém entra com o Google e já existe uma conta com o mesmo e-mail, **só vincule automaticamente se os dois lados tiverem o e-mail verificado**. Caso contrário, peça para a pessoa entrar pelo método antigo e vincular em `/conta`. Isso impede que alguém tome uma conta usando um provedor com e-mail não verificado.

## Endpoints

| Método | Rota | Observação |
|---|---|---|
| POST | `/api/auth/register` | Resposta sempre igual, exista ou não o e-mail (não revela quem tem conta) |
| POST | `/api/auth/login` | Bloqueio após 5 erros seguidos por 15 min (lockout do Identity) |
| POST | `/api/auth/logout` | |
| POST | `/api/auth/confirm-email`, `/api/auth/resend-confirmation` | Token de uso único com validade |
| POST | `/api/auth/forgot-password`, `/api/auth/reset-password` | Resposta sempre igual; token expira em 1 h |
| GET | `/api/auth/external/{provider}` + callback | OAuth com `state` e PKCE, URLs de retorno fixas |
| GET | `/api/me` | Dados mínimos do usuário |
| GET/PUT | `/api/progress` | Progresso por lição + preferências (linguagem, sistema) |
| GET/POST | `/api/reviews` | Fila de revisões das Provas |
| GET | `/api/account/export` | Fase 5 (LGPD): exportar dados em JSON |
| DELETE | `/api/account` | Fase 5 (LGPD): apagar conta e dados, com reautenticação |
| | Passkeys | Fase 5: Identity do .NET 10 com `IdentityOptions.Stores.SchemaVersion = Version3`, que cria a tabela de passkeys |

## Modelo de dados (além das tabelas do Identity)

- `user_progress (user_id, lesson_id, last_step, completed_at, updated_at)`
- `review_item (user_id, lesson_id, step_index, due_at, interval_days, last_result)`
- `user_settings (user_id, code_lang, os, theme)`
- `auth_event (id, user_id null, type, ip_hash, user_agent, created_at)`: auditoria de login, falha, troca de senha. **Sem senha, sem token, sem e-mail em texto no log.**

## Checklist de segurança (precisa estar 100% antes de publicar a Fase 4)

- [ ] HTTPS em tudo; HSTS.
- [ ] Cabeçalhos: `Content-Security-Policy` (sem `unsafe-inline` em script), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`.
- [ ] Rate limiting (middleware nativo do ASP.NET Core) em login, cadastro, esqueci a senha e reenvio de confirmação.
- [ ] Mensagens de erro genéricas (sem "e-mail não encontrado").
- [ ] Segredos (client secrets OAuth, connection string, chave de e-mail) **só em variáveis de ambiente**. Local: `dotnet user-secrets`. Nunca no Git.
- [ ] Validação de entrada em todos os endpoints; EF Core com parâmetros (nada de SQL concatenado).
- [ ] Logs sem dados pessoais nem segredos.
- [ ] Dependências: `dotnet list package --vulnerable` e `npm audit` no CI; CodeQL ou Dependabot ativos.
- [ ] Testes de integração para todos os fluxos de autenticação, incluindo os casos de erro (token expirado, token reutilizado, conta bloqueada, provedor com e-mail não verificado).
- [ ] LGPD: coletar só o necessário (e-mail, nome de exibição opcional), página de privacidade, exportar e apagar conta.

## Ameaças que este desenho cobre

| Ameaça | Defesa |
|---|---|
| Roubo de sessão por XSS | Cookie `HttpOnly` + CSP |
| CSRF | `SameSite=Lax` + antiforgery |
| Força bruta / credential stuffing | Lockout + rate limit + (opcional) bloqueio de senhas vazadas + passkeys |
| Descobrir quem tem conta | Respostas iguais em cadastro e recuperação |
| Tomada de conta via OAuth | Vincular só com e-mail verificado dos dois lados; `state` + PKCE |
| Vazamento do banco | Senhas com hash do Identity; passkeys guardam só chave pública |
| Segredo no repositório | Variáveis de ambiente + varredura de segredos no CI |
