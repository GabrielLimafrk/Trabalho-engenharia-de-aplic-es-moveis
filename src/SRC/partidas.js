import { base, pedir } from './usuarios';

// Regras do tabuleiro: 6x6 e três navios (tamanhos 3, 2 e 2)
export const TAMANHO = 6;
export const NAVIOS = [3, 2, 2];
export const PONTOS_VITORIA = 20;

// ---------- conversão entre o formato do Firestore e objetos simples ----------

function lerLista(campo) {
  if (campo && campo.arrayValue && campo.arrayValue.values) {
    return campo.arrayValue.values.map((v) => Number(v.integerValue));
  }
  return [];
}

function paraLista(lista) {
  if (lista.length == 0) {
    return { arrayValue: {} };
  }
  return { arrayValue: { values: lista.map((n) => ({ integerValue: String(n) })) } };
}

function lerPartida(doc) {
  const f = doc.fields;
  return {
    id: doc.name.split('/').pop(),
    jogador1Id: f.jogador1Id.stringValue,
    jogador1Nome: f.jogador1Nome.stringValue,
    jogador2Id: f.jogador2Id.stringValue,
    jogador2Nome: f.jogador2Nome.stringValue,
    navios1: lerLista(f.navios1),
    navios2: lerLista(f.navios2),
    pronto1: f.pronto1.booleanValue == true,
    pronto2: f.pronto2.booleanValue == true,
    tiros1: lerLista(f.tiros1), // tiros dados pelo jogador 1 no tabuleiro do jogador 2
    tiros2: lerLista(f.tiros2), // tiros dados pelo jogador 2 no tabuleiro do jogador 1
    vez: f.vez.stringValue,
    vencedor: f.vencedor.stringValue,
    pontuado: f.pontuado.booleanValue == true,
  };
}

// Monta a query "campo == valor" na coleção partidas
function consulta(campo, valor) {
  return {
    structuredQuery: {
      from: [{ collectionId: 'partidas' }],
      where: {
        fieldFilter: {
          field: { fieldPath: campo },
          op: 'EQUAL',
          value: { stringValue: valor },
        },
      },
    },
  };
}

// Grava só os campos informados (updateMask), assim ninguém apaga o que o outro jogador gravou
async function gravarCampos(partidaId, campos, token) {
  const mascara = Object.keys(campos)
    .map((c) => 'updateMask.fieldPaths=' + c)
    .join('&');
  await pedir(base + '/partidas/' + partidaId + '?' + mascara, 'PATCH', token, {
    fields: campos,
  });
}

// ---------- operações no banco ----------

// Quem desafia é o jogador 1 e começa atirando
export async function criarPartida(eu, adversario, token) {
  const doc = await pedir(base + '/partidas', 'POST', token, {
    fields: {
      jogador1Id: { stringValue: eu.uid },
      jogador1Nome: { stringValue: eu.nome },
      jogador2Id: { stringValue: adversario.id },
      jogador2Nome: { stringValue: adversario.nome },
      navios1: paraLista([]),
      navios2: paraLista([]),
      pronto1: { booleanValue: false },
      pronto2: { booleanValue: false },
      tiros1: paraLista([]),
      tiros2: paraLista([]),
      vez: { stringValue: eu.uid },
      vencedor: { stringValue: '' },
      pontuado: { booleanValue: false },
    },
  });
  return lerPartida(doc);
}

export async function buscarPartida(partidaId, token) {
  const doc = await pedir(base + '/partidas/' + partidaId, 'GET', token);
  return lerPartida(doc);
}

// Partidas em andamento em que o usuário participa (como jogador 1 ou 2)
export async function buscarMinhasPartidas(uid, token) {
  const como1 = await pedir(base + ':runQuery', 'POST', token, consulta('jogador1Id', uid));
  const como2 = await pedir(base + ':runQuery', 'POST', token, consulta('jogador2Id', uid));

  const lista = [];
  como1.concat(como2).forEach((item) => {
    if (item.document) {
      const p = lerPartida(item.document);
      if (p.vencedor == '') {
        lista.push(p);
      }
    }
  });
  return lista;
}

// Guarda a posição dos navios do jogador e marca que ele está pronto
export async function salvarNavios(partidaId, souJogador1, navios, token) {
  const n = souJogador1 ? '1' : '2';
  const campos = {};
  campos['navios' + n] = paraLista(navios);
  campos['pronto' + n] = { booleanValue: true };
  await gravarCampos(partidaId, campos, token);
}

// Guarda a lista de tiros, passa a vez e (se acabou) o vencedor
export async function salvarTiro(partidaId, souJogador1, tiros, proximaVez, vencedor, token) {
  const n = souJogador1 ? '1' : '2';
  const campos = {};
  campos['tiros' + n] = paraLista(tiros);
  campos.vez = { stringValue: proximaVez };
  campos.vencedor = { stringValue: vencedor };
  await gravarCampos(partidaId, campos, token);
}

export async function definirVencedor(partidaId, vencedorId, token) {
  await gravarCampos(partidaId, { vencedor: { stringValue: vencedorId } }, token);
}

export async function marcarPontuado(partidaId, token) {
  await gravarCampos(partidaId, { pontuado: { booleanValue: true } }, token);
}
