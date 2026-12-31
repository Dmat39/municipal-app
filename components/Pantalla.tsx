import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { SOMBRA } from '../constants/colors';
import { useTheme } from '../contexts/ThemeContext';

/** Encabezado de las pantallas interiores. Es transparente: detrás se ven los rombos del fondo. */
export function ScreenHeader({ titulo, sub, icono, onVolver }: {
  titulo: string;
  sub?: string;
  icono?: { nombre: string; color: string; fondo: string };
  onVolver?: () => void;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: theme.borde }}>
      <View style={styles.headerFila}>
        {onVolver && (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" style={[styles.volver, { backgroundColor: theme.fondoTarjeta }]} onPress={onVolver} hitSlop={8}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={theme.secundario} />
          </TouchableOpacity>
        )}
        {icono && (
          <View style={[styles.headerIcono, { backgroundColor: icono.fondo }]}>
            <MaterialCommunityIcons name={icono.nombre as any} size={24} color={icono.color} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[onVolver ? styles.headerTituloChico : styles.headerTitulo, { color: theme.secundario }]} numberOfLines={onVolver ? 2 : 1}>{titulo}</Text>
          {sub && <Text style={[styles.headerSub, { color: theme.textoSecundario }]} numberOfLines={1}>{sub}</Text>}
        </View>
      </View>
    </View>
  );
}

/** Estado centrado para pantallas vacías, con error o que requieren acción. */
export function EstadoPantalla({
  icono, titulo, texto, tipo = 'neutro', accion,
}: {
  icono: string;
  titulo: string;
  texto?: string;
  tipo?: 'neutro' | 'error';
  accion?: { texto: string; icono?: string; onPress: () => void };
}) {
  const { theme, isDark } = useTheme();
  const esError = tipo === 'error';
  return (
    <View style={styles.estado}>
      <View style={[styles.estadoIcono, {
        backgroundColor: esError
          ? (isDark ? 'rgba(220,53,69,0.15)' : '#FDECEE')
          : theme.acentoSuave,
      }]}>
        <MaterialCommunityIcons
          name={icono as any}
          size={38}
          color={esError ? theme.error : theme.acento}
        />
      </View>
      <Text style={[styles.estadoTitulo, { color: theme.texto }]}>{titulo}</Text>
      {texto ? <Text style={[styles.estadoTexto, { color: theme.textoSecundario }]}>{texto}</Text> : null}
      {accion && (
        <TouchableOpacity
          style={[styles.estadoBtn, { backgroundColor: theme.accion }]}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            accion.onPress();
          }}
        >
          {accion.icono && <MaterialCommunityIcons name={accion.icono as any} size={20} color="#FFFFFF" />}
          <Text style={styles.estadoBtnTexto}>{accion.texto}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerFila: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  volver: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', ...SOMBRA },
  headerIcono: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerTitulo: { textAlign: 'center', fontSize: 25, fontFamily: 'Outfit_900Black', letterSpacing: -0.5 },
  headerTituloChico: { fontSize: 19, lineHeight: 23, fontFamily: 'Outfit_700Bold' },
  headerSub: { fontSize: 13, fontFamily: 'Outfit_500Medium', marginTop: 1 },

  estado: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 90 },
  estadoIcono: {
    width: 84, height: 84, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  estadoTitulo: { fontSize: 19, fontFamily: 'Outfit_700Bold', textAlign: 'center' },
  estadoTexto: {
    fontSize: 14.5, fontFamily: 'Outfit_500Medium', textAlign: 'center',
    lineHeight: 21, marginTop: 6,
  },
  estadoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginTop: 22, paddingVertical: 13, paddingHorizontal: 28, borderRadius: 16,
  },
  estadoBtnTexto: { color: '#FFFFFF', fontSize: 15.5, fontFamily: 'Outfit_700Bold' },
});
