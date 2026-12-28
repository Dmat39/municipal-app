import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../contexts/ThemeContext';

/** Alto de la fila del encabezado. Coincide con los botones globales (menú y tema). */
export const HEADER_ALTO = 64;

/**
 * Encabezado de pantalla con título centrado. Los botones de menú (izquierda)
 * y de tema (derecha) son globales y se dibujan encima, por eso se deja margen.
 */
export function ScreenHeader({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: theme.borde, backgroundColor: theme.fondo }]}>
      <View style={styles.headerFila}>
        <Text style={[styles.headerTitulo, { color: theme.secundario }]} numberOfLines={1}>{titulo}</Text>
      </View>
      {children}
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
          : (isDark ? 'rgba(22,163,74,0.12)' : '#EAF5EE'),
      }]}>
        <MaterialCommunityIcons
          name={icono as any}
          size={38}
          color={esError ? theme.error : (isDark ? '#4ADE80' : theme.accionOscuro)}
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
  header: { borderBottomWidth: 1, zIndex: 5 },
  headerFila: {
    height: HEADER_ALTO,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 72,
    marginTop: Platform.OS === 'android' ? 0 : -6,
  },
  headerTitulo: { fontSize: 22, fontFamily: 'Outfit_900Black', letterSpacing: -0.3 },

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
