import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Tela inicial depois do login: o usuário escolhe qual jogo quer jogar
export default function Menu({ navigation, usuario, sair }) {
  return (
    <View style={styles.tela}>
      <Text style={styles.titulo}>Escolha o jogo</Text>
      <Text style={styles.email}>{usuario.email}</Text>

      <TouchableOpacity style={styles.botao} onPress={() => navigation.navigate('Jogo')}>
        <Text style={styles.icone}>❌⭕</Text>
        <Text style={styles.textoBotao}>Jogo da Velha</Text>
        <Text style={styles.descricao}>Contra o computador</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao} onPress={() => navigation.navigate('BatalhaLobby')}>
        <Text style={styles.icone}>🚢</Text>
        <Text style={styles.textoBotao}>Batalha Naval</Text>
        <Text style={styles.descricao}>Multiplayer online</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botaoRanking} onPress={() => navigation.navigate('Classificacao')}>
        <Text style={styles.textoBotao}>Ranking</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => sair()}>
        <Text style={styles.sair}>Sair</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 28, marginBottom: 4 },
  email: { color: '#777', marginBottom: 24 },
  botao: { backgroundColor: '#2b3a67', padding: 18, borderRadius: 10, marginBottom: 14, width: 260, alignItems: 'center' },
  botaoRanking: { backgroundColor: '#555', padding: 12, borderRadius: 6, marginTop: 6, width: 260, alignItems: 'center' },
  icone: { fontSize: 32, marginBottom: 4 },
  textoBotao: { color: 'white', fontSize: 18 },
  descricao: { color: '#c9d3f0', marginTop: 2 },
  sair: { color: 'red', marginTop: 16 },
});
