import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { avisar, confirmar } from '../aviso';
import { somarPontos } from '../usuarios';
import {
  NAVIOS,
  PONTOS_VITORIA,
  TAMANHO,
  buscarPartida,
  definirVencedor,
  marcarPontuado,
  salvarNavios,
  salvarTiro,
} from '../partidas';

export default function BatalhaNaval({ navigation, usuario, partidaId }) {
  const [partida, setPartida] = useState(null);
  const [colocados, setColocados] = useState([]); // navios já posicionados (cada um é uma lista de casas)
  const [horizontal, setHorizontal] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const pontuando = useRef(false);
  const gravando = useRef(false); // true enquanto uma jogada nossa está sendo enviada
  const versaoLocal = useRef(0); // sobe a cada jogada nossa; descarta respostas antigas do polling

  // Sincronização: a cada 2 segundos lê a partida no Firestore
  useEffect(() => {
    let ativo = true;
    async function atualizar() {
      const versao = versaoLocal.current;
      try {
        const p = await buscarPartida(partidaId, usuario.token);
        if (ativo && !gravando.current && versao == versaoLocal.current) setPartida(p);
      } catch (erro) {
        // ignora: tenta de novo no próximo ciclo
      }
    }
    atualizar();
    const timer = setInterval(atualizar, 2000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [partidaId, usuario.token]);

  // Quem ganhou soma os próprios pontos (só uma vez)
  useEffect(() => {
    if (partida && partida.vencedor == usuario.uid && !partida.pontuado && !pontuando.current) {
      pontuando.current = true;
      somarPontos(usuario.uid, PONTOS_VITORIA, usuario.token)
        .then(() => marcarPontuado(partida.id, usuario.token))
        .catch(() => {
          pontuando.current = false; // tenta de novo no próximo ciclo
        });
    }
  }, [partida, usuario.uid, usuario.token]);

  if (partida == null) {
    return (
      <View style={styles.centro}>
        <Text>Carregando partida...</Text>
      </View>
    );
  }

  // ---------- dados da partida do ponto de vista de quem está logado ----------
  const souJ1 = partida.jogador1Id == usuario.uid;
  const nomeAdversario = souJ1 ? partida.jogador2Nome : partida.jogador1Nome;
  const idAdversario = souJ1 ? partida.jogador2Id : partida.jogador1Id;
  const meusNavios = souJ1 ? partida.navios1 : partida.navios2;
  const naviosAdversario = souJ1 ? partida.navios2 : partida.navios1;
  const prontoMeu = souJ1 ? partida.pronto1 : partida.pronto2;
  const prontoAdversario = souJ1 ? partida.pronto2 : partida.pronto1;
  const meusTiros = souJ1 ? partida.tiros1 : partida.tiros2;
  const tirosAdversario = souJ1 ? partida.tiros2 : partida.tiros1;
  const terminou = partida.vencedor != '';

  // ---------- fase 1: posicionar os navios ----------
  const casasOcupadas = [].concat(...colocados);

  function posicionar(casa) {
    if (colocados.length >= NAVIOS.length) return;
    const tamanho = NAVIOS[colocados.length];
    const linha = Math.floor(casa / TAMANHO);
    const coluna = casa % TAMANHO;

    if ((horizontal && coluna + tamanho > TAMANHO) || (!horizontal && linha + tamanho > TAMANHO)) {
      avisar('Atenção', 'O navio não cabe nessa posição');
      return;
    }
    const casas = [];
    for (let k = 0; k < tamanho; k++) {
      casas.push(horizontal ? casa + k : casa + k * TAMANHO);
    }
    if (casas.some((c) => casasOcupadas.includes(c))) {
      avisar('Atenção', 'Já existe um navio nessa posição');
      return;
    }
    setColocados([...colocados, casas]);
  }

  async function confirmarNavios() {
    versaoLocal.current++;
    gravando.current = true;
    setOcupado(true);
    try {
      await salvarNavios(partida.id, souJ1, casasOcupadas, usuario.token);
      setPartida(souJ1 ? { ...partida, navios1: casasOcupadas, pronto1: true } : { ...partida, navios2: casasOcupadas, pronto2: true });
    } catch (erro) {
      avisar('Erro', 'Não foi possível salvar os navios: ' + erro.message);
    }
    versaoLocal.current++;
    gravando.current = false;
    setOcupado(false);
  }

  // ---------- fase 2: atirar ----------
  async function atirar(casa) {
    if (partida.vez != usuario.uid || terminou || ocupado || meusTiros.includes(casa)) return;

    const novosTiros = [...meusTiros, casa];
    const ganhei = naviosAdversario.every((c) => novosTiros.includes(c));
    const proximaVez = ganhei ? usuario.uid : idAdversario;
    const vencedor = ganhei ? usuario.uid : '';

    // mostra na hora e depois grava no banco
    const atualizada = { ...partida, vez: proximaVez, vencedor: vencedor };
    if (souJ1) atualizada.tiros1 = novosTiros;
    else atualizada.tiros2 = novosTiros;
    setPartida(atualizada);

    versaoLocal.current++;
    gravando.current = true;
    setOcupado(true);
    try {
      await salvarTiro(partida.id, souJ1, novosTiros, proximaVez, vencedor, usuario.token);
    } catch (erro) {
      avisar('Erro', 'Não foi possível enviar a jogada: ' + erro.message);
    }
    versaoLocal.current++;
    gravando.current = false;
    setOcupado(false);
  }

  function desistir() {
    confirmar('Desistir', 'Deseja realmente desistir da partida?', async () => {
      try {
        await definirVencedor(partida.id, idAdversario, usuario.token);
      } catch (erro) {
        avisar('Erro', 'Não foi possível desistir: ' + erro.message);
      }
    });
  }

  // Desenha um tabuleiro. aoClicar = null deixa o tabuleiro sem clique.
  function desenharTabuleiro(casaTexto, casaCor, aoClicar) {
    const linhas = [];
    for (let l = 0; l < TAMANHO; l++) {
      const casas = [];
      for (let c = 0; c < TAMANHO; c++) {
        const i = l * TAMANHO + c;
        casas.push(
          <TouchableOpacity
            key={i}
            style={[styles.casa, { backgroundColor: casaCor(i) }]}
            disabled={aoClicar == null}
            onPress={() => aoClicar(i)}
          >
            <Text style={styles.casaTexto}>{casaTexto(i)}</Text>
          </TouchableOpacity>
        );
      }
      linhas.push(
        <View key={l} style={{ flexDirection: 'row' }}>
          {casas}
        </View>
      );
    }
    return <View style={styles.tabuleiro}>{linhas}</View>;
  }

  const voltar = (
    <TouchableOpacity style={styles.botaoSecundario} onPress={() => navigation.navigate('BatalhaLobby')}>
      <Text style={styles.textoBotao}>Voltar às partidas</Text>
    </TouchableOpacity>
  );

  // Tela de posicionamento
  if (!prontoMeu) {
    const tamanhoAtual = NAVIOS[colocados.length];
    return (
      <ScrollView contentContainerStyle={styles.tela}>
        <Text style={styles.titulo}>Contra {nomeAdversario}</Text>
        <Text style={styles.mensagem}>
          {tamanhoAtual
            ? 'Posicione o navio de ' + tamanhoAtual + ' casas (toque na casa inicial)'
            : 'Todos os navios posicionados!'}
        </Text>

        {desenharTabuleiro(
          (i) => (casasOcupadas.includes(i) ? '🚢' : ''),
          (i) => (casasOcupadas.includes(i) ? '#9db4d6' : '#d9ecff'),
          posicionar
        )}

        <TouchableOpacity style={styles.botao} onPress={() => setHorizontal(!horizontal)}>
          <Text style={styles.textoBotao}>Direção: {horizontal ? 'Horizontal' : 'Vertical'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.botao} onPress={() => setColocados(colocados.slice(0, -1))}>
          <Text style={styles.textoBotao}>Desfazer último</Text>
        </TouchableOpacity>
        {colocados.length == NAVIOS.length && (
          <TouchableOpacity style={[styles.botao, styles.verde]} onPress={confirmarNavios} disabled={ocupado}>
            <Text style={styles.textoBotao}>Confirmar posições</Text>
          </TouchableOpacity>
        )}
        {voltar}
      </ScrollView>
    );
  }

  // Aguardando o adversário posicionar
  if (!prontoAdversario) {
    return (
      <ScrollView contentContainerStyle={styles.tela}>
        <Text style={styles.titulo}>Contra {nomeAdversario}</Text>
        <Text style={styles.mensagem}>Aguardando {nomeAdversario} posicionar os navios...</Text>
        {voltar}
      </ScrollView>
    );
  }

  // Partida em andamento (ou terminada)
  let mensagem = 'Vez de ' + nomeAdversario + '... aguarde';
  if (partida.vez == usuario.uid) mensagem = 'Sua vez! Toque no tabuleiro do adversário';
  if (terminou && partida.vencedor == usuario.uid) mensagem = 'Você venceu! +' + PONTOS_VITORIA + ' pontos';
  if (terminou && partida.vencedor != usuario.uid) mensagem = nomeAdversario + ' venceu a partida';

  return (
    <ScrollView contentContainerStyle={styles.tela}>
      <Text style={styles.titulo}>Contra {nomeAdversario}</Text>
      <Text style={styles.mensagem}>{mensagem}</Text>

      <Text style={styles.legenda}>Tabuleiro do adversário</Text>
      {desenharTabuleiro(
        (i) => {
          if (!meusTiros.includes(i)) return '';
          return naviosAdversario.includes(i) ? '💥' : '💧';
        },
        (i) => (meusTiros.includes(i) ? '#ffffff' : '#d9ecff'),
        atirar
      )}

      <Text style={styles.legenda}>Meu tabuleiro</Text>
      {desenharTabuleiro(
        (i) => {
          if (tirosAdversario.includes(i)) return meusNavios.includes(i) ? '💥' : '💧';
          return meusNavios.includes(i) ? '🚢' : '';
        },
        (i) => (meusNavios.includes(i) ? '#9db4d6' : '#d9ecff'),
        null
      )}

      {!terminou && (
        <TouchableOpacity onPress={desistir}>
          <Text style={styles.desistir}>Desistir</Text>
        </TouchableOpacity>
      )}
      {voltar}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { alignItems: 'center', padding: 15, paddingBottom: 40 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 24, marginBottom: 8 },
  mensagem: { fontSize: 16, marginBottom: 12, textAlign: 'center' },
  legenda: { fontSize: 16, fontWeight: 'bold', marginTop: 8, marginBottom: 4 },
  tabuleiro: { borderWidth: 1, borderColor: 'black', marginBottom: 12 },
  casa: { width: 44, height: 44, borderWidth: 1, borderColor: '#6b8db5', alignItems: 'center', justifyContent: 'center' },
  casaTexto: { fontSize: 20 },
  botao: { backgroundColor: '#2b3a67', padding: 12, borderRadius: 6, marginBottom: 10, width: 220, alignItems: 'center' },
  botaoSecundario: { backgroundColor: '#555', padding: 12, borderRadius: 6, marginTop: 10, width: 220, alignItems: 'center' },
  verde: { backgroundColor: '#2e7d32' },
  textoBotao: { color: 'white', fontSize: 16 },
  desistir: { color: 'red', marginTop: 10 },
});
