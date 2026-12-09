# Conteúdo: como as lições funcionam

O conteúdo da plataforma **não fica no código nem no banco**. Ele fica em arquivos JSON versionados no Git, em `content/`. O frontend lê esses arquivos em tempo de build (prerender) e o motor de lição desenha tudo.

## Arquivos

| Arquivo | O que tem |
|---|---|
| `content/tracks.json` | As 5 etapas + bloco "Sempre junto", com as 31 trilhas (código, título, descrição, cor e ids das lições já prontas). Também traz os 6 passos do método e o ciclo de cada lição. Campos opcionais da trilha: `complete: true` (selo "trilha completa") e `route` (tela especial no lugar das lições, ex.: `"/ambiente"`). Formato em `content/schema/tracks.ts`. |
| `content/lessons/index.json` | Lista de todas as lições (id, trilha, ordem, título e `shortTitle`, o título curto da lista lateral da lição e da página da trilha). |
| `content/lessons/<id>.json` | Uma lição completa. Formato em `content/schema/lesson.ts`. |
| `content/metodo.json` | A tela "Pense como dev": 6 passos, modos Criar/Alterar/Debugar com perguntas e exemplos resolvidos, "Siga o dado" e regras de ouro. |
| `content/ambiente.json` | A tela "Preparar o ambiente": comandos por sistema (win/mac/linux) e por ferramenta, primeiro programa, "do código até a CPU" e erros comuns. Tem `checkedAt` (data da última conferência dos comandos). |

## Lições que já existem (10)

- `fundamentos-01`: O que acontece quando você aperta uma tecla?
- `redes-01`: O que acontece quando você digita um endereço?
- `logica-01` a `logica-08`: a trilha de Lógica completa, com código em pseudocódigo, C#, Python, C++, TypeScript e Java.

## Anatomia de uma lição (o que o motor precisa desenhar)

1. **Cabeçalho**: trilha, "Lição N de M", título (pergunta-gancho), subtítulo, selos (nível, do campo `level`, e nº de passos).
2. **4 cards de métricas** (`step.metrics`): mudam a cada passo; nas lições de Lógica funcionam como o "watch" de um depurador (valores das variáveis).
3. **Cena isométrica** (`scene`): plano em losango com grade, blocos 3D (cubos isométricos desenhados com 3 polígonos), linhas entre blocos (tracejadas quando inativas, sólidas e coloridas no caminho do passo), o **pacote** (círculo laranja = pedido/dado, verde = resposta/resultado) andando pelo `path`, e o **balão** com o que está dentro do pacote. Botões Pausar/Continuar e Repetir.
4. **Painel de código** (quando `code` não é nulo): abas das 6 linguagens, linhas numeradas, linhas de `step.highlight[lang]` destacadas, rodapé "Como rodar" + link para Preparar o ambiente.
5. **Stepper**: N círculos clicáveis (atual, concluídos, futuros).
6. **Painel lateral**: tag, título, texto, Analogia, Ideia-chave, Vocabulário EN → PT, Voltar/Próximo.
7. **Teste rápido sem olhar**: pergunta + botão "Mostrar resposta".
8. **Pense como dev · Se quebrar aqui**: sintoma + como investigar + link para o método.
9. **Lista de lições da trilha** na lateral esquerda.

## Animação do pacote

- O pacote percorre o `path` com velocidade constante (interpolação linear por distância entre os pontos), leva cerca de 2,4 s, espera cerca de 0,8 s e repete.
- O pacote é desenhado um pouco acima do ponto (y − 13) para parecer "flutuar" sobre o bloco.
- Ao trocar de passo, a animação recomeça do início e a resposta do quiz é escondida.
- **`prefers-reduced-motion`**: não animar; mostrar o caminho inteiro destacado e o pacote parado no destino.

## Como adicionar uma lição nova

1. Copie uma lição parecida de `content/lessons/`.
2. Ajuste `scene.nodes` (posições dentro de 680 × 430; deixe espaço para o rótulo embaixo de cada bloco e para o balão).
3. Escreva os passos (8 é o padrão). Cada passo: **uma ideia só**, texto curto, analogia, termo em inglês, quiz e "se quebrar aqui".
4. Se tiver código, escreva as 6 versões e preencha `highlight` de cada passo.
5. Adicione o id em `content/lessons/index.json` (com `title` igual ao da lição e um `shortTitle`) e em `lessons` da trilha em `content/tracks.json`.
6. Rode `npm run content:check` (valida o JSON contra o schema e confere ids de nós, caminhos e linhas destacadas).
7. Pronto: a página `/licao/<id>` e a lista da trilha saem sozinhas do `index.json` no build. Não precisa mexer em rota nem em componente.

## Regras pedagógicas (valem para todo conteúdo)

- O aluno **não sabe nada**. Nenhum termo sem explicação na primeira vez.
- Ver antes de ler: a cena mostra, o texto explica.
- Uma ideia por passo. Teste de memória em todo passo. "Se quebrar aqui" em todo passo.
- Termos técnicos sempre com o inglês ao lado.
- Tudo que descreve o mundo atual (versões, comandos, preços) precisa de data de conferência.
