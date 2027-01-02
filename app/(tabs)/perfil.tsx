import { useCallback, type ComponentProps } from 'react';
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenHeader } from '../../components/Pantalla';
import { Boton } from '../../components/ui';
import { ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';

type Icono = ComponentProps<typeof MaterialCommunityIcons>['name'];

export default function Perfil() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const insets = useSafeAreaInsets();
  const { sesion, salir, actualizar } = useAuth();
  useFocusEffect(useCallback(() => {
    actualizar();
    const reloj = setInterval(() => { if (AppState.currentState === 'active') actualizar(); }, 15_000);
    return () => clearInterval(reloj);
  }, [actualizar]));
  if (!sesion) return null;
  const u = sesion.usuario;
  const verde = isDark ? '#4ADE80' : theme.accionOscuro;
  const datos: [Icono, string, string | null | undefined][] = [
    ['briefcase-outline', 'Cargo', u.cargo],
    ['card-account-details-outline', 'DNI', u.dni],
    ['phone-outline', 'Teléfono', u.telefono],
  ];
  return (
    <View style={styles.root}>
      <ScreenHeader titulo="Mi cuenta" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 100 }} showsVerticalScrollIndicator={false}>
        <View style={styles.perfil}>
          <View style={styles.avatar}><Text style={styles.avatarTexto}>{`${u.nombres.charAt(0)}${u.apellidos.charAt(0)}`.toUpperCase()}</Text></View>
          <Text style={styles.nombre} numberOfLines={2}>{u.nombres} {u.apellidos}</Text>
          {!!u.area && (
            <View style={styles.pastilla}>
              <MaterialCommunityIcons name="shield-check-outline" size={14} color={verde} />
              <Text style={[styles.pastillaTexto, { color: verde }]}>{u.area}</Text>
            </View>
          )}
        </View>

        <Text style={[styles.seccion, { color: verde }]}>Datos personales</Text>
        <View style={styles.tarjeta}>
          {datos.map(([icono, etiqueta, valor], i) => (
            <View key={etiqueta}>
              {i > 0 && <View style={styles.separador} />}
              <View style={styles.fila}>
                <View style={styles.filaIcono}><MaterialCommunityIcons name={icono} size={22} color={verde} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.etiqueta}>{etiqueta}</Text>
                  <Text style={styles.valor}>{valor || '—'}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.nota}>
          <MaterialCommunityIcons name="information-outline" size={18} color={theme.textoSecundario} />
          <Text style={styles.notaTexto}>Estos datos vienen de Gestionate. Si algo está mal, avisa a Recursos Humanos.</Text>
        </View>
        <Boton secundario icono="logout" texto="Cerrar sesión" onPress={() => salir()} />
      </ScrollView>
    </View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => {
  const borde = isDark ? 'rgba(74,222,128,0.16)' : 'rgba(21,128,61,0.18)';
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: isDark ? theme.fondo : '#F6F7F9' },
    perfil: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20, borderRadius: 24, borderWidth: 1, borderColor: borde, backgroundColor: isDark ? 'rgba(22,163,74,0.10)' : '#EAF5EE' },
    avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accion, borderWidth: 4, borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#FFFFFF' },
    avatarTexto: { fontSize: 32, fontFamily: 'Outfit_900Black', color: '#FFFFFF' },
    nombre: { marginTop: 12, fontSize: 21, fontFamily: 'Outfit_900Black', color: theme.secundario, textAlign: 'center' },
    pastilla: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: theme.fondoTarjeta, borderWidth: 1, borderColor: borde },
    pastillaTexto: { fontSize: 12.5, fontFamily: 'Outfit_700Bold' },
    seccion: { fontSize: 12.5, fontFamily: 'Outfit_700Bold', textTransform: 'uppercase', letterSpacing: 1.1, marginTop: 24, marginBottom: 8, marginLeft: 6 },
    tarjeta: { borderRadius: 20, borderWidth: 1, borderColor: borde, backgroundColor: theme.fondoTarjeta, overflow: 'hidden' },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
    filaIcono: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: isDark ? 'rgba(22,163,74,0.14)' : '#EAF5EE' },
    etiqueta: { fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
    valor: { fontSize: 16, fontFamily: 'Outfit_700Bold', color: theme.texto, marginTop: 1 },
    separador: { height: 1, backgroundColor: theme.borde, marginLeft: 66, marginRight: 14 },
    nota: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 20, paddingHorizontal: 8 },
    notaTexto: { flex: 1, fontSize: 13, lineHeight: 19, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  });
};
