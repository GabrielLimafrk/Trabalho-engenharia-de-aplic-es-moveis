import { configuracao } from './configFirebase';

export const base =
  'https://firestore.googleapis.com/v1/projects/' +
  configuracao.projectId +
  '/databases/(default)/documents';

// Faz o pedido para o Firestore (o token prova que o usuário está logado)
export async function pedir(endereco, metodo, token, corpo) {
  const resposta = await fetch(endereco, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await resposta.json();

  const erro = dados.error || (Array.isArray(dados) && dados[0] && dados[0].error);
  if (erro) {
    throw new Error(erro.message || 'Erro ao acessar o banco de dados');
  }
  return dados;
}

// Salva o usuário no banco (coleção "usuarios")
export async function salvarUsuario(uid, nome, email, token) {
  await pedir(base + '/usuarios/' + uid, 'PATCH', token, {
    fields: {
      nome: { stringValue: nome },
      email: { stringValue: email },
      pontuacao: { integerValue: '0' },
    },
  });
}

// Soma pontos para o usuário
export async function somarPontos(uid, pontos, token) {
  const endereco = base + '/usuarios/' + uid;

  // 1) lê a pontuação atual
  const atual = await pedir(endereco, 'GET', token);
  const pontosAtuais = Number(atual.fields.pontuacao.integerValue);

  // 2) grava a nova pontuação (só o campo "pontuacao")
  await pedir(endereco + '?updateMask.fieldPaths=pontuacao', 'PATCH', token, {
    fields: { pontuacao: { integerValue: String(pontosAtuais + pontos) } },
  });
}

// Busca todos os usuários, do maior para o menor ponto
export async function buscarClassificacao(token) {
  const dados = await pedir(base + ':runQuery', 'POST', token, {
    structuredQuery: {
      from: [{ collectionId: 'usuarios' }],
      orderBy: [{ field: { fieldPath: 'pontuacao' }, direction: 'DESCENDING' }],
    },
  });

  const lista = [];
  dados.forEach((item) => {
    if (item.document) {
      const campos = item.document.fields;
      lista.push({
        id: item.document.name.split('/').pop(),
        nome: campos.nome.stringValue,
        pontuacao: Number(campos.pontuacao.integerValue),
      });
    }
  });

  // coloca a posição de cada um
  for (let i = 0; i < lista.length; i++) {
    lista[i].posicao = i + 1;
  }
  return lista;
}

// Pega 4 acima + o usuário + 4 abaixo (9 no total, se existirem)
export function cortarClassificacao(lista, uid) {
  const i = lista.findIndex((u) => u.id === uid);

  let inicio = i - 4;
  let fim = i + 5;

  // se faltar gente em cima, pega mais embaixo
  if (inicio < 0) {
    fim = fim - inicio;
    inicio = 0;
  }
  // se faltar gente embaixo, pega mais em cima
  if (fim > lista.length) {
    inicio = inicio - (fim - lista.length);
    fim = lista.length;
  }
  if (inicio < 0) {
    inicio = 0;
  }

  return lista.slice(inicio, fim);
}
