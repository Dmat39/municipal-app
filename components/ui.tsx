import React, { useState } from 'react';
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { BotonTema, GlobalBackground } from './GlobalUI';

type Icono = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Boton({ texto, onPress, icono, cargando, deshabilitado, secundario }: {
  texto: string;
  onPress: () => void;
  icono?: Icono;
  cargando?: boolean;
  deshabilitado?: boolean;
  secundario?: boolean;
}) {
  const { theme, isDark } = useTheme();
  const inactivo = cargando || deshabilitado;
  const color = secundario ? (isDark ? '#4ADE80' : theme.accionOscuro) : '#FFFFFF';
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={[styles.boton, secundario ? { borderWidth: 1.5, borderColor: isDark ? 'rgba(74,222,128,0.5)' : 'rgba(21,128,61,0.45)', backgroundColor: theme.fondoTarjeta } : [styles.botonPrincipal, { backgroundColor: theme.accion, shadowColor: theme.accionOscuro }], inactivo && { opacity: 0.45, elevation: 0, shadowOpacity: 0 }]}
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
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.etiqueta, { color: theme.secundario }]}>{etiqueta}</Text>
      <View style={[styles.campo, { borderColor: theme.borde, backgroundColor: theme.fondoGris }]}>
        <TextInput
          accessibilityLabel={etiqueta}
          placeholderTextColor={theme.textoSecundario}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secreto && !visible}
          {...props}
          style={[styles.entrada, { color: theme.texto }]}
        />
        {secreto && (
          <TouchableOpacity style={{ padding: 12 }} onPress={() => setVisible((v) => !v)} accessibilityLabel={visible ? 'Ocultar contraseña' : 'Ver contraseña'}>
            <MaterialCommunityIcons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={theme.textoSecundario} />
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

/** Pantalla de cuenta (ingreso, activación, contraseña), con el mismo marco que Alerta SJL. */
export function PantallaCuenta({ titulo, texto, children }: { titulo: string; texto?: string; children: React.ReactNode }) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.fondo }}>
      <GlobalBackground />
      <KeyboardAvoidingView style={{ flex: 1, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.cuenta, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logoArea}>
            <Image source={isDark ? require('../assets/logo_dark.webp') : require('../assets/logo.webp')} style={styles.logo} resizeMode="contain" />
            <Text style={[styles.lema, { color: theme.secundario }]}>SJL Municipal · Personal</Text>
          </View>
          <View style={[styles.tarjeta, { borderColor: theme.bordeGlass, backgroundColor: theme.glassCardBg }]}>
            <Text style={[styles.titulo, { color: theme.secundario }]}>{titulo}</Text>
            {texto && <Text style={[styles.texto, { color: theme.textoSecundario }]}>{texto}</Text>}
            <View style={{ gap: 18, marginTop: 24 }}>{children}</View>
          </View>
          <Text style={[styles.pieCuenta, { color: theme.textoSecundario }]}>Municipalidad de San Juan de Lurigancho</Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <BotonTema />
    </View>
  );
}

/** Tarjeta de sección del formulario. */
export function Seccion({ icono, titulo, opcional, children }: { icono: Icono; titulo: string; opcional?: boolean; children: React.ReactNode }) {
  const { theme, isDark } = useTheme();
  const borde = isDark ? 'rgba(74,222,128,0.18)' : 'rgba(21,128,61,0.2)';
  return (
    <View style={[styles.seccion, { borderColor: borde, backgroundColor: theme.fondoTarjeta }]}>
      <View style={[styles.seccionHeader, { borderBottomColor: borde, backgroundColor: isDark ? 'rgba(22,163,74,0.08)' : '#F0F7F2' }]}>
        <MaterialCommunityIcons name={icono} size={22} color={theme.texto} />
        <Text style={[styles.seccionTitulo, { color: theme.texto }]}>{titulo}</Text>
        {opcional && <Text style={[styles.seccionOpcional, { color: theme.textoSecundario }]}>Opcional</Text>}
      </View>
      <View style={{ padding: 14 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  boton: { minHeight: 56, borderRadius: 18, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  botonPrincipal: { elevation: 6, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 },
  botonTexto: { fontSize: 17, fontFamily: 'Outfit_900Black', letterSpacing: 0.3 },
  etiqueta: { fontSize: 14, fontFamily: 'Outfit_700Bold', marginLeft: 4 },
  campo: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16 },
  entrada: { flex: 1, minWidth: 0, minHeight: 54, paddingHorizontal: 18, fontSize: 16, fontFamily: 'Outfit_500Medium' },
  aviso: { borderWidth: 1, borderRadius: 14, padding: 14 },
  avisoTexto: { fontSize: 14.5, lineHeight: 20, fontFamily: 'Outfit_500Medium' },
  cuenta: { flexGrow: 1, paddingHorizontal: 24 },
  logoArea: { alignItems: 'center', marginTop: 8, marginBottom: 24 },
  logo: { width: 230, height: 74 },
  lema: { marginTop: 8, fontSize: 14, fontFamily: 'Outfit_700Bold', letterSpacing: 0.5 },
  tarjeta: { borderWidth: 1, borderRadius: 24, padding: 26, marginBottom: 20 },
  pieCuenta: { textAlign: 'center', fontSize: 12, fontFamily: 'Outfit_500Medium' },
  titulo: { fontSize: 27, fontFamily: 'Outfit_900Black', textAlign: 'center', letterSpacing: -0.5 },
  texto: { marginTop: 6, fontSize: 14.5, lineHeight: 21, fontFamily: 'Outfit_500Medium', textAlign: 'center' },
  seccion: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  seccionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1 },
  seccionTitulo: { flex: 1, fontSize: 17, fontFamily: 'Outfit_700Bold' },
  seccionOpcional: { fontSize: 13, fontFamily: 'Outfit_500Medium' },
});
