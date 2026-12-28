import { useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Aviso, Boton, Campo, PantallaCuenta } from '../components/ui';
import { CENTRAL_TELEFONO, CENTRAL_TELEFONO_MARCADO } from '../constants/config';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { mensajeError } from '../services/api';

export default function Login() {
  const { theme } = useTheme();
  const { login, aviso } = useAuth();
  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const entrar = async () => {
    if (dni.length !== 8) return setError('Ingresa los 8 dígitos de tu DNI.');
    if (!password) return setError('Ingresa tu contraseña.');
    setCargando(true);
    setError(null);
    try {
      await login(dni, password);
    } catch (e) {
      setError(mensajeError(e));
      setCargando(false);
    }
  };

  return (
    <PantallaCuenta titulo="Iniciar sesión" texto="Para el personal de Serenazgo, Fiscalización, Transporte y demás áreas.">
      <Aviso texto={error ?? aviso} />
      <Campo etiqueta="DNI" placeholder="8 dígitos" value={dni} onChangeText={(v) => setDni(v.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" />
      <Campo etiqueta="Contraseña" secreto value={password} onChangeText={setPassword} returnKeyType="done" onSubmitEditing={entrar} />
      <Boton texto="Ingresar" onPress={entrar} cargando={cargando} />
      <Boton texto="Crear o recuperar cuenta" secundario onPress={() => router.push('/activar')} />
      <TouchableOpacity accessibilityRole="link" onPress={() => Linking.openURL(`tel:${CENTRAL_TELEFONO_MARCADO}`)}>
        <Text style={[styles.ayuda, { color: theme.textoSecundario }]}>
          ¿Primera vez, cambiaste de celular u olvidaste tu contraseña? Te enviamos un código a tu correo. ¿Problemas? Llama a la central:{'\n'}<Text style={{ color: theme.accion, fontFamily: 'Outfit_700Bold' }}>{CENTRAL_TELEFONO}</Text>
        </Text>
      </TouchableOpacity>
    </PantallaCuenta>
  );
}

const styles = StyleSheet.create({ ayuda: { fontSize: 14, lineHeight: 21, textAlign: 'center', fontFamily: 'Outfit_500Medium', paddingVertical: 6 } });
