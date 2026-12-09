# Lab Tech: instruções para o Claude Code

Plataforma de estudos de tecnologia do zero, com cenas 3D isométricas mostrando como os dados se movem.
Leia antes de qualquer tarefa: `docs/SPEC.md` (produto, arquitetura, fases), `docs/CONTEUDO.md` (formato das lições) e, a partir da Fase 4, `docs/AUTH-SEGURANCA.md`.

## Stack
- `apps/web`: Angular (versão estável mais recente), standalone components, signals, SSR/prerender, deploy na Vercel.
- `apps/api` (Fase 4+): **NestJS + Prisma**, login pela **Better Auth**, Postgres na **Railway** (decidido em 09/12/2026). As regras de login e segurança estão em `docs/AUTH-SEGURANCA.md`.
- `content/`: JSON do conteúdo (fonte da verdade). Schema em `content/schema/lesson.ts`.

## Regras
- **Trabalhe uma fase por vez** (ver SPEC §5). Ao terminar, rode lint, testes, build e `content:check`, e mostre o que falta do critério "Pronto quando".
- **Conteúdo é dado, não código.** Nunca escreva texto de lição dentro de componente. Toda lição nova = um JSON novo, sem componente novo.
- **Não altere o texto do conteúdo** em `content/` sem pedir. Pode corrigir formato e tipos.
- Textos da interface em **pt-BR**; código, nomes de arquivos e identificadores em **inglês**.
- Siga os tokens do design system (SPEC §4). Não invente cores ou fontes.
- Acessibilidade é obrigatória: teclado, `aria-*`, contraste e `prefers-reduced-motion`.
- Segurança: nada de token no `localStorage`; segredos só em variáveis de ambiente; nunca commitar `.env`; nunca concatenar SQL.
- Antes de instalar uma dependência nova, diga por que ela é necessária.
- Antes de qualquer ação destrutiva (apagar arquivos, reescrever histórico, rodar migração em produção), pergunte.
- **Migrations do Prisma, quem roda é o Juan** (`npx prisma migrate dev`). Antes, mostre o SQL esperado; depois, confira se não veio mudança que não é da task.
- Commits pequenos, no padrão Conventional Commits (`feat:`, `fix:`, `docs:`...).

## Comandos (rodar na raiz; Node 22, ver `.nvmrc`)
- `npm install`: instala tudo uma vez, na raiz (workspaces do npm; um `package-lock.json` só)
- `npm run dev`: site local em `http://localhost:4300`
- `npm test` / `npm run lint` / `npm run build`: testes (Vitest), lint (ESLint) e build estático (`apps/web/dist/web/browser`)
- `npm run content:check`: valida o conteúdo (JSON, índice, trilhas e cada lição: campos e tipos, nós da cena, caminhos do pacote, balões e linhas destacadas)
- API local (Fase 4+): comando definido no passo 2 da Fase 4

## Máquina local
- O site sobe na porta **4300**. A 4200 é usada por outro projeto: não usar.
- Não rodar Docker nesta máquina. Ao encerrar servidores, parar só os processos deste projeto.
