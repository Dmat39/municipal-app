import { ComponentProps, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Rombos } from '../../components/Portada';
import { useTheme } from '../../contexts/ThemeContext';

type Icono = ComponentProps<typeof MaterialCommunityIcons>['name'];
type BarraProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const PESTANAS: Record<string, { texto: string; icono: Icono; activo: Icono }> = {
  index: { texto: 'Inicio', icono: 'home-outline', activo: 'home' },
  registros: { texto: 'Mis registros', icono: 'clipboard-text-outline', activo: 'clipboard-text' },
  perfil: { texto: 'Mi cuenta', icono: 'account-outline', activo: 'account' },
};

const ALTO = 66;
const MARGEN = 16;
const RELLENO = 6;

/** Barra flotante: la pastilla azul se desliza hasta la pestaña activa. */
function Barra({ state, navigation }: BarraProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [ancho, setAncho] = useState(0);
  const anchoItem = Math.max(0, ancho - RELLENO * 2 - 2) / state.routes.length;
  const x = useRef(new Animated.Value(0)).current;
  const medida = useRef(false);
  useEffect(() => {
    if (!anchoItem) return;
    const destino = state.index * anchoItem;
    // La primera vez aparece ya en su sitio
    if (medida.current) Animated.spring(x, { toValue: destino, tension: 80, friction: 12, useNativeDriver: true }).start();
    else x.setValue(destino);
    medida.current = true;
  }, [state.index, anchoItem, x]);

  const abajo = insets.bottom + 12;
  return (
    <>
      {/* Tapa el contenido que asomaría por debajo de la barra */}
      <View style={[styles.base, { height: abajo + ALTO / 2, backgroundColor: theme.fondo }]}>
        {/* Continúa los rombos del fondo de Inicio */}
        {state.routes[state.index].name === 'index' && <Rombos esquina="abajo" />}
      </View>
      <View
        accessibilityRole="tablist"
        style={[styles.barra, { bottom: abajo, backgroundColor: theme.fondoTarjeta, borderColor: theme.borde }]}
        onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      >
        {anchoItem > 0 && <Animated.View style={[styles.pastilla, { width: anchoItem, backgroundColor: theme.accion, transform: [{ translateX: x }] }]} />}
        {state.routes.map((ruta, i) => {
          const p = PESTANAS[ruta.name];
          const activa = i === state.index;
          const color = activa ? '#FFFFFF' : theme.etiqueta;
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
              <MaterialCommunityIcons name={activa ? p.activo : p.icono} size={24} color={color} />
              <Text numberOfLines={1} style={[styles.texto, { color, fontFamily: activa ? 'Outfit_700Bold' : 'Outfit_500Medium' }]}>{p.texto}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
}

export default function Pestanas() {
  const { theme } = useTheme();
  return (
    <Tabs tabBar={(props) => <Barra {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.fondo } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="registros" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden', position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'none' },
  barra: {
    position: 'absolute', left: MARGEN, right: MARGEN, height: ALTO, padding: RELLENO, borderRadius: 26, borderWidth: 1, flexDirection: 'row',
    shadowColor: '#0B2F5B', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.18, shadowRadius: 16, elevation: 10,
  },
  pastilla: { position: 'absolute', top: RELLENO, bottom: RELLENO, left: RELLENO, borderRadius: 20 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  texto: { fontSize: 12 },
});
