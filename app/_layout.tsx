import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Outfit_500Medium, Outfit_700Bold, Outfit_900Black } from '@expo-google-fonts/outfit';
import { AnimatedSplash } from '../components/AnimatedSplash';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { AuthProvider, useAuth } from '../hooks/useAuth';
import { PendientesProvider } from '../hooks/usePendientes';

SplashScreen.preventAutoHideAsync();

function Navegacion() {
  const { theme, isDark } = useTheme();
  const { sesion } = useAuth();
  const [fuentes, errorFuentes] = useFonts({ Outfit_500Medium, Outfit_700Bold, Outfit_900Black });
  const [entrada, setEntrada] = useState(true);
  const lista = (fuentes || !!errorFuentes) && sesion !== undefined;

  useEffect(() => { if (lista) SplashScreen.hideAsync(); }, [lista]);
  if (!lista) return null;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.fondo } }}>
        <Stack.Protected guard={!!sesion && !sesion.passwordTemporal}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="registrar" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="registro/[id]" options={{ animation: 'slide_from_right' }} />
        </Stack.Protected>
        <Stack.Protected guard={!!sesion?.passwordTemporal}>
          <Stack.Screen name="cambiar-password" />
        </Stack.Protected>
        <Stack.Protected guard={!sesion}>
          <Stack.Screen name="login" />
          <Stack.Screen name="activar" />
        </Stack.Protected>
      </Stack>
      {entrada && <AnimatedSplash onAnimationComplete={() => setEntrada(false)} />}
    </>
  );
}

export default function Raiz() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <PendientesProvider>
          <Navegacion />
        </PendientesProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
