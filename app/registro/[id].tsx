import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Evidencias } from '../../components/Evidencias';
import { EstadoPantalla } from '../../components/Pantalla';
import { Boton, Seccion } from '../../components/ui';
import { ESTADOS, legible, nombreCaso, SIN_CLASIFICAR } from '../../constants/casos';
import { CATEGORIAS, colorCategoria, tarjetaDe } from '../../constants/categorias';
import { ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { apiMiRegistro, mensajeError, RegistroDetalle } from '../../services/api';
import { volver } from '../../utils/volver';

const REFRESCO_MS = 20_000;

const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

function explicacion(r: RegistroDetalle) {
  switch (r.estado) {
    case 'RECIBIDO': return 'La central ya lo tiene y está por validarlo.';
    case 'EN_ATENCION': return 'La central está revisando tu registro.';
    case 'ATENDIDO': return r.codigoIncidencia ? 'La central lo validó. Este es su código de incidencia.' : 'La central lo dio por atendido sin generar un código.';
    case 'CERRADO': return 'La central lo revisó y lo descartó.';
  }
}

export default function DetalleRegistro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const insets = useSafeAreaInsets();
  const [r, setR] = useState<RegistroDetalle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setR(await apiMiRegistro(id));
      setError(null);
    } catch (e) {
      setError(mensajeError(e));
    }
  }, [id]);
  // Mientras se mira, el estado y el código aparecen solos
  useFocusEffect(useCallback(() => {
    cargar();
    const reloj = setInterval(cargar, REFRESCO_MS);
    return () => clearInterval(reloj);
  }, [cargar]));

  const paleta = colorCategoria(r?.categoria ?? 'otros', isDark);
  const estado = r && ESTADOS[r.estado];
  const color = estado ? (isDark ? estado.oscuro : estado.claro) : theme.textoSecundario;
  const pasos = r && [
    { texto: 'Enviado', cuando: r.createdAt, hecho: true },
    { texto: 'En atención', cuando: r.estado === 'EN_ATENCION' ? r.updatedAt : null, hecho: r.estado !== 'RECIBIDO' },
    r.estado === 'CERRADO'
      ? { texto: 'Descartado', cuando: r.updatedAt, hecho: true }
      : { texto: 'Atendido', cuando: r.estado === 'ATENDIDO' ? r.updatedAt : null, hecho: r.estado === 'ATENDIDO' },
  ];

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Volver" style={{ padding: 2 }} onPress={volver} hitSlop={10}>
          <MaterialCommunityIcons name="arrow-left" size={26} color={theme.texto} />
        </TouchableOpacity>
        {r && (
          <View style={[styles.headerIcono, { backgroundColor: paleta.tinte }]}>
            <MaterialCommunityIcons name={(tarjetaDe(r.subtipo)?.subtema.icono ?? 'clipboard-text-outline') as any} size={24} color={paleta.icono} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitulo} numberOfLines={2}>{r ? nombreCaso(r.subtipo) : 'Detalle del registro'}</Text>
          {r && <Text style={styles.sub}>{CATEGORIAS.find((c) => c.key === r.categoria)?.titulo} · N.º {r.id}</Text>}
        </View>
      </View>

      {!r || !pasos || !estado ? (
        error
          ? <EstadoPantalla tipo="error" icono="alert-circle-outline" titulo="No se pudo cargar" texto={error} accion={{ texto: 'Reintentar', icono: 'refresh', onPress: cargar }} />
          : <View style={styles.centro}><ActivityIndicator size="large" color={theme.accion} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refrescando} onRefresh={async () => { setRefrescando(true); await cargar(); setRefrescando(false); }} tintColor={theme.accion} colors={[theme.accion]} />}
        >
          {error && <Text style={styles.sub}>{error}</Text>}

          <View style={[styles.estado, { borderColor: `${color}55` }]}>
            <View style={styles.badge}>
              <View style={[styles.punto, { backgroundColor: color }]} />
              <Text style={[styles.badgeTexto, { color }]}>{estado.texto}</Text>
            </View>
            {r.codigoIncidencia && <Text selectable style={styles.codigo}>{r.codigoIncidencia}</Text>}
            <Text style={styles.texto}>{explicacion(r)}</Text>
            {!!r.motivoCierre && <Text style={styles.texto}><Text style={styles.negrita}>Motivo: </Text>{r.motivoCierre}</Text>}

            <View style={styles.pasos}>
              {pasos.map((p, i) => (
                <View key={p.texto} style={styles.paso}>
                  <View style={{ alignItems: 'center' }}>
                    <MaterialCommunityIcons name={p.hecho ? 'check-circle' : 'circle-outline'} size={20} color={p.hecho ? color : theme.placeholder} />
                    {i < pasos.length - 1 && <View style={[styles.linea, { backgroundColor: pasos[i + 1].hecho ? color : theme.borde }]} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: i < pasos.length - 1 ? 14 : 0 }}>
                    <Text style={[styles.pasoTexto, !p.hecho && { color: theme.textoSecundario }]}>{p.texto}</Text>
                    {p.cuando && <Text style={styles.sub}>{fecha(p.cuando)}</Text>}
                  </View>
                </View>
              ))}
            </View>
          </View>

          <Seccion icono="pencil-outline" titulo="Lo que registraste">
            <View style={{ gap: 12 }}>
              <Text selectable style={[styles.texto, !r.descripcion && { color: theme.textoSecundario }]}>{r.descripcion || 'Sin descripción escrita.'}</Text>
              {r.ocurridoEn && <Dato etiqueta="Ocurrió" valor={fecha(r.ocurridoEn)} />}
              {r.subtipo !== SIN_CLASIFICAR.subtipo && (
                <>
                  <Dato etiqueta="Tipo de caso" valor={legible(r.tipo)} />
                  <Dato etiqueta="Subtipo" valor={legible(r.subtipo)} />
                </>
              )}
            </View>
          </Seccion>

          <Seccion icono="camera-outline" titulo="Evidencias">
            {r.archivos.length ? <Evidencias archivos={r.archivos} /> : <Text style={styles.sub}>No adjuntaste fotos, video ni audio.</Text>}
          </Seccion>

          <Seccion icono="map-marker-outline" titulo="Ubicación">
            <View style={{ gap: 14 }}>
              <Text selectable style={styles.texto}>{r.direccionAprox || `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`}</Text>
              <Boton secundario icono="map-search-outline" texto="Ver en el mapa" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`).catch(() => {})} />
            </View>
          </Seccion>
        </ScrollView>
      )}
    </View>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  return (
    <View>
      <Text style={styles.sub}>{etiqueta}</Text>
      <Text style={[styles.texto, styles.negrita]}>{valor}</Text>
    </View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => StyleSheet.create({
  root: { flex: 1, backgroundColor: isDark ? theme.fondo : '#F6F7F9' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: theme.borde, backgroundColor: theme.fondo },
  headerIcono: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  headerTitulo: { fontSize: 19, lineHeight: 24, fontFamily: 'Outfit_700Bold', color: theme.texto },
  sub: { fontSize: 13, lineHeight: 18, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  scroll: { padding: 16, gap: 14 },
  estado: { borderWidth: 1.5, borderRadius: 20, padding: 16, gap: 8, backgroundColor: theme.fondoTarjeta },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  punto: { width: 10, height: 10, borderRadius: 5 },
  badgeTexto: { fontSize: 18, fontFamily: 'Outfit_700Bold' },
  codigo: { fontSize: 24, fontFamily: 'Outfit_900Black', color: isDark ? '#4ADE80' : theme.accionOscuro },
  texto: { fontSize: 15, lineHeight: 21, fontFamily: 'Outfit_500Medium', color: theme.texto },
  negrita: { fontFamily: 'Outfit_700Bold' },
  pasos: { marginTop: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.borde },
  paso: { flexDirection: 'row', gap: 12 },
  linea: { flex: 1, width: 2, marginVertical: 2 },
  pasoTexto: { fontSize: 15, lineHeight: 20, fontFamily: 'Outfit_700Bold', color: theme.texto },
});
