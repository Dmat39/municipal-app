import { Dimensions, Image, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../contexts/ThemeContext';

/** Rombos de la municipalidad en las esquinas, igual que en Alerta SJL. */
export function GlobalBackground() {
  const { width, height } = Dimensions.get('window');
  const insets = useSafeAreaInsets();
  const lado = width < 370 || height < 720 ? 140 : 180;
  const deco = { position: 'absolute', width: lado, height: lado, opacity: 0.35 } as const;
  return (
    <>
      <Image source={require('../assets/fondo_sjl_top.png')} resizeMode="contain" style={[deco, { left: 0, top: Platform.OS === 'android' ? insets.top : 0 }]} />
      <Image source={require('../assets/fondo_sjl_bottom.png')} resizeMode="contain" style={[deco, { right: 0, bottom: Platform.OS === 'android' ? 62 + insets.bottom : 0 }]} />
    </>
  );
}

export function BotonTema() {
  const { theme, isDark, setMode } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Usar modo claro' : 'Usar modo oscuro'}
      style={[styles.boton, {
        top: insets.top + (Platform.OS === 'android' ? 12 : 6),
        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
      }]}
      activeOpacity={0.7}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        setMode(isDark ? 'light' : 'dark');
      }}
    >
      <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={24} color={theme.texto} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  boton: {
    position: 'absolute', right: 16, width: 44, height: 44, borderRadius: 22, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', zIndex: 999, elevation: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4,
  },
});
