import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { moderateScale, scale, verticalScale } from '../../utils/escala';
import { GlobalBackground } from '../../components/GlobalUI';
import { SelectorCaso } from '../../components/SelectorCaso';
import { AREA_CON_TIPOS, nombreCaso, SIN_CLASIFICAR, URGENCIAS } from '../../constants/casos';
import { CATEGORIAS, colorCategoria, tarjetaDe } from '../../constants/categorias';
import { ThemeColorsType } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { usePendientes } from '../../hooks/usePendientes';
import type { Urgencia } from '../../services/api';
import { Caso, casosRecientes } from '../../services/storage';

const SEG_PAD = 4;

/** Inicio: el mismo recorrido que Alerta SJL. Tocar una tarjeta abre el registro con el caso ya elegido. */
export default function Inicio() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const insets = useSafeAreaInsets();
  const { sesion } = useAuth();
  const { pendientes } = usePendientes();
  const usaTipos = sesion?.usuario.area === AREA_CON_TIPOS;
  const [activa, setActiva] = useState(0);
  const [buscando, setBuscando] = useState(false);
  const [recientes, setRecientes] = useState<Caso[]>([]);
  const categoria = CATEGORIAS[activa];
  const paleta = colorCategoria(categoria.key, isDark);

  useFocusEffect(useCallback(() => { casosRecientes().then(setRecientes); }, []));

  const [segAncho, setSegAncho] = useState(0);
  const pastillaX = useRef(new Animated.Value(0)).current;
  const tabAncho = segAncho > 0 ? (segAncho - SEG_PAD * 2) / CATEGORIAS.length : 0;
  const angosta = tabAncho < 125; // sin íconos y letra algo menor para que entren los nombres
  useEffect(() => {
    Animated.spring(pastillaX, { toValue: activa * tabAncho, tension: 80, friction: 11, useNativeDriver: true }).start();
  }, [activa, tabAncho, pastillaX]);

  const gridAnim = useRef(new Animated.Value(1)).current;
  const cambiarCategoria = (i: number) => {
    if (i === activa) return;
    Haptics.selectionAsync().catch(() => {});
    gridAnim.setValue(0);
    setActiva(i);
    Animated.timing(gridAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  };

  const abrir = ({ tipo, subtipo }: Caso, urgencia: Urgencia = tarjetaDe(subtipo)?.categoria.key ?? 'incidente') => {
    Haptics.selectionAsync().catch(() => {});
    setBuscando(false);
    // navigate y no push: dos toques seguidos abren un solo formulario
    router.navigate({ pathname: '/registrar', params: { tipo, subtipo, urgencia } });
  };

  return (
    <View style={{ flex: 1 }}>
      <GlobalBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Image source={isDark ? require('../../assets/logo_dark.webp') : require('../../assets/logo.webp')} style={styles.logo} resizeMode="contain" />
        </View>
        <View style={styles.saludo}>
          <Text style={styles.saludoTexto}>Hola, <Text style={styles.saludoNombre}>{sesion?.usuario.nombres.split(' ')[0]}</Text></Text>
          <Text style={styles.saludoSub}>{[sesion?.usuario.area, '¿Qué deseas registrar?'].filter(Boolean).join(' · ')}</Text>
        </View>

        {pendientes.length > 0 && (
          <TouchableOpacity accessibilityRole="button" style={styles.porEnviar} onPress={() => router.navigate('/registros')}>
            <MaterialCommunityIcons name="cloud-upload-outline" size={20} color={isDark ? '#FCD34D' : '#B45309'} />
            <Text style={styles.porEnviarTexto}>{pendientes.length === 1 ? '1 registro por enviar' : `${pendientes.length} registros por enviar`}</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={theme.textoSecundario} />
          </TouchableOpacity>
        )}

        {!usaTipos ? (
          <ScrollView contentContainerStyle={[styles.urgencias, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
            {URGENCIAS.map((u) => {
              const c = colorCategoria(u.key, isDark);
              return (
                <TouchableOpacity key={u.key} accessibilityRole="button" activeOpacity={0.85} style={[styles.urgencia, { borderColor: c.bordeTarjeta }]} onPress={() => abrir(SIN_CLASIFICAR, u.key)}>
                  <View style={[styles.urgenciaIcono, { backgroundColor: c.tinte }]}>
                    <MaterialCommunityIcons name={CATEGORIAS.find((x) => x.key === u.key)!.icono as any} size={30} color={c.icono} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.urgenciaTitulo}>{u.texto}</Text>
                    <Text style={styles.urgenciaTexto}>{u.ayuda}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={26} color={theme.textoSecundario} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (<>
        <View style={styles.segmento} onLayout={(e) => setSegAncho(e.nativeEvent.layout.width)}>
          {tabAncho > 0 && (
            <Animated.View style={[styles.pastilla, { width: tabAncho, backgroundColor: paleta.solido, shadowColor: paleta.solido, transform: [{ translateX: pastillaX }] }]} />
          )}
          {CATEGORIAS.map((c, i) => {
            const sel = i === activa;
            const color = sel ? '#FFFFFF' : theme.textoSecundario;
            return (
              <TouchableOpacity key={c.key} accessibilityRole="tab" accessibilityState={{ selected: sel }} style={styles.segItem} activeOpacity={0.8} onPress={() => cambiarCategoria(i)}>
                {!angosta && <MaterialCommunityIcons name={c.icono as any} size={18} color={color} />}
                <Text style={{ color, fontSize: angosta ? 12 : 14, fontFamily: sel ? 'Outfit_700Bold' : 'Outfit_500Medium' }} numberOfLines={1}>{c.titulo}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity accessibilityRole="button" style={styles.buscador} activeOpacity={0.8} onPress={() => setBuscando(true)}>
          <MaterialCommunityIcons name="magnify" size={22} color={theme.textoSecundario} />
          <Text style={styles.buscadorTexto}>Buscar otro caso</Text>
        </TouchableOpacity>

        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }} showsVerticalScrollIndicator={false}>
          {recientes.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recientes} contentContainerStyle={styles.recientesFila}>
              {recientes.map((r) => (
                <TouchableOpacity key={r.subtipo} accessibilityRole="button" style={styles.reciente} onPress={() => abrir(r)}>
                  <MaterialCommunityIcons name="history" size={17} color={theme.textoSecundario} />
                  <Text style={styles.recienteTexto} numberOfLines={1}>{nombreCaso(r.subtipo)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          <Animated.View style={[styles.grid, { opacity: gridAnim, transform: [{ translateY: gridAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
            {categoria.subtemas.map((s, i, lista) => (
              <TouchableOpacity
                key={s.key}
                accessibilityRole="button"
                style={[styles.card, { borderColor: paleta.bordeTarjeta }, lista.length % 2 === 1 && i === lista.length - 1 && { marginHorizontal: '26%' }]}
                activeOpacity={0.85}
                onPress={() => abrir(s, categoria.key)}
              >
                <View style={[styles.cardIlustracion, { backgroundColor: paleta.fondoIlustracion }]}>
                  <View style={[styles.cardAro, { backgroundColor: paleta.aro }]}>
                    <View style={[styles.cardCirculo, { backgroundColor: paleta.circulo, borderColor: paleta.bordeCirculo }]}>
                      <MaterialCommunityIcons name={s.icono as any} size={moderateScale(40)} color={paleta.icono} />
                    </View>
                  </View>
                </View>
                <View style={styles.cardPie}>
                  <Text style={styles.cardTitulo} numberOfLines={2}>{s.titulo}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </Animated.View>
        </ScrollView>
        </>)}
      </SafeAreaView>
      <SelectorCaso visible={buscando} onCerrar={() => setBuscando(false)} onElegir={(c) => abrir(c)} />
    </View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => StyleSheet.create({
  header: { alignItems: 'center', justifyContent: 'center', height: verticalScale(60) },
  logo: { width: scale(150), height: verticalScale(48) },
  saludo: { alignItems: 'center', marginBottom: verticalScale(14) },
  saludoTexto: { fontSize: moderateScale(21), color: theme.secundario, letterSpacing: -0.5, fontFamily: 'Outfit_700Bold' },
  saludoNombre: { color: isDark ? theme.primarioClaro : theme.primario, fontFamily: 'Outfit_900Black' },
  saludoSub: { fontSize: moderateScale(13), color: theme.textoSecundario, marginTop: 2, fontFamily: 'Outfit_500Medium' },

  porEnviar: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, marginHorizontal: scale(16), marginBottom: verticalScale(10), paddingHorizontal: 14,
    borderRadius: scale(14), borderWidth: 1, borderColor: isDark ? '#FCD34D' : '#B45309', backgroundColor: isDark ? 'rgba(252,211,77,0.07)' : '#FFFBEB',
  },
  porEnviarTexto: { flex: 1, fontSize: 14.5, fontFamily: 'Outfit_700Bold', color: theme.texto },
  urgencias: { gap: 12, paddingHorizontal: scale(16), paddingTop: 2 },
  urgencia: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: scale(20), borderWidth: 1, backgroundColor: theme.fondoTarjeta },
  urgenciaIcono: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  urgenciaTitulo: { fontSize: 18, fontFamily: 'Outfit_700Bold', color: theme.texto },
  urgenciaTexto: { fontSize: 13.5, lineHeight: 18, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 2 },

  segmento: {
    flexDirection: 'row', marginHorizontal: scale(16), padding: SEG_PAD, borderRadius: scale(18),
    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F3F5', borderWidth: 1, borderColor: theme.borde,
  },
  pastilla: {
    position: 'absolute', top: SEG_PAD, bottom: SEG_PAD, left: SEG_PAD, borderRadius: scale(14), pointerEvents: 'none',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6, paddingVertical: verticalScale(12) },

  buscador: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, marginHorizontal: scale(16), marginTop: verticalScale(10), paddingHorizontal: 14,
    borderRadius: scale(14), borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta,
  },
  buscadorTexto: { fontSize: 14.5, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  scroll: { flex: 1, marginTop: verticalScale(10) },
  recientes: { flexGrow: 0, marginBottom: verticalScale(10) },
  recientesFila: { gap: 8, paddingHorizontal: scale(16) },
  reciente: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, maxWidth: 240, paddingHorizontal: 14,
    borderRadius: 999, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta,
  },
  recienteTexto: { flexShrink: 1, fontSize: 13.5, fontFamily: 'Outfit_700Bold', color: theme.texto },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: scale(14), paddingHorizontal: scale(16), paddingTop: 2 },
  card: {
    width: '48%', borderRadius: scale(20), borderWidth: 1, backgroundColor: theme.fondoTarjeta, overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: isDark ? 0.3 : 0.06, shadowRadius: 10 },
      default: { elevation: 2 },
    }),
  },
  cardIlustracion: { aspectRatio: 1.25, alignItems: 'center', justifyContent: 'center' },
  cardAro: { width: '64%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cardCirculo: { width: '76%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  cardPie: { minHeight: verticalScale(56), paddingHorizontal: scale(8), paddingVertical: verticalScale(10), alignItems: 'center', justifyContent: 'center' },
  cardTitulo: { fontSize: moderateScale(14.5), fontFamily: 'Outfit_700Bold', color: theme.texto, textAlign: 'center' },
});
