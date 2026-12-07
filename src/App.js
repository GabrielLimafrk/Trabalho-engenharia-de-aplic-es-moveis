import React, { useState } from 'react';
import { View } from 'react-native';

import Entrar from './SRC/telas/Entrar';
import Cadastro from './SRC/telas/Cadastro';
import Menu from './SRC/telas/Menu';
import Jogo from './SRC/telas/Jogo';
import Classificacao from './SRC/telas/Classificacao';
import BatalhaLobby from './SRC/telas/BatalhaLobby';
import BatalhaNaval from './SRC/telas/BatalhaNaval';

export default function App() {
  // usuario guarda uid, token e e-mail de quem está logado (null = ninguém)
  const [usuario, setUsuario] = useState(null);
  const [tela, setTela] = useState('Entrar');
  const [parametros, setParametros] = useState({}); // dados enviados junto com a troca de tela

  // As telas usam navigation.navigate('Nome') para trocar de tela
  const navigation = {
    navigate: (nome, params) => {
      setParametros(params || {});
      setTela(nome);
    },
    goBack: () => setTela(usuario == null ? 'Entrar' : 'Menu'),
  };

  // Chamado quando o login ou o cadastro dá certo
  function aoEntrar(dados) {
    setUsuario(dados);
    setTela('Menu');
  }

  // Chamado no botão "Sair"
  function sair() {
    setUsuario(null);
    setTela('Entrar');
  }

  let conteudo;
  if (usuario == null) {
    // usuário deslogado: Entrar ou Cadastro
    if (tela == 'Cadastro') {
      conteudo = <Cadastro navigation={navigation} aoEntrar={aoEntrar} />;
    } else {
      conteudo = <Entrar navigation={navigation} aoEntrar={aoEntrar} />;
    }
  } else {
    // usuário logado: Menu, Jogo (velha), BatalhaLobby, Batalha ou Classificacao
    if (tela == 'Jogo') {
      conteudo = <Jogo navigation={navigation} usuario={usuario} sair={sair} />;
    } else if (tela == 'BatalhaLobby') {
      conteudo = <BatalhaLobby navigation={navigation} usuario={usuario} />;
    } else if (tela == 'Batalha') {
      conteudo = <BatalhaNaval navigation={navigation} usuario={usuario} partidaId={parametros.partidaId} />;
    } else if (tela == 'Classificacao') {
      conteudo = <Classificacao navigation={navigation} usuario={usuario} />;
    } else {
      conteudo = <Menu navigation={navigation} usuario={usuario} sair={sair} />;
    }
  }

  return <View style={{ flex: 1, paddingTop: 40 }}>{conteudo}</View>;
}
