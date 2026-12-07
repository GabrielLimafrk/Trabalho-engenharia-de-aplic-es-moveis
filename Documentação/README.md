# Arena de Jogos: Jogo da Velha e Batalha Naval Online

**Disciplina:** Aplicações Móveis — PUC Minas, campus Poços de Caldas
**Professor:** Will Machado

<!-- Cole aqui o QR Code do Expo Go (imagem) logo depois do nome do professor -->
<!-- Exemplo: ![QR Code Expo Go](PRESENTATION/qrcode.png) -->

## Integrantes

| Nome completo | Identificação no GitHub | E-mail cadastrado no app |
|---|---|---|
| Pedro Paulo Fonteles Tooda | @PedroTooda | zthiig@gmail.com |
| Gabriel de Paula Lima | @GabrielLimafrk | gabriellimafrk@hotmail.com |

---

## 1. Resumo do projeto

Aplicativo mobile feito com **React Native + Expo** em que o usuário cria uma conta, entra, escolhe um jogo e soma pontos em um **ranking global**. Todos os dados ficam em **persistência remota no Firebase** (Authentication e Firestore).

São dois jogos:

| Jogo | Modo | Como pontua |
|---|---|---|
| **Jogo da Velha** | Single-player, contra o computador | +10 pontos por vitória |
| **Batalha Naval** | **Multiplayer online**, por turnos, contra outro usuário | +20 pontos por vitória |

---

## 2. Processo de desenvolvimento

O trabalho foi feito em etapas, cada uma sobre a anterior.

### Etapa 1 — Base: autenticação, cadastro e Jogo da Velha
- Tela de **login** (e-mail e senha) e tela de **cadastro** com só os campos necessários: nome, e-mail e senha.
- O login usa o **Firebase Authentication**, que devolve o `uid` e um `token`. O token prova ao Firestore quem está logado.
- Ao cadastrar, o app grava o usuário na coleção `usuarios` (nome, e-mail e pontuação inicial 0).
- **Jogo da Velha** contra o computador. A cada vitória, o usuário ganha 10 pontos no Firestore.

### Etapa 2 — Ranking
- A tela de ranking lê todos os usuários ordenados por pontuação.
- Mostra **9 posições**: 4 usuários imediatamente acima, o usuário logado (destacado) e 4 abaixo.
- Quando faltam usuários de um lado, a lista completa com os do outro lado, para sempre chegar a 9 quando houver gente suficiente.

### Etapa 3 — Análise de viabilidade do multiplayer
O objetivo era um jogo **online por turnos**, sincronizado apenas por valores no banco de dados. A análise concluiu que era viável, com duas decisões de arquitetura:

1. O projeto usa a **API REST** do Firebase, sem o SDK, e por isso não tem listeners em tempo real. A sincronização foi feita por **polling**: a tela consulta o documento da partida a cada 2 segundos. Para um jogo por turnos isso é suficiente.
2. Cada partida é **um documento** no Firestore. Cada jogador grava só os próprios campos, então os dois não sobrescrevem um ao outro.

### Etapa 4 — Batalha Naval online
- **Lobby:** lista os outros usuários para desafiar e as partidas em andamento do usuário, com a situação de cada uma ("sua vez", "aguardando o adversário" etc.).
- **Posicionamento:** tabuleiro 6x6 com 3 navios (tamanhos 3, 2 e 2). O jogador escolhe direção horizontal ou vertical, toca na casa inicial e pode desfazer. O app valida limites e sobreposição.
- **Partida:** cada jogador atira no tabuleiro do outro. Só quem está na vez pode atirar; o outro vê "aguarde" e a tela se atualiza sozinha.
- **Fim da partida:** vence quem afundar todos os navios do adversário ou quem estiver contra um jogador que desistiu. **O vencedor soma os próprios pontos**, uma única vez, controlada pelo campo `pontuado`.

### Etapa 5 — Segurança (regras do Firestore)
- `usuarios`: qualquer usuário logado lê (para o ranking), mas cada um só cria e altera o **próprio** documento.
- `partidas`: só os **dois jogadores** leem e gravam, e os jogadores da partida não podem ser trocados depois de criada.
- Ao testar, o erro `Missing or insufficient permissions` mostrou que as regras precisam ser **publicadas** no Console do Firebase (arquivo `firestore.rules`).

### Etapa 6 — Correções encontradas nos testes
| Problema | Causa | Solução |
|---|---|---|
| Nada acontecia ao tocar em um jogador | `Alert.alert` não funciona no navegador, e o erro ficava invisível | Criado `SRC/aviso.js`, que usa `window.alert`/`confirm` na web e `Alert` no celular |
| Mensagem de erro genérica | O `pedir()` escondia o erro real do Firestore | Agora mostra a mensagem original do Firebase |
| Regras recusadas ao salvar | O Firestore não aceita `||` no início de uma linha | Regras reescritas com função auxiliar e condições em uma linha |
| Jogada "voltava" na tela | Uma resposta antiga do polling sobrescrevia a jogada recém-feita | Contador de versão local e trava durante o envio da jogada |
| Tabuleiro perdia toques | Componente criado dentro de outro era remontado a cada atualização | O tabuleiro virou uma função de desenho, sem remontar |

### Etapa 7 — Menu de jogos
Depois do login, o usuário vê a tela **"Escolha o jogo"** com Jogo da Velha, Batalha Naval, Ranking e Sair.

---

## 3. Arquitetura do código

```
App.js                      Navegação por estado (telas públicas x telas logadas)
index.js                    Ponto de entrada do Expo
firestore.rules             Regras de segurança do Firestore
SRC/
  configFirebase.js         Configuração do projeto e chamadas ao Authentication
  usuarios.js               Acesso ao Firestore: usuários, pontos e ranking
  partidas.js               Acesso ao Firestore: partidas da Batalha Naval
  aviso.js                  Alertas e confirmações que funcionam no celular e na web
  telas/
    Entrar.js               Login
    Cadastro.js             Cadastro de usuário
    Menu.js                 Escolha do jogo
    Jogo.js                 Jogo da Velha (contra o computador)
    BatalhaLobby.js         Escolha do adversário e lista de partidas
    BatalhaNaval.js         Posicionamento, tiros e sincronização da partida
    Classificacao.js        Ranking (4 acima + eu + 4 abaixo)
  bd/                       Exportação do banco de dados do Firebase
PRESENTATION/               Vídeo MP4 de demonstração
```

Separação de responsabilidades: as **telas** cuidam da interface e das regras do jogo, e os arquivos `usuarios.js` e `partidas.js` concentram **todo** o acesso ao banco. Nenhuma tela fala diretamente com o Firebase.

---

## 4. Projeto do banco de dados (Firestore)

### Coleção `usuarios` (documento = `uid` do usuário)
| Campo | Tipo | Descrição |
|---|---|---|
| `nome` | string | Nome exibido no ranking |
| `email` | string | E-mail do usuário |
| `pontuacao` | integer | Total de pontos |

### Coleção `partidas` (documento com ID automático)
| Campo | Tipo | Descrição |
|---|---|---|
| `jogador1Id`, `jogador1Nome` | string | Quem desafiou (começa atirando) |
| `jogador2Id`, `jogador2Nome` | string | Quem foi desafiado |
| `navios1`, `navios2` | array de integer | Casas ocupadas por cada jogador (0 a 35) |
| `pronto1`, `pronto2` | boolean | Se o jogador já confirmou os navios |
| `tiros1`, `tiros2` | array de integer | Tiros dados por cada jogador no tabuleiro do outro |
| `vez` | string | `uid` de quem deve jogar agora |
| `vencedor` | string | `uid` do vencedor (vazio enquanto a partida corre) |
| `pontuado` | boolean | Se o vencedor já recebeu os pontos |

### Como a sincronização funciona
```
Jogador A (na vez)                Firestore (partidas/{id})              Jogador B (esperando)
      │  toca numa casa                    │                                     │
      │── grava tiros1, vez=B ────────────▶│                                     │
      │                                    │◀──── consulta a cada 2 s ───────────│
      │                                    │───── devolve tiros1, vez=B ────────▶│
      │                                    │                         B vê o tiro e joga
```

---

## 5. Ferramentas utilizadas

- **React Native** e **Expo / Expo Go** (execução no celular via QR Code)
- **Firebase Authentication** (API REST), login por e-mail e senha
- **Firebase Firestore** (API REST), persistência remota
- **JavaScript (ES6+)**
- **GitHub**, para versionamento e entrega

> O projeto usa as APIs REST do Firebase com `fetch`, e não o SDK. Por isso a navegação é feita por estado no `App.js`, sem biblioteca de rotas.

---

## 6. Solução desenvolvida

### Fluxo do usuário
1. **Entrar** ou **Criar conta** (nome, e-mail e senha).
2. No **Menu**, escolher **Jogo da Velha**, **Batalha Naval** ou **Ranking**.
3. **Jogo da Velha:** jogar contra o computador; cada vitória vale 10 pontos.
4. **Batalha Naval:**
   1. Abrir o lobby e tocar em um jogador para desafiá-lo (ou abrir uma partida já em andamento).
   2. Posicionar os 3 navios e confirmar.
   3. Quando os dois estiverem prontos, o jogador 1 atira primeiro e os turnos se alternam.
   4. Quem afundar todos os navios do adversário vence e ganha 20 pontos.
5. No **Ranking**, ver a própria posição e os 4 usuários acima e abaixo.

### Requisitos do trabalho
| Requisito | Atendido por |
|---|---|
| Tela de autenticação | `Entrar.js` |
| Tela de cadastro, só com campos necessários | `Cadastro.js` (nome, e-mail, senha) |
| Tela de jogo single-player | `Jogo.js` (Jogo da Velha) |
| Ranking com pelo menos 9 usuários (4 acima, eu, 4 abaixo) | `Classificacao.js` + `cortarClassificacao()` |
| Persistência remota no Firebase | Authentication + Firestore |
| **Extra:** multiplayer por turnos | `BatalhaLobby.js` + `BatalhaNaval.js` + `partidas.js` |

---

## 7. Como executar

**Basta abrir o link:** https://snack.expo.dev/@pedrotooda/98295c

---

## 8. Limitações e melhorias futuras

- As posições dos navios dos dois jogadores ficam no mesmo documento, então um usuário técnico poderia lê-las. Para esconder de verdade, seria preciso validar as jogadas em **Cloud Functions**.
- O polling a cada 2 s gera leituras constantes; com o SDK do Firebase seria possível usar listeners em tempo real.
- Partidas abandonadas sem desistência ficam em andamento até alguém desistir.
- Possíveis evoluções: tabuleiro e frota maiores, chat na partida, histórico de partidas e notificações de desafio.
