import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { criarConta } from '../configFirebase';
import { salvarUsuario } from '../usuarios';

// Só os campos necessários: nome, e-mail e senha
export default function Cadastro({ navigation, aoEntrar }) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  async function cadastrar() {
    if (nome == '' || email == '' || senha.length < 6) {
      Alert.alert('Atenção', 'Preencha tudo. A senha precisa de pelo menos 6 caracteres.');
      return;
    }
    try {
      // cria o login no Firebase Authentication
      const usuario = await criarConta(email.trim(), senha);
      // salva o nome e a pontuação no Firestore
      await salvarUsuario(usuario.uid, nome, email.trim(), usuario.token);
      aoEntrar(usuario);
    } catch (erro) {
      if (erro.message == 'EMAIL_EXISTS') {
        Alert.alert('Erro', 'Este e-mail já está cadastrado');
      } else {
        Alert.alert('Erro', 'Não foi possível cadastrar');
      }
    }
  }

  return (
    <View style={styles.tela}>
      <Text style={styles.titulo}>Cadastro</Text>

      <TextInput style={styles.input} placeholder="Nome" value={nome} onChangeText={setNome} />
      <TextInput
        style={styles.input}
        placeholder="E-mail"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Senha"
        secureTextEntry={true}
        value={senha}
        onChangeText={setSenha}
      />

      <TouchableOpacity style={styles.botao} onPress={cadastrar}>
        <Text style={styles.textoBotao}>Cadastrar</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.link}>Voltar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, justifyContent: 'center', padding: 20 },
  titulo: { fontSize: 30, textAlign: 'center', marginBottom: 30 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 6, padding: 10, marginBottom: 10 },
  botao: { backgroundColor: '#2b3a67', padding: 12, borderRadius: 6, alignItems: 'center' },
  textoBotao: { color: 'white', fontSize: 16 },
  link: { textAlign: 'center', marginTop: 20, color: '#2b3a67' },
});
