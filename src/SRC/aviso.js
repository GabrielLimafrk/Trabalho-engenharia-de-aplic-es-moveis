import { Alert, Platform } from 'react-native';

// Alert.alert não funciona no navegador (Expo Web/Snack), então usamos window.alert/confirm nele
export function avisar(titulo, mensagem) {
  if (Platform.OS == 'web') {
    window.alert(titulo + '\n' + mensagem);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

export function confirmar(titulo, mensagem, aoConfirmar) {
  if (Platform.OS == 'web') {
    if (window.confirm(titulo + '\n' + mensagem)) aoConfirmar();
  } else {
    Alert.alert(titulo, mensagem, [{ text: 'Não' }, { text: 'Sim', onPress: aoConfirmar }]);
  }
}
