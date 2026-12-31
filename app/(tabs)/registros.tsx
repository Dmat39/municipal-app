import { ComponentProps, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EstadoPantalla, ScreenHeader } from '../../components/Pantalla';
import { Rombos } from '../../components/Portada';
import { PorEnviar } from '../../components/PorEnviar';
import { usePendientes } from '../../hooks/usePendientes';
import { ESTADOS, nombreCaso } from '../../constants/casos';
import { CATEGORIAS, colorCategoria, tarjetaDe } from '../../constants/categorias';
import { SOMBRA, ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { apiMisRegistros, Estado, mensajeError, Registro, REGISTROS_POR_CARGA } from '../../services/api';

const LIMA = { timeZone: 'America/Lima' } as const;
const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-PE', { ...LIMA, hour: '2-digit', minute: '2-digit', hour12: false });
const diaDe = (d: Date) => d.toLocaleDateString('es-PE', { ...LIMA, day: 'numeric', month: 'long', year: 'numeric' });
/** "Hoy", "Ayer" o "28 de diciembre"; el año solo si no es el actual. */
function nombreDia(iso: string) {
  const dia = diaDe(new Date(iso));
  const ahora = new Date();
  if (dia === diaDe(ahora)) return 'Hoy';
  if (dia === diaDe(new Date(ahora.getTime() - 86_400_000))) return 'Ayer';
  return dia.replace(new RegExp(` de(l)? ${diaDe(ahora).slice(-4)}$`), '');
}

/** En qué va el registro: los mismos tres pasos que se ven en su detalle. */
const AVANCE: Record<Estado, { paso: number; icono: ComponentProps<typeof MaterialCommunityIcons>['name']; nota: string }> = {
  RECIBIDO: { paso: 1, icono: 'clock-outline', nota: 'La central lo revisará' },
  EN_ATENCION: { paso: 2, icono: 'progress-clock', nota: 'La central lo revisa' },
  ATENDIDO: { paso: 3, icono: 'check-circle', nota: '' },
  CERRADO: { paso: 3, icono: 'close-circle', nota: '' },
};

type Filtro = 'todos' | 'proceso' | 'resueltos';
const FILTROS: { key: Filtro; texto: string; icono: ComponentProps<typeof MaterialCommunityIcons>['name']; estados: Estado[] | null; vacio: string }[] = [
  { key: 'todos', texto: 'Todos', icono: 'shield-alert', estados: null, vacio: '' },
  { key: 'proceso', texto: 'En proceso', icono: 'clock-outline', estados: ['RECIBIDO', 'EN_ATENCION'], vacio: 'No tienes registros en proceso' },
  // Terminados: los que se atendieron y los que la central descartó
  { key: 'resueltos', texto: 'Resueltos', icono: 'check-circle', estados: ['ATENDIDO', 'CERRADO'], vacio: 'Todavía no tienes registros resueltos' },
];
/** Con menos que esto en pantalla se siguen buscando registros más antiguos que cumplan el filtro */
const MINIMO_VISIBLE = 8;

/** Filtro de la lista: la pastilla azul se desliza y los textos cambian de color con ella. */
function Filtros({ filtro, onCambiar }: { filtro: Filtro; onCambiar: (f: Filtro) => void }) {
  const { theme } = useTheme();
  const styles = useStyles(theme);
  const angosta = useWindowDimensions().width < 350;
  const [ancho, setAncho] = useState(0);
  const anchoItem = Math.max(0, ancho - 2) / FILTROS.length;
  const indice = FILTROS.findIndex((f) => f.key === filtro);
  const pos = useRef(new Animated.Value(indice)).current;
  useEffect(() => {
    Animated.timing(pos, { toValue: indice, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [indice, pos]);

  const contenido = (f: (typeof FILTROS)[number], color: string) => (
    <>
      <MaterialCommunityIcons name={f.icono} size={angosta ? 16 : 19} color={color} />
      <Text style={[styles.filtroTexto, angosta && { fontSize: 13 }, { color }]} numberOfLines={1}>{f.texto}</Text>
    </>
  );
  return (
    <View accessibilityRole="tablist" style={styles.filtros} onLayout={(e) => setAncho(e.nativeEvent.layout.width)}>
      {anchoItem > 0 && <Animated.View style={[styles.pastilla, { width: anchoItem, transform: [{ translateX: Animated.multiply(pos, anchoItem) }] }]} />}
      {FILTROS.map((f, i) => {
        const elegido = pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
        return (
          <TouchableOpacity key={f.key} accessibilityRole="tab" accessibilityLabel={f.texto} accessibilityState={{ selected: f.key === filtro }} activeOpacity={0.8} style={styles.filtro} onPress={() => onCambiar(f.key)}>
            <Animated.View style={[styles.filtroCapa, { opacity: Animated.subtract(1, elegido) }]}>{contenido(f, theme.etiqueta)}</Animated.View>
            <Animated.View style={[styles.filtroCapa, { opacity: elegido }]}>{contenido(f, '#FFFFFF')}</Animated.View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function Registros() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme);
  const insets = useSafeAreaInsets();
  const [lista, setLista] = useState<Registro[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const [filtro, setFiltro] = useState<Filtro>('todos');
  const { estados, vacio } = FILTROS.find((f) => f.key === filtro)!;
  const visibles = lista && (estados ? lista.filter((r) => estados.includes(r.estado)) : lista);

  // Al cambiar de filtro la lista nueva entra con suavidad
  const entrada = useRef(new Animated.Value(1)).current;
  const cambiarFiltro = (f: Filtro) => {
    if (f === filtro) return;
    entrada.setValue(0);
    setFiltro(f);
  };
  useEffect(() => {
    Animated.timing(entrada, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [filtro, entrada]);

  const hayMas = useRef(true);
  const cargandoMas = useRef(false);

  const { pendientes } = usePendientes();
  const cargar = useCallback(async () => {
    try {
      const nuevos = await apiMisRegistros();
      const ultimo = nuevos[nuevos.length - 1]?.id;
      const llena = nuevos.length === REGISTROS_POR_CARGA;
      setLista((previa) => {
        // Lo más antiguo que ya se había cargado se conserva, si continúa donde termina lo nuevo
        const continua = llena && previa?.some((r) => r.id === ultimo);
        if (!continua) hayMas.current = llena;
        return continua ? [...nuevos, ...previa!.filter((r) => r.id < ultimo)] : nuevos;
      });
      setError(null);
    } catch (e) {
      setError(mensajeError(e));
    }
  }, []);
  const cargarMas = async () => {
    if (!lista?.length || !hayMas.current || cargandoMas.current) return;
    cargandoMas.current = true;
    try {
      const ultimo = lista[lista.length - 1].id;
      const anteriores = await apiMisRegistros(ultimo);
      hayMas.current = anteriores.length === REGISTROS_POR_CARGA;
      setLista((previa) => [...(previa ?? []).filter((r) => r.id >= ultimo), ...anteriores]);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      cargandoMas.current = false;
    }
  };
  const pocos = !!estados && !!visibles && visibles.length < MINIMO_VISIBLE;
  useEffect(() => { if (pocos) cargarMas(); }, [pocos, lista, filtro]);
  // También cuando se envía algo guardado, para que aparezca en la lista
  useFocusEffect(useCallback(() => { cargar(); }, [cargar, pendientes.length]));

  return (
    <View style={styles.root}>
      <Rombos esquina="arriba" suave />
      <ScreenHeader titulo="Mis registros" />
      {!!lista?.length && <Filtros filtro={filtro} onCambiar={cambiarFiltro} />}
      {error && lista && <Text style={styles.sinSenal}>{error}</Text>}
      {!lista ? (
        error
          ? <View style={{ flex: 1, padding: 16 }}><PorEnviar /><EstadoPantalla tipo="error" icono="wifi-off" titulo="No se pudo cargar" texto={error} accion={{ texto: 'Reintentar', icono: 'refresh', onPress: cargar }} /></View>
          : <View style={styles.centro}><ActivityIndicator size="large" color={theme.acento} /></View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
          <FlatList
            key={filtro}
            data={visibles}
            keyExtractor={(r) => String(r.id)}
            onEndReached={cargarMas}
            onEndReachedThreshold={0.6}
            contentContainerStyle={[styles.lista, { paddingBottom: insets.bottom + 100 }]}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refrescando} onRefresh={async () => { setRefrescando(true); await cargar(); setRefrescando(false); }} tintColor={theme.acento} colors={[theme.acento]} />}
            ListHeaderComponent={pendientes.length && filtro !== 'resueltos' ? <PorEnviar /> : null}
            ListEmptyComponent={!lista.length
              ? <EstadoPantalla icono="file-document-outline" titulo="Todavía no registras nada" texto="Lo que envíes aparecerá aquí con su código." />
              : hayMas.current && !error
                ? <View style={styles.centro}><ActivityIndicator size="large" color={theme.acento} /></View>
                : <EstadoPantalla icono="filter-variant" titulo={vacio} />}
            renderItem={({ item: r, index }) => {
              const e = ESTADOS[r.estado];
              const color = isDark ? e.oscuro : e.claro;
              const paleta = colorCategoria(r.categoria, isDark);
              const { paso, icono, nota } = AVANCE[r.estado];
              const dia = nombreDia(r.createdAt);
              const anterior = visibles?.[index - 1];
              return (
                <View>
                  {(!anterior || nombreDia(anterior.createdAt) !== dia) && <Text accessibilityRole="header" style={[styles.dia, index > 0 && { marginTop: 10 }]}>{dia}</Text>}
                  <TouchableOpacity accessibilityRole="button" accessibilityHint="Ver el detalle" activeOpacity={0.8} style={styles.card} onPress={() => router.push(`/registro/${r.id}`)}>
                    <View style={styles.cuerpo}>
                      <View style={styles.fila}>
                        <View style={[styles.icono, { backgroundColor: paleta.solido }]}>
                          <MaterialCommunityIcons name={(tarjetaDe(r.subtipo)?.subtema.icono ?? 'clipboard-text-outline') as any} size={28} color="#FFFFFF" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.titulo} numberOfLines={2}>{nombreCaso(r.subtipo)}</Text>
                          <Text style={styles.sub} numberOfLines={1}><Text style={[styles.categoria, { color: paleta.icono }]}>{CATEGORIAS.find((c) => c.key === r.categoria)?.titulo}</Text> · N.º {r.id}</Text>
                        </View>
                        <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textoSecundario} />
                      </View>
                      <View style={styles.relato}>
                        <MaterialCommunityIcons name="text" size={18} color={theme.etiqueta} style={{ marginTop: 1 }} />
                        <Text style={[styles.desc, !r.descripcion && { color: theme.textoSecundario }]} numberOfLines={2}>{r.descripcion || 'Sin descripción escrita'}</Text>
                      </View>
                      <View style={styles.datos}>
                        <View style={styles.dato}>
                          <MaterialCommunityIcons name="clock-outline" size={16} color={theme.etiqueta} />
                          <Text style={styles.datoTexto}>{hora(r.createdAt)}</Text>
                        </View>
                        <View style={[styles.dato, { flex: 1 }]}>
                          <MaterialCommunityIcons name="map-marker-outline" size={16} color={theme.etiqueta} />
                          {/* Las coordenadas siempre se envían; la dirección escrita puede faltar */}
                          <Text style={[styles.datoTexto, { flex: 1 }]} numberOfLines={1}>{r.direccionAprox || 'Ubicación en el mapa'}</Text>
                        </View>
                      </View>
                    </View>
                    <View style={[styles.pie, { backgroundColor: `${color}17` }]}>
                      <View style={styles.pieFila}>
                        <MaterialCommunityIcons name={icono} size={18} color={color} />
                        <Text style={[styles.estado, { color }]}>{e.texto}</Text>
                        <Text style={[styles.pieDerecha, r.codigoIncidencia ? styles.codigo : null]} numberOfLines={1}>{r.codigoIncidencia ? `Código ${r.codigoIncidencia}` : nota}</Text>
                      </View>
                      <View style={styles.pasos}>
                        {['Enviado', 'En atención', r.estado === 'CERRADO' ? 'Descartado' : 'Atendido'].map((texto, i) => (
                          <View key={texto} style={{ flex: 1, gap: 5 }}>
                            <View style={[styles.paso, { backgroundColor: i < paso ? color : `${color}33` }]} />
                            <Text style={[styles.pasoTexto, i === paso - 1 && { color, fontFamily: 'Outfit_700Bold' }]} numberOfLines={1}>{texto}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        </Animated.View>
      )}
    </View>
  );
}

const useStyles = (theme: ThemeColorsType) => StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 90 },
  filtros: { flexDirection: 'row', marginHorizontal: 16, marginTop: 14, borderRadius: 999, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta, ...SOMBRA },
  pastilla: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: 999, backgroundColor: theme.accionOscuro },
  filtro: { flex: 1, minHeight: 46 },
  filtroCapa: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 3 },
  filtroTexto: { flexShrink: 1, fontSize: 14, fontFamily: 'Outfit_700Bold' },
  sinSenal: { paddingHorizontal: 20, paddingTop: 10, fontSize: 13.5, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  lista: { flexGrow: 1, padding: 16, gap: 12 },
  dia: { marginBottom: 8, marginLeft: 4, fontSize: 15, fontFamily: 'Outfit_700Bold', color: theme.secundario },
  card: { borderRadius: 20, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta, ...SOMBRA },
  cuerpo: { padding: 14, gap: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icono: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 17.5, lineHeight: 22, fontFamily: 'Outfit_700Bold', color: theme.texto },
  sub: { fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 2 },
  categoria: { fontFamily: 'Outfit_700Bold' },
  relato: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: theme.fondoGris },
  desc: { flex: 1, fontSize: 14.5, lineHeight: 20, fontFamily: 'Outfit_500Medium', color: theme.texto },
  datos: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  datoTexto: { fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.etiqueta },
  pie: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 9, borderBottomLeftRadius: 19, borderBottomRightRadius: 19 },
  pieFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  estado: { fontSize: 14, fontFamily: 'Outfit_700Bold' },
  pieDerecha: { flex: 1, textAlign: 'right', fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.etiqueta },
  codigo: { fontFamily: 'Outfit_700Bold', color: theme.acento },
  pasos: { flexDirection: 'row', gap: 5 },
  paso: { height: 5, borderRadius: 3 },
  pasoTexto: { fontSize: 12, fontFamily: 'Outfit_500Medium', color: theme.etiqueta },
});
