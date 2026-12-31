import { ComponentProps, useCallback, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenHeader } from '../../components/Pantalla';
import { Rombos } from '../../components/Portada';
import { Boton } from '../../components/ui';
import { SOMBRA, ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { usePendientes } from '../../hooks/usePendientes';
import { dniOculto, nombrePropio, telefonoLegible } from '../../utils/formato';

type Icono = ComponentProps<typeof MaterialCommunityIcons>['name'];

export default function Perfil() {
  const { theme, isDark, setMode } = useTheme();
  const styles = useStyles(theme);
  const insets = useSafeAreaInsets();
  const { sesion, salir } = useAuth();
  const { pendientes } = usePendientes();
  const [verDni, setVerDni] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  // El DNI se vuelve a ocultar al dejar la pantalla
  useFocusEffect(useCallback(() => () => setVerDni(false), []));
  if (!sesion) return null;
  const u = sesion.usuario;
  const nombre = nombrePropio(`${u.nombres} ${u.apellidos}`);
  const iniciales = `${u.nombres.trim().charAt(0)}${u.apellidos.trim().charAt(0)}`.toUpperCase();
  const datos: [Icono, string, string | null | undefined][] = [
    ['office-building-outline', 'Área', u.area],
    ['briefcase-outline', 'Cargo', u.cargo],
    ['card-account-details-outline', 'DNI', verDni ? u.dni : dniOculto(u.dni)],
    ['phone-outline', 'Teléfono', u.telefono && telefonoLegible(u.telefono)],
  ];
  return (
    <View style={styles.root}>
      <Rombos esquina="arriba" suave />
      <ScreenHeader titulo="Mi cuenta" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 124 }} showsVerticalScrollIndicator={false}>
        <View style={styles.perfil}>
          <View style={styles.avatar}><Text style={styles.avatarTexto}>{iniciales}</Text></View>
          <Text style={styles.nombre} numberOfLines={3}>{nombre}</Text>
        </View>

        <Text style={styles.seccion}>Datos personales</Text>
        <View style={styles.tarjeta}>
          {datos.map(([icono, etiqueta, valor], i) => (
            <View key={etiqueta}>
              {i > 0 && <View style={styles.separador} />}
              <View style={styles.fila}>
                <MaterialCommunityIcons name={icono} size={24} color={theme.etiqueta} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.etiqueta}>{etiqueta}</Text>
                  <Text
                    style={styles.valor}
                    accessibilityLabel={etiqueta === 'DNI' && !verDni ? `Oculto, termina en ${u.dni.slice(-3)}` : undefined}
                  >
                    {valor || '—'}
                  </Text>
                </View>
                {etiqueta === 'DNI' && (
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={verDni ? 'Ocultar DNI' : 'Ver DNI'} style={[styles.filaIcono, verDni && { backgroundColor: theme.accion }]} hitSlop={6} onPress={() => setVerDni((v) => !v)}>
                    <MaterialCommunityIcons name={verDni ? 'eye-outline' : 'eye-off-outline'} size={22} color={verDni ? '#FFFFFF' : theme.acento} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
        <View style={styles.nota}>
          <MaterialCommunityIcons name="information-outline" size={22} color={theme.acento} />
          <View style={{ flex: 1 }}>
            <Text style={styles.notaTitulo}>¿Algún dato está mal?</Text>
            <Text style={styles.notaTexto}>Desde la app no se puede cambiar. Pide la corrección a Recursos Humanos: tus datos vienen de Gestionate, el sistema de personal.</Text>
          </View>
        </View>

        <Text style={styles.seccion}>Apariencia</Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Modo oscuro"
          accessibilityState={{ checked: isDark }}
          style={({ pressed }) => [styles.tarjeta, styles.fila, pressed && { opacity: 0.75 }]}
          onPress={() => setMode(isDark ? 'light' : 'dark')}
        >
          <View style={styles.filaIcono}><MaterialCommunityIcons name="weather-night" size={22} color={theme.acento} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.valor}>Modo oscuro</Text>
            <Text style={styles.etiqueta}>{isDark ? 'Activado' : 'Desactivado'}</Text>
          </View>
          {/* Solo muestra el estado: quien recibe el toque es toda la fila */}
          <View style={{ pointerEvents: 'none' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
            <Switch
              value={isDark}
              trackColor={{ false: APAGADO, true: theme.accion }}
              ios_backgroundColor={APAGADO}
              thumbColor="#FFFFFF"
              {...(Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF', tabIndex: -1 } : null)}
            />
          </View>
        </Pressable>

        <View style={{ marginTop: 28 }}>
          <Boton peligro icono="logout" texto="Cerrar sesión" onPress={() => setSaliendo(true)} />
        </View>
      </ScrollView>

      <Modal visible={saliendo} transparent animationType="fade" onRequestClose={() => setSaliendo(false)}>
        <View style={styles.velo}>
          <View style={styles.dialogo} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.dialogoTitulo}>¿Cerrar sesión?</Text>
            {pendientes.length > 0 ? (
              <View style={styles.pendientes}>
                <MaterialCommunityIcons name="cloud-upload-outline" size={24} color={isDark ? '#FCD34D' : '#B45309'} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.notaTitulo}>{pendientes.length === 1 ? 'Tienes 1 registro sin enviar' : `Tienes ${pendientes.length} registros sin enviar`}</Text>
                  <Text style={styles.notaTexto}>
                    {pendientes.some((p) => !p.rechazo)
                      ? 'No se borran: quedan en este celular, pero no llegarán a la central hasta que vuelvas a entrar con tu cuenta.'
                      : 'La central no los aceptó. Revisa el motivo en Mis registros antes de salir.'}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.dialogoTexto}>Para volver a entrar necesitarás tu DNI y tu contraseña.</Text>
            )}
            <View style={{ gap: 10 }}>
              <Boton peligro icono="logout" texto="Sí, cerrar sesión" onPress={() => { setSaliendo(false); salir(); }} />
              <Boton secundario texto="Cancelar" onPress={() => setSaliendo(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** Gris oscuro: apagado, pero no deshabilitado. */
const APAGADO = '#66798F';

const useStyles = (theme: ThemeColorsType) => StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.fondo },
  perfil: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta, ...SOMBRA },
  avatar: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accionOscuro },
  avatarTexto: { fontSize: 25, fontFamily: 'Outfit_700Bold', color: '#FFFFFF' },
  nombre: { flex: 1, fontSize: 21, lineHeight: 26, fontFamily: 'Outfit_700Bold', color: theme.secundario },
  seccion: { fontSize: 16, fontFamily: 'Outfit_700Bold', color: theme.secundario, marginTop: 24, marginBottom: 10, marginLeft: 4 },
  tarjeta: { borderRadius: 20, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta, ...SOMBRA },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingHorizontal: 16 },
  // El fondo de color queda solo para lo que se puede tocar
  filaIcono: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.acentoSuave },
  etiqueta: { fontSize: 14, fontFamily: 'Outfit_500Medium', color: theme.etiqueta },
  valor: { fontSize: 16.5, fontFamily: 'Outfit_700Bold', color: theme.texto, marginTop: 1 },
  separador: { height: 1, backgroundColor: theme.borde, marginLeft: 54, marginRight: 16 },
  nota: { flexDirection: 'row', gap: 12, marginTop: 12, padding: 14, borderRadius: 16, backgroundColor: theme.acentoSuave },
  notaTitulo: { fontSize: 15, fontFamily: 'Outfit_700Bold', color: theme.texto },
  notaTexto: { marginTop: 2, fontSize: 14, lineHeight: 20, fontFamily: 'Outfit_500Medium', color: theme.etiqueta },

  velo: { flex: 1, padding: 24, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  dialogo: { width: '100%', maxWidth: 400, gap: 16, padding: 22, borderRadius: 26, backgroundColor: theme.fondoTarjeta },
  dialogoTitulo: { fontSize: 21, fontFamily: 'Outfit_700Bold', color: theme.secundario, textAlign: 'center' },
  dialogoTexto: { fontSize: 15, lineHeight: 21, fontFamily: 'Outfit_500Medium', color: theme.etiqueta, textAlign: 'center' },
  pendientes: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondo },
});
