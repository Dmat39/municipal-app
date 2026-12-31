import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { BotonTema } from '../../components/GlobalUI';
import { ALTO_CABECERA, PantallaPortada } from '../../components/Portada';
import { SelectorCaso } from '../../components/SelectorCaso';
import { AREA_CON_TIPOS, SIN_CLASIFICAR, URGENCIAS } from '../../constants/casos';
import { Categoria, CATEGORIAS, colorCategoria, Subtema, tarjetaDe } from '../../constants/categorias';
import { SOMBRA, ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { usePendientes } from '../../hooks/usePendientes';
import type { Urgencia } from '../../services/api';
import type { Caso } from '../../services/storage';
import { nombrePropio } from '../../utils/formato';

const SEG_PAD = 4;
const SEG_ALTO = 44;
/** Parte del ancho de cada pestaña, según lo largo de su nombre */
const SEG_PARTES = [0.34, 0.285, 0.375];
const MARGEN = 16;
const SEPARACION = 10;
/** Franja blanca con el nombre, al pie de cada tarjeta */
const ALTO_PIE = 40;
const ALTO_SALUDO = 66;
/** Lo que ocupan saludo, buscador, pestañas y sus márgenes, entre el logo y las tarjetas */
const ALTO_BUSCADOR = 48;
const ALTO_CONTROLES = ALTO_SALUDO + ALTO_BUSCADOR + 12 + 2 + 16 + SEG_ALTO + SEG_PAD * 2;
/** Aviso de registros por enviar, con su margen */
const ALTO_POR_ENVIAR = 62;
/** Barra de pestañas flotante (66 + 12) y el aire que se deja encima */
const ALTO_BARRA = 78 + 16;

/** Inicio. Tocar una tarjeta abre el registro con el caso ya elegido. */
export default function Inicio() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const insets = useSafeAreaInsets();
  const { sesion } = useAuth();
  const { pendientes } = usePendientes();
  const usaTipos = sesion?.usuario.area === AREA_CON_TIPOS;
  const [activa, setActiva] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const categoria = CATEGORIAS[activa];

  const { width, height } = useWindowDimensions();
  // En pantallas angostas, letra algo menor para que no se corten las palabras
  const letraPestana = width < 350 ? 11.5 : width < 375 ? 12 : 13;
  const columnas = width >= 600 ? 4 : 2;
  const anchoCard = Math.floor((width - MARGEN * 2 - SEPARACION * (columnas - 1)) / columnas);

  // Las filas se reparten el alto libre hasta la barra; si no entran, se baja
  const filas = Math.ceil(categoria.subtemas.length / columnas);
  const libre = height - insets.top - ALTO_CABECERA - ALTO_CONTROLES - (pendientes.length ? ALTO_POR_ENVIAR : 0) - insets.bottom - ALTO_BARRA;
  const altoCard = Math.min(170, Math.max(116, Math.floor((libre - SEPARACION * (filas - 1)) / filas)));

  const [segAncho, setSegAncho] = useState(0);
  const tabAnchos = SEG_PARTES.map((parte) => Math.max(0, segAncho - SEG_PAD * 2 - 2) * parte);
  const tabInicios = [0, tabAnchos[0], tabAnchos[0] + tabAnchos[1]];
  // Posición de la pastilla (0, 1, 2): de ella salen el movimiento y los colores
  const pos = useRef(new Animated.Value(0)).current;
  const cambiarCategoria = (i: number) => {
    if (i === activa) return;
    Haptics.selectionAsync().catch(() => {});
    setActiva(i);
  };
  useEffect(() => {
    // La pastilla cambia de ancho y eso no lo admite el driver nativo
    Animated.timing(pos, { toValue: activa, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [activa, pos]);

  const abrir = ({ tipo, subtipo }: Caso, urgencia: Urgencia = tarjetaDe(subtipo)?.categoria.key ?? 'incidente') => {
    Haptics.selectionAsync().catch(() => {});
    setBuscando(false);
    // navigate y no push: dos toques seguidos abren un solo formulario
    router.navigate({ pathname: '/registrar', params: { tipo, subtipo, urgencia } });
  };

  return (
    <>
      <PantallaPortada
        abajo={insets.bottom + 100}
        boton={<BotonTema />}
      >
        <View style={styles.saludo}>
          <Text style={styles.saludoTexto} numberOfLines={1}>Hola, <Text style={styles.saludoNombre}>{nombrePropio(sesion?.usuario.nombres ?? '').split(' ')[0]}</Text></Text>
          <Text style={styles.saludoSub}>¿Qué deseas reportar?</Text>
        </View>
        {pendientes.length > 0 && (
          <TouchableOpacity accessibilityRole="button" style={styles.porEnviar} onPress={() => router.navigate('/registros')}>
            <MaterialCommunityIcons name="cloud-upload-outline" size={20} color={isDark ? '#FCD34D' : '#B45309'} />
            <Text style={styles.porEnviarTexto}>{pendientes.length === 1 ? '1 registro por enviar' : `${pendientes.length} registros por enviar`}</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={theme.textoSecundario} />
          </TouchableOpacity>
        )}

        {!usaTipos ? (
          <View style={styles.urgencias}>
            {URGENCIAS.map((u) => {
              const c = colorCategoria(u.key, isDark);
              return (
                <TouchableOpacity key={u.key} accessibilityRole="button" activeOpacity={0.85} style={styles.urgencia} onPress={() => abrir(SIN_CLASIFICAR, u.key)}>
                  <View style={[styles.urgenciaIcono, { backgroundColor: c.solido }]}>
                    <MaterialCommunityIcons name={CATEGORIAS.find((x) => x.key === u.key)!.icono as any} size={30} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.urgenciaTitulo}>{u.texto}</Text>
                    <Text style={styles.urgenciaTexto}>{u.ayuda}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={26} color={theme.textoSecundario} />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (<>
        <TouchableOpacity accessibilityRole="button" style={styles.buscador} activeOpacity={0.8} onPress={() => setBuscando(true)}>
          <View style={styles.lupa}>
            <MaterialCommunityIcons name="magnify" size={22} color="#FFFFFF" />
          </View>
          <Text style={styles.buscadorTexto}>Buscar otro caso</Text>
        </TouchableOpacity>

        <View style={styles.segmento} onLayout={(e) => setSegAncho(e.nativeEvent.layout.width)}>
          {segAncho > 0 && (
            <Animated.View style={[styles.pastilla, {
              width: pos.interpolate({ inputRange: [0, 1, 2], outputRange: tabAnchos }),
              transform: [{ translateX: pos.interpolate({ inputRange: [0, 1, 2], outputRange: tabInicios }) }],
            }]}>
              {/* Un color encima de otro: pasa de rojo a naranja y a verde sin saltos */}
              {CATEGORIAS.map((c, i) => (
                <Animated.View key={c.key} style={[styles.pastillaColor, { backgroundColor: colorCategoria(c.key, isDark).solido, opacity: i === 0 ? 1 : pos.interpolate({ inputRange: [i - 1, i], outputRange: [0, 1], extrapolate: 'clamp' }) }]} />
              ))}
            </Animated.View>
          )}
          {CATEGORIAS.map((c, i) => {
            const elegida = pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
            const contenido = (color: string, fontFamily: string) => (
              <>
                <MaterialCommunityIcons name={c.icono as any} size={width < 350 ? 14 : width < 375 ? 16 : 18} color={color} />
                <Text style={[styles.segTexto, { fontSize: letraPestana, color, fontFamily }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{c.titulo}</Text>
              </>
            );
            return (
              <TouchableOpacity key={c.key} accessibilityRole="tab" accessibilityLabel={c.titulo} accessibilityState={{ selected: i === activa }} style={[styles.segItem, { flex: SEG_PARTES[i] }]} activeOpacity={0.8} onPress={() => cambiarCategoria(i)}>
                <Animated.View style={[styles.segCapa, { opacity: Animated.subtract(1, elegida) }]}>{contenido(theme.textoSecundario, 'Outfit_500Medium')}</Animated.View>
                <Animated.View style={[styles.segCapa, { opacity: elegida }]}>{contenido('#FFFFFF', 'Outfit_700Bold')}</Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.casos}>
          <View style={styles.grid}>
            {categoria.subtemas.map((s, i) => (
              <Tarjeta key={s.key} orden={i} subtema={s} categoria={categoria} ancho={anchoCard} alto={altoCard} onPress={() => abrir(s, categoria.key)} />
            ))}
          </View>
        </View>
        </>)}
      </PantallaPortada>
      <SelectorCaso visible={buscando} onCerrar={() => setBuscando(false)} onElegir={(c) => abrir(c)} />
    </>
  );
}

/** Tarjeta de un caso. Entra en cascada según su orden y se encoge un poco al presionarla. */
function Tarjeta({ orden, subtema, categoria, ancho, alto, onPress }: { orden: number; subtema: Subtema; categoria: Categoria; ancho: number; alto: number; onPress: () => void }) {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const paleta = colorCategoria(categoria.key, isDark);
  const aro = Math.round((alto - ALTO_PIE) * 0.82);
  const escala = useRef(new Animated.Value(1)).current;
  const entrada = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entrada, { toValue: 1, duration: 280, delay: orden * 35, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [entrada, orden]);
  const llevarA = (toValue: number) => Animated.spring(escala, { toValue, speed: 40, bounciness: 4, useNativeDriver: true }).start();
  return (
    <Animated.View style={[styles.card, { width: ancho, height: alto, borderColor: paleta.bordeTarjeta, opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }, { scale: escala }] }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={subtema.titulo} style={{ flex: 1 }} onPressIn={() => llevarA(0.95)} onPressOut={() => llevarA(1)} onPress={onPress}>
        <View style={[styles.cardIlustracion, { backgroundColor: paleta.fondoTarjeta }]}>
          <View style={[styles.cardCirculo, { width: aro, height: aro, backgroundColor: paleta.tinte }]}>
            <View style={[styles.cardCirculo, { width: aro * 0.76, height: aro * 0.76, backgroundColor: theme.fondoTarjeta }]}>
              <MaterialCommunityIcons name={subtema.icono as any} size={Math.round(aro * 0.44)} color={paleta.icono} />
            </View>
          </View>
        </View>
        <View style={styles.cardPie}>
          <Text style={[styles.cardTitulo, ancho < 142 && { fontSize: 14.5 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{subtema.corto ?? subtema.titulo}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => StyleSheet.create({
  saludo: { height: ALTO_SALUDO, paddingTop: 4, alignItems: 'center', paddingHorizontal: MARGEN },
  saludoTexto: { fontSize: 22, lineHeight: 27, fontFamily: 'Outfit_700Bold', letterSpacing: -0.5, color: theme.secundario },
  saludoNombre: { fontFamily: 'Outfit_900Black', color: colorCategoria('emergencia', isDark).icono },
  saludoSub: { fontSize: 14, lineHeight: 18, marginTop: 1, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  porEnviar: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, marginHorizontal: 16, marginBottom: 14, paddingHorizontal: 14,
    borderRadius: 16, borderWidth: 1, borderColor: isDark ? '#FCD34D' : '#B45309', backgroundColor: isDark ? 'rgba(252,211,77,0.07)' : '#FFFBEB',
  },
  porEnviarTexto: { flex: 1, fontSize: 14.5, fontFamily: 'Outfit_700Bold', color: theme.texto },
  urgencias: { gap: 12, paddingHorizontal: 16 },
  urgencia: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta, ...SOMBRA },
  urgenciaIcono: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  urgenciaTitulo: { fontSize: 18.5, fontFamily: 'Outfit_700Bold', color: theme.secundario },
  urgenciaTexto: { fontSize: 13.5, lineHeight: 18, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 2 },

  segmento: { flexDirection: 'row', marginHorizontal: MARGEN, padding: SEG_PAD, borderRadius: 18, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta },
  pastilla: {
    position: 'absolute', top: SEG_PAD, bottom: SEG_PAD, left: SEG_PAD, borderRadius: 14, overflow: 'hidden', pointerEvents: 'none',
  },
  pastillaColor: { ...StyleSheet.absoluteFillObject },
  segItem: { minHeight: SEG_ALTO },
  segCapa: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2 },
  segTexto: { flexShrink: 1 },

  buscador: {
    flexDirection: 'row', alignItems: 'center', gap: 12, height: ALTO_BUSCADOR, marginHorizontal: MARGEN, marginBottom: 12, paddingHorizontal: 5,
    borderRadius: ALTO_BUSCADOR / 2, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta,
  },
  lupa: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.accion, alignItems: 'center', justifyContent: 'center' },
  buscadorTexto: { fontSize: 15, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  casos: { marginTop: 16 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SEPARACION, paddingHorizontal: MARGEN },
  card: { borderRadius: 20, borderWidth: 1, backgroundColor: theme.fondoTarjeta, ...SOMBRA },
  cardIlustracion: { flex: 1, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 19, borderTopRightRadius: 19 },
  cardCirculo: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cardPie: { height: ALTO_PIE, justifyContent: 'center', paddingHorizontal: 6 },
  cardTitulo: { fontSize: 15.5, lineHeight: 20, fontFamily: 'Outfit_700Bold', color: theme.texto, textAlign: 'center' },
});
