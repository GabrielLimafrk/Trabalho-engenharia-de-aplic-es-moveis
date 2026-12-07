import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { avisar } from '../aviso';
import { buscarClassificacao } from '../usuarios';
import { buscarMinhasPartidas, criarPartida } from '../partidas';

export default function BatalhaLobby({ navigation, usuario }) {
  const [jogadores, setJogadores] = useState([]); // todos, menos eu
  const [meuNome, setMeuNome] = useState('');
  const [partidas, setPartidas] = useState([]);

  // carrega os usuários uma vez
  useEffect(() => {
    async function carregar() {
      try {
        const todos = await buscarClassificacao(usuario.token);
        setMeuNome(todos.find((u) => u.id == usuario.uid).nome);
        setJogadores(todos.filter((u) => u.id != usuario.uid));
      } catch (erro) {
        avisar('Erro', 'Não foi possível carregar os jogadores: ' + erro.message);
      }
    }
    carregar();
  }, [usuario.uid, usuario.token]);

  // atualiza a lista de partidas a cada 3 segundos (assim aparece o desafio de outro jogador)
  useEffect(() => {
    let ativo = true;
    async function atualizar() {
      try {
        const lista = await buscarMinhasPartidas(usuario.uid, usuario.token);
        if (ativo) setPartidas(lista);
      } catch (erro) {
        // ignora: tenta de novo no próximo ciclo
      }
    }
    atualizar();
    const timer = setInterval(atualizar, 3000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [usuario.uid, usuario.token]);

  async function desafiar(adversario) {
    // se já existe partida em andamento com esse jogador, abre ela
    const existente = partidas.find(
      (p) => p.jogador1Id == adversario.id || p.jogador2Id == adversario.id
    );
    if (existente) {
      navigation.navigate('Batalha', { partidaId: existente.id });
      return;
    }
    try {
      const nova = await criarPartida(
        { uid: usuario.uid, nome: meuNome },
        adversario,
        usuario.token
      );
      navigation.navigate('Batalha', { partidaId: nova.id });
    } catch (erro) {
      avisar('Erro', 'Não foi possível criar a partida: ' + erro.message);
    }
  }

  function situacao(p) {
    const souJ1 = p.jogador1Id == usuario.uid;
    const prontoMeu = souJ1 ? p.pronto1 : p.pronto2;
    const prontoOp = souJ1 ? p.pronto2 : p.pronto1;
    if (!prontoMeu) return souJ1 ? 'Posicione seus navios' : 'Você foi desafiado! Posicione seus navios';
    if (!prontoOp) return 'Aguardando o adversário posicionar';
    if (p.vez == usuario.uid) return 'Sua vez de atirar!';
    return 'Aguardando o adversário atirar';
  }

  return (
    <ScrollView style={styles.tela} contentContainerStyle={{ paddingBottom: 30 }}>
      <TouchableOpacity style={styles.botao} onPress={() => navigation.navigate('Menu')}>
        <Text style={styles.textoBotao}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.titulo}>Batalha Naval Online</Text>

      <Text style={styles.subtitulo}>Minhas partidas</Text>
      {partidas.length == 0 && <Text style={styles.vazio}>Nenhuma partida em andamento</Text>}
      {partidas.map((p) => {
        const adversario = p.jogador1Id == usuario.uid ? p.jogador2Nome : p.jogador1Nome;
        return (
          <TouchableOpacity
            key={p.id}
            style={styles.item}
            onPress={() => navigation.navigate('Batalha', { partidaId: p.id })}
          >
            <Text style={styles.nome}>Contra {adversario}</Text>
            <Text style={styles.situacao}>{situacao(p)}</Text>
          </TouchableOpacity>
        );
      })}

      <Text style={styles.subtitulo}>Desafiar um jogador</Text>
      {jogadores.length == 0 && <Text style={styles.vazio}>Nenhum outro jogador cadastrado</Text>}
      {jogadores.map((j) => (
        <TouchableOpacity key={j.id} style={styles.item} onPress={() => desafiar(j)}>
          <Text style={styles.nome}>{j.nome}</Text>
          <Text style={styles.situacao}>{j.pontuacao} pontos</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, padding: 15 },
  titulo: { fontSize: 26, textAlign: 'center', marginBottom: 10 },
  subtitulo: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 8 },
  vazio: { color: '#777' },
  item: { borderWidth: 1, borderColor: '#999', borderRadius: 6, padding: 12, marginBottom: 8 },
  nome: { fontSize: 16 },
  situacao: { color: '#2b3a67', marginTop: 2 },
  botao: { backgroundColor: '#2b3a67', padding: 12, borderRadius: 6, alignItems: 'center', marginBottom: 12 },
  textoBotao: { color: 'white', fontSize: 16 },
});
