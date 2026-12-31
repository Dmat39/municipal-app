import { StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SOMBRA } from '../constants/colors';
import { useTheme } from '../contexts/ThemeContext';

/** Cambia entre modo claro y oscuro. */
export function BotonTema() {
  const { theme, isDark, setMode } = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Usar modo claro' : 'Usar modo oscuro'}
      style={[styles.boton, { backgroundColor: theme.fondoTarjeta, borderColor: theme.borde }]}
      activeOpacity={0.7}
      hitSlop={6}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        setMode(isDark ? 'light' : 'dark');
      }}
    >
      <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={20} color={theme.texto} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  boton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', ...SOMBRA },
});
