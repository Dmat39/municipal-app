import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EstadoPantalla, ScreenHeader } from '../../components/Pantalla';
import { PorEnviar } from '../../components/PorEnviar';
import { usePendientes } from '../../hooks/usePendientes';
import { ESTADOS, nombreCaso } from '../../constants/casos';
import { CATEGORIAS, colorCategoria, tarjetaDe } from '../../constants/categorias';
import { ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { apiMisRegistros, mensajeError, Registro } from '../../services/api';

const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

export default function Registros() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const insets = useSafeAreaInsets();
  const [lista, setLista] = useState<Registro[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const { pendientes } = usePendientes();
  const cargar = useCallback(async () => {
    try {
      setLista(await apiMisRegistros());
      setError(null);
    } catch (e) {
      setError(mensajeError(e));
    }
  }, []);
  // También cuando se envía algo guardado, para que aparezca en la lista
  useFocusEffect(useCallback(() => { cargar(); }, [cargar, pendientes.length]));

  return (
    <View style={styles.root}>
      <ScreenHeader titulo="Mis registros" />
      {error && lista && <Text style={styles.sinSenal}>{error}</Text>}
      {!lista ? (
        error
          ? <View style={{ flex: 1, padding: 16 }}><PorEnviar /><EstadoPantalla tipo="error" icono="wifi-off" titulo="No se pudo cargar" texto={error} accion={{ texto: 'Reintentar', icono: 'refresh', onPress: cargar }} /></View>
          : <View style={styles.centro}><ActivityIndicator size="large" color={theme.accion} /></View>
      ) : (
        <FlatList
          data={lista}
          keyExtractor={(r) => String(r.id)}
          contentContainerStyle={[styles.lista, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refrescando} onRefresh={async () => { setRefrescando(true); await cargar(); setRefrescando(false); }} tintColor={theme.accion} colors={[theme.accion]} />}
          ListHeaderComponent={pendientes.length ? <PorEnviar /> : null}
          ListEmptyComponent={<EstadoPantalla icono="file-document-outline" titulo="Todavía no registras nada" texto="Lo que envíes aparecerá aquí con su código." />}
          renderItem={({ item: r }) => {
            const e = ESTADOS[r.estado];
            const color = isDark ? e.oscuro : e.claro;
            const paleta = colorCategoria(r.categoria, isDark);
            return (
              <View style={styles.card}>
                <View style={[styles.icono, { backgroundColor: paleta.tinte }]}>
                  <MaterialCommunityIcons name={(tarjetaDe(r.subtipo)?.subtema.icono ?? 'clipboard-text-outline') as any} size={24} color={paleta.icono} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.fila}>
                    <Text style={styles.titulo} numberOfLines={2}>{nombreCaso(r.subtipo)}</Text>
                    <View style={[styles.badge, { backgroundColor: `${color}1F` }]}>
                      <View style={[styles.punto, { backgroundColor: color }]} />
                      <Text style={[styles.badgeTexto, { color }]}>{e.texto}</Text>
                    </View>
                  </View>
                  <Text style={styles.sub}>{CATEGORIAS.find((c) => c.key === r.categoria)?.titulo} · {fecha(r.createdAt)}</Text>
                  {!!r.descripcion && <Text style={styles.desc} numberOfLines={2}>{r.descripcion}</Text>}
                  {r.codigoIncidencia && <Text style={styles.codigo}>Código {r.codigoIncidencia}</Text>}
                  {!!r.direccionAprox && (
                    <View style={styles.direccion}>
                      <MaterialCommunityIcons name="map-marker-outline" size={14} color={theme.textoSecundario} />
                      <Text style={[styles.sub, { flex: 1, marginTop: 0 }]} numberOfLines={1}>{r.direccionAprox}</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => StyleSheet.create({
  root: { flex: 1, backgroundColor: isDark ? theme.fondo : '#F6F7F9' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 90 },
  sinSenal: { paddingHorizontal: 20, paddingTop: 10, fontSize: 13.5, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  lista: { flexGrow: 1, padding: 16, gap: 12 },
  card: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta },
  icono: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titulo: { flex: 1, fontSize: 16, fontFamily: 'Outfit_700Bold', color: theme.texto },
  sub: { fontSize: 12.5, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 2 },
  desc: { fontSize: 14, lineHeight: 19, fontFamily: 'Outfit_500Medium', color: theme.texto, marginTop: 6 },
  codigo: { fontSize: 13.5, fontFamily: 'Outfit_700Bold', color: isDark ? '#4ADE80' : theme.accionOscuro, marginTop: 4 },
  direccion: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  punto: { width: 7, height: 7, borderRadius: 4 },
  badgeTexto: { fontSize: 11.5, fontFamily: 'Outfit_700Bold' },
});
