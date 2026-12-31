import React, { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SOMBRA } from '../constants/colors';
import { useTheme } from '../contexts/ThemeContext';
import { BotonTema } from './GlobalUI';
import { PantallaPortada } from './Portada';

type Icono = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Boton({ texto, onPress, icono, cargando, deshabilitado, secundario, peligro }: {
  texto: string;
  onPress: () => void;
  icono?: Icono;
  cargando?: boolean;
  deshabilitado?: boolean;
  secundario?: boolean;
  /** Rojo suave: para salir o borrar */
  peligro?: boolean;
}) {
  const { theme } = useTheme();
  const inactivo = cargando || deshabilitado;
  const color = peligro ? theme.peligro : secundario ? theme.acento : '#FFFFFF';
  const fondo = peligro
    ? { borderWidth: 1.5, borderColor: theme.peligroBorde, backgroundColor: theme.peligroSuave }
    : secundario
      ? { borderWidth: 1.5, borderColor: theme.acentoBorde, backgroundColor: theme.fondoTarjeta }
      : [styles.botonPrincipal, { backgroundColor: theme.accion, shadowColor: theme.accionOscuro }];
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={[styles.boton, fondo, inactivo && { opacity: 0.45, elevation: 0, shadowOpacity: 0 }]}
      activeOpacity={0.85}
      disabled={inactivo}
      onPress={onPress}
    >
      {cargando ? <ActivityIndicator color={color} /> : (
        <>
          {icono && <MaterialCommunityIcons name={icono} size={22} color={color} />}
          <Text style={[styles.botonTexto, { color }]}>{texto}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function Campo({ etiqueta, secreto, ...props }: TextInputProps & { etiqueta: string; secreto?: boolean }) {
  const { theme } = useTheme();
  const [visible, setVisible] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.etiqueta, { color: theme.secundario }]}>{etiqueta}</Text>
      <View style={[styles.campo, { borderColor: enfocado ? theme.accion : theme.borde, backgroundColor: theme.fondoTarjeta }]}>
        <TextInput
          accessibilityLabel={etiqueta}
          placeholderTextColor={theme.textoSecundario}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secreto && !visible}
          {...props}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          style={[styles.entrada, { color: theme.texto }]}
        />
        {secreto && (
          <TouchableOpacity style={{ padding: 12 }} onPress={() => setVisible((v) => !v)} accessibilityLabel={visible ? 'Ocultar contraseña' : 'Ver contraseña'}>
            <MaterialCommunityIcons name={visible ? 'eye-outline' : 'eye-off-outline'} size={22} color={theme.textoSecundario} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export function Aviso({ texto }: { texto: string | null }) {
  const { theme, isDark } = useTheme();
  if (!texto) return null;
  return (
    <View accessibilityRole="alert" style={[styles.aviso, { borderColor: theme.error, backgroundColor: isDark ? 'rgba(220,53,69,0.15)' : '#FDECEE' }]}>
      <Text style={[styles.avisoTexto, { color: isDark ? '#FCA5A5' : '#A3162A' }]}>{texto}</Text>
    </View>
  );
}

/** Pantalla de cuenta (ingreso, activación, contraseña). */
export function PantallaCuenta({ titulo, texto, children }: { titulo: string; texto?: string; children: React.ReactNode }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.fondo }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PantallaPortada boton={<BotonTema />} abajo={insets.bottom + 24}>
        <View style={styles.cuenta}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.secundario }]}>{titulo}</Text>
          {texto && <Text style={[styles.texto, { color: theme.textoSecundario }]}>{texto}</Text>}
          <View style={{ gap: 16, marginTop: 22 }}>{children}</View>
        </View>
        <Text style={[styles.pieCuenta, { color: theme.textoSecundario }]}>SJL Municipal · Personal</Text>
      </PantallaPortada>
    </KeyboardAvoidingView>
  );
}

/** Tarjeta de sección del formulario. */
export function Seccion({ icono, titulo, opcional, children }: { icono: Icono; titulo: string; opcional?: boolean; children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.seccion, { borderColor: theme.borde, backgroundColor: theme.fondoTarjeta }]}>
      <View style={styles.seccionHeader}>
        <View style={[styles.seccionIcono, { backgroundColor: theme.acentoSuave }]}>
          <MaterialCommunityIcons name={icono} size={20} color={theme.acento} />
        </View>
        <Text style={[styles.seccionTitulo, { color: theme.secundario }]}>{titulo}</Text>
        {opcional && <Text style={[styles.seccionOpcional, { color: theme.textoSecundario }]}>Opcional</Text>}
      </View>
      <View style={{ padding: 14, paddingTop: 0 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  boton: { minHeight: 56, borderRadius: 18, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  botonPrincipal: { elevation: 6, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 },
  botonTexto: { fontSize: 17, fontFamily: 'Outfit_700Bold', letterSpacing: 0.2 },
  etiqueta: { fontSize: 14, fontFamily: 'Outfit_700Bold', marginLeft: 4 },
  campo: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 16 },
  entrada: { flex: 1, minWidth: 0, minHeight: 54, paddingHorizontal: 18, fontSize: 16, fontFamily: 'Outfit_500Medium' },
  aviso: { borderWidth: 1, borderRadius: 14, padding: 14 },
  avisoTexto: { fontSize: 14.5, lineHeight: 20, fontFamily: 'Outfit_500Medium' },
  cuenta: { flexGrow: 1, paddingHorizontal: 20, marginTop: 50 },
  pieCuenta: { marginTop: 24, textAlign: 'center', fontSize: 12.5, fontFamily: 'Outfit_500Medium' },
  titulo: { textAlign: 'center', fontSize: 28, lineHeight: 34, fontFamily: 'Outfit_900Black', letterSpacing: -0.5 },
  texto: { textAlign: 'center', marginTop: 6, fontSize: 15, lineHeight: 21, fontFamily: 'Outfit_500Medium' },
  seccion: { borderRadius: 20, borderWidth: 1, ...SOMBRA },
  seccionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, paddingBottom: 12 },
  seccionIcono: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  seccionTitulo: { flex: 1, fontSize: 17, fontFamily: 'Outfit_700Bold' },
  seccionOpcional: { fontSize: 13, fontFamily: 'Outfit_500Medium' },
});
