# Lab Tech

Plataforma aberta e gratuita para aprender tecnologia do zero, com cenas isométricas que mostram **como os dados vão e voltam** dentro de um código, de um sistema ou de uma rede.

- Produto, telas, arquitetura e fases: [`docs/SPEC.md`](docs/SPEC.md)
- Formato das lições: [`docs/CONTEUDO.md`](docs/CONTEUDO.md)
- Login e segurança (Fase 4): [`docs/AUTH-SEGURANCA.md`](docs/AUTH-SEGURANCA.md)

## Estrutura

```text
apps/web/   site em Angular 22, pré-gerado (HTML estático), publicado na Vercel
content/    lições e telas em JSON: a fonte da verdade do conteúdo
docs/       especificação
tools/      scripts do repositório (ex.: content-check)
```

A API (NestJS + Prisma, com login pela Better Auth) entra em `apps/api` na Fase 4.

## Como rodar

Requisitos: Node 22 (o `.nvmrc` fixa a versão) e npm.

```bash
nvm use          # troca para o Node 22 do .nvmrc
npm install      # instala tudo, uma vez, na raiz
npm run dev      # abre o site em http://localhost:4300
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Site local em `http://localhost:4300`, recarregando a cada mudança |
| `npm test` | Testes do site (Vitest) |
| `npm run lint` | Verifica padrões e erros comuns no código (ESLint) |
| `npm run build` | Gera o site estático em `apps/web/dist/web/browser` |
| `npm run content:check` | Valida o conteúdo: JSON, índice de lições e trilhas |

O CI (GitHub Actions) roda `content:check`, `lint`, `test` e `build` em cada pull request e em cada push na `main`.

## Licença

- **Código:** [MIT](LICENSE). Pode usar, copiar e modificar, mantendo o aviso de autoria.
- **Conteúdo das lições e telas (`content/`):** [CC BY-SA 4.0](content/LICENSE). Pode usar e adaptar, citando a autoria e mantendo a mesma licença.
