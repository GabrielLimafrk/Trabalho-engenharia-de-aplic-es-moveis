import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { buscarClassificacao, cortarClassificacao } from '../usuarios';

export default function Classificacao({ navigation, usuario }) {
  const [lista, setLista] = useState([]);
  const uid = usuario.uid;

  // roda uma vez quando a tela abre
  useEffect(() => {
    async function carregar() {
      const todos = await buscarClassificacao(usuario.token);
      setLista(cortarClassificacao(todos, uid));
    }
        carregar();
  }, [uid, usuario.token]);

  return (
    <View style={styles.tela}>
      <TouchableOpacity style={styles.botao} onPress={() => navigation.goBack()}>
        <Text style={styles.textoBotao}>Voltar ao menu</Text>
      </TouchableOpacity>

      <View style={styles.linha}>
        <Text style={[styles.posicao, styles.negrito]}>Pos.</Text>
        <Text style={[styles.nome, styles.negrito]}>Usuário</Text>
        <Text style={[styles.pontos, styles.negrito]}>Pontos</Text>
      </View>

      <FlatList
        data={lista}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.linha, item.id == uid && styles.eu]}>
            <Text style={styles.posicao}>{item.posicao}º</Text>
            <Text style={styles.nome}>{item.nome}</Text>
            <Text style={styles.pontos}>{item.pontuacao}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, padding: 15 },
  linha: { flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderColor: '#ccc' },
  eu: { backgroundColor: '#cfe0ff' },
  posicao: { width: 50 },
  nome: { flex: 1 },
  pontos: { width: 60, textAlign: 'right' },
  negrito: { fontWeight: 'bold' },
  botao: { backgroundColor: '#2b3a67', padding: 12, borderRadius: 6, alignItems: 'center', marginBottom: 12 },
  textoBotao: { color: 'white', fontSize: 16 },
});
