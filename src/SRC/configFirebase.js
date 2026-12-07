// Configuração do Firebase
// Cole aqui a apiKey do seu projeto (Configurações do projeto > Seus apps)
export const configuracao = {
  apiKey: "AIzaSyB5eRu8ka9iZqK8-7NruLeYcHbQIM1UtXw",
  projectId: 'jogo-velha-trab',
};

const enderecoAuth = 'https://identitytoolkit.googleapis.com/v1/accounts:';

// Faz o pedido para o Firebase Authentication
async function chamarAuth(acao, email, senha) {
  const resposta = await fetch(enderecoAuth + acao + '?key=' + configuracao.apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email, password: senha, returnSecureToken: true }),
  });
  const dados = await resposta.json();

  if (dados.error) {
    throw new Error(dados.error.message);
  }
  // uid = identificação do usuário, token = "chave" para acessar o banco
  return { uid: dados.localId, token: dados.idToken, email: dados.email };
}

// Cria uma conta nova
export function criarConta(email, senha) {
  return chamarAuth('signUp', email, senha);
}

// Entra com uma conta que já existe
export function entrarNaConta(email, senha) {
  return chamarAuth('signInWithPassword', email, senha);
}
