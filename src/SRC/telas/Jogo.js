import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { somarPontos } from '../usuarios';

// Combinações que dão vitória (posições do tabuleiro de 0 a 8)
const vitorias = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

// Retorna 'X', 'O', 'empate' ou null (jogo continua)
function verificar(tabuleiro) {
  for (let i = 0; i < vitorias.length; i++) {
    const [a, b, c] = vitorias[i];
    if (tabuleiro[a] != '' && tabuleiro[a] == tabuleiro[b] && tabuleiro[a] == tabuleiro[c]) {
      return tabuleiro[a];
    }
  }
  if (!tabuleiro.includes('')) {
    return 'empate';
  }
  return null;
}

export default function Jogo({ navigation, usuario, sair }) {
  const [tabuleiro, setTabuleiro] = useState(['', '', '', '', '', '', '', '', '']);
  const [resultado, setResultado] = useState(null);

  async function terminar(res) {
    setResultado(res);
    // usuário (X) ganhou: soma 10 pontos
    if (res == 'X') {
      await somarPontos(usuario.uid, 10, usuario.token);
    }
  }

  function jogar(posicao) {
    if (tabuleiro[posicao] != '' || resultado != null) {
      return;
    }

    // jogada do usuário
    const copia = [...tabuleiro];
    copia[posicao] = 'X';
    setTabuleiro(copia);

    const res = verificar(copia);
    if (res != null) {
      terminar(res);
      return;
    }

    // jogada do computador: escolhe uma casa vazia aleatória
    const vazias = [];
    for (let i = 0; i < 9; i++) {
      if (copia[i] == '') {
        vazias.push(i);
      }
    }
    const escolhida = vazias[Math.floor(Math.random() * vazias.length)];
    copia[escolhida] = 'O';
    setTabuleiro([...copia]);

    const res2 = verificar(copia);
    if (res2 != null) {
      terminar(res2);
    }
  }

  function novaPartida() {
    setTabuleiro(['', '', '', '', '', '', '', '', '']);
    setResultado(null);
  }

  let mensagem = 'Sua vez (X)';
  if (resultado == 'X') mensagem = 'Você ganhou! +10 pontos';
  if (resultado == 'O') mensagem = 'O computador ganhou';
  if (resultado == 'empate') mensagem = 'Empate';

  return (
    <View style={styles.tela}>
      <Text style={styles.mensagem}>{mensagem}</Text>

      <View style={styles.tabuleiro}>
        {tabuleiro.map((valor, i) => (
          <TouchableOpacity key={i} style={styles.casa} onPress={() => jogar(i)}>
            <Text style={styles.simbolo}>{valor}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.botao} onPress={novaPartida}>
        <Text style={styles.textoBotao}>Nova partida</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao} onPress={() => navigation.navigate('Classificacao')}>
        <Text style={styles.textoBotao}>Ranking</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao} onPress={() => navigation.navigate('Menu')}>
        <Text style={styles.textoBotao}>Menu de jogos</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => sair()}>
        <Text style={styles.sair}>Sair</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mensagem: { fontSize: 20, marginBottom: 20 },
  tabuleiro: { width: 300, flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 },
  casa: {
    width: 100,
    height: 100,
    borderWidth: 1,
    borderColor: 'black',
    alignItems: 'center',
    justifyContent: 'center',
  },
  simbolo: { fontSize: 40 },
  botao: { backgroundColor: '#2b3a67', padding: 12, borderRadius: 6, marginBottom: 10, width: 200, alignItems: 'center' },
  textoBotao: { color: 'white', fontSize: 16 },
  sair: { color: 'red', marginTop: 10 },
});
