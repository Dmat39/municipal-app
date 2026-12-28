import type { ComponentProps } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { BotonTema } from '../../components/GlobalUI';
import { useTheme } from '../../contexts/ThemeContext';

type Icono = ComponentProps<typeof MaterialCommunityIcons>['name'];
type BarraProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const PESTANAS: Record<string, { texto: string; icono: Icono; activo: Icono }> = {
  index: { texto: 'Inicio', icono: 'home-outline', activo: 'home' },
  registros: { texto: 'Mis registros', icono: 'clipboard-text-outline', activo: 'clipboard-text' },
  perfil: { texto: 'Mi cuenta', icono: 'account-outline', activo: 'account' },
};

/** Barra flotante, la misma de Alerta SJL. */
function Barra({ state, navigation }: BarraProps) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.barra, {
        bottom: insets.bottom + (Platform.OS === 'android' ? 12 : 6),
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.06)',
      }]}
    >
      {state.routes.map((ruta, i) => {
        const p = PESTANAS[ruta.name];
        const activa = i === state.index;
        const color = activa ? (isDark ? theme.primarioClaro : theme.primario) : theme.textoSecundario;
        return (
          <TouchableOpacity
            key={ruta.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
            style={styles.item}
            activeOpacity={0.75}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              navigation.navigate(ruta.name);
            }}
          >
            {activa && <View style={[styles.activa, { backgroundColor: isDark ? 'rgba(200,16,46,0.2)' : 'rgba(200,16,46,0.1)' }]} />}
            <MaterialCommunityIcons name={activa ? p.activo : p.icono} size={24} color={color} />
            <Text numberOfLines={1} style={[styles.texto, { color, fontFamily: activa ? 'Outfit_700Bold' : 'Outfit_500Medium' }]}>{p.texto}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function Pestanas() {
  const { theme } = useTheme();
  return (
    <>
      <Tabs tabBar={(props) => <Barra {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.fondo } }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="registros" />
        <Tabs.Screen name="perfil" />
      </Tabs>
      <BotonTema />
    </>
  );
}

const styles = StyleSheet.create({
  barra: {
    position: 'absolute', left: 14, right: 14, height: 64, borderRadius: 30, borderWidth: 0.5,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, elevation: 14, zIndex: 100,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20,
  },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 3 },
  activa: { position: 'absolute', top: 7, left: 3, right: 3, bottom: 7, borderRadius: 24 },
  texto: { fontSize: 11, letterSpacing: 0.2 },
});
