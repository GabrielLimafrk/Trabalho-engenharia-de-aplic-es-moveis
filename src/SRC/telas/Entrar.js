import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { entrarNaConta } from '../configFirebase';

export default function Entrar({ navigation, aoEntrar }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  async function entrar() {
    try {
      const usuario = await entrarNaConta(email.trim(), senha);
      aoEntrar(usuario);
    } catch (erro) {
      Alert.alert('Erro', 'E-mail ou senha inválidos');
    }
  }

  return (
    <View style={styles.tela}>
      <Text style={styles.titulo}>Jogo da Velha</Text>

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

      <TouchableOpacity style={styles.botao} onPress={entrar}>
        <Text style={styles.textoBotao}>Entrar</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Cadastro')}>
        <Text style={styles.link}>Criar conta</Text>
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
