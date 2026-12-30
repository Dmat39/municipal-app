import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { NotaDeVoz } from '../components/NotaDeVoz';
import { Aviso, Boton, Seccion } from '../components/ui';
import { esSinClasificar, nombreCaso, SIN_CLASIFICAR, URGENCIAS } from '../constants/casos';
import { CATEGORIAS, colorCategoria, tarjetaDe } from '../constants/categorias';
import { ThemeColorsType } from '../constants/colors';
import { useTheme } from '../contexts/ThemeContext';
import { useLocation } from '../hooks/useLocation';
import { usePendientes } from '../hooks/usePendientes';
import { Adjunto, apiRegistrar, mensajeError, NuevoRegistro, sinSenal, Urgencia } from '../services/api';
import { Caso, recordarCaso } from '../services/storage';
import { avisar } from '../utils/avisar';
import { volver } from '../utils/volver';
import { reducirFoto } from '../utils/reducirFoto';

// Los mismos límites que aplica el backend
const MAX_FOTOS = 4;
const MAX_VIDEO_SEG = 10;
const MIN_NOTA = 10;
const MAX_NOTA = 300;
const HACE_MIN = [0, 15, 30, 60, 120, 240, 480];
/** Si vuelve a la app después de este tiempo sin haber llenado nada, se ubica de nuevo */
const UBICACION_VIEJA_MS = 60_000;

interface Evidencia extends Adjunto { esVideo: boolean }

const nuevoId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : (n % 4) + 8).toString(16);
  });

const textoHace = (m: number) => (m === 0 ? 'Ahora' : m < 60 ? `Hace ${m} min` : `Hace ${m / 60} h`);

async function direccionDe(lat: number, lng: number): Promise<string> {
  try {
    const limite = new Promise<null>((r) => setTimeout(() => r(null), 4000));
    const a = (await Promise.race([Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }), limite]))?.[0];
    const calle = a?.street ? [a.street, a.streetNumber].filter(Boolean).join(' ') : a?.name;
    return [calle, a?.district ?? a?.city ?? a?.subregion].filter(Boolean).join(', ');
  } catch {
    return ''; // es solo referencial
  }
}

/** Solo la ubicación es obligatoria. Lo demás lo completa o corrige el validador. */
export default function Registrar() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  const insets = useSafeAreaInsets();
  const p = useLocalSearchParams<{ tipo?: string; subtipo?: string; urgencia?: Urgencia }>();
  const caso: Caso = p.tipo && p.subtipo ? { tipo: p.tipo, subtipo: p.subtipo } : SIN_CLASIFICAR;
  const { coordenadas, cargando: buscandoUbicacion, obtenerUbicacion } = useLocation();
  const [masDetalles, setMasDetalles] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<'enviado' | 'guardado' | null>(null);
  const { guardar } = usePendientes();
  const [error, setError] = useState<string | null>(null);

  const [urgencia, setUrgencia] = useState<Urgencia>(URGENCIAS.some((u) => u.key === p.urgencia) ? p.urgencia! : 'incidente');
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [nota, setNota] = useState('');
  const [audio, setAudio] = useState<Adjunto | null>(null);
  const [haceMin, setHaceMin] = useState(0);
  const [direccion, setDireccion] = useState('');
  const envioId = useRef(nuevoId());
  const ubicadoEn = useRef(0);
  const ocupado = useRef(false);

  const ubicar = useCallback(async () => {
    setDireccion('');
    const c = await obtenerUbicacion();
    if (!c) return;
    ubicadoEn.current = Date.now();
    const texto = await direccionDe(c.lat, c.lng);
    if (texto) setDireccion((actual) => actual || texto);
  }, [obtenerUbicacion]);

  useEffect(() => { ubicar(); }, [ubicar]);

  const vacio = !evidencias.length && !nota && !audio;
  useEffect(() => {
    if (!vacio) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && Date.now() - ubicadoEn.current > UBICACION_VIEJA_MS) ubicar();
    });
    return () => sub.remove();
  }, [vacio, ubicar]);

  const faltaContexto = esSinClasificar(caso) && !evidencias.length && !audio && nota.trim().length < MIN_NOTA;
  const falta = faltaContexto ? 'Agrega una foto, un audio o escribe qué pasó'
    : buscandoUbicacion ? 'Obteniendo tu ubicación…'
    : !coordenadas ? 'Activa el GPS para saber dónde es' : null;

  const hayVideo = evidencias.some((e) => e.esVideo);
  const caben = hayVideo ? 0 : MAX_FOTOS - evidencias.length;

  const agregar = async (assets: ImagePicker.ImagePickerAsset[]) => {
    const nuevas: Evidencia[] = [];
    for (const a of assets) {
      const esVideo = a.type === 'video';
      if (esVideo && (a.duration ?? 0) > (MAX_VIDEO_SEG + 0.5) * 1000) {
        avisar('Video muy largo', `Puede durar hasta ${MAX_VIDEO_SEG} segundos.`);
        continue;
      }
      const reducida = esVideo ? null : await reducirFoto(a);
      const ext = (a.fileName?.split('.').pop() || (esVideo ? 'mp4' : 'jpg')).toLowerCase();
      nuevas.push(reducida
        ? { uri: reducida, name: `evidencia-${Date.now()}-${nuevas.length}.jpg`, type: 'image/jpeg', esVideo }
        : { uri: a.uri, name: a.fileName || `evidencia-${Date.now()}.${ext}`, type: a.mimeType || (esVideo ? 'video/mp4' : 'image/jpeg'), esVideo });
    }
    if (!nuevas.length) return;
    const video = nuevas.find((n) => n.esVideo);
    if (video && (evidencias.length || nuevas.length > 1)) avisar('Solo el video', `Puedes adjuntar ${MAX_FOTOS} fotos o 1 video, no ambos.`);
    setEvidencias((previas) => (video ? [video] : [...previas, ...nuevas].slice(0, MAX_FOTOS)));
  };

  const camara = async (medio: 'images' | 'videos') => {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      return avisar('Cámara desactivada', 'Da permiso a la cámara en los ajustes del celular.');
    }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: [medio], quality: 0.6, videoMaxDuration: MAX_VIDEO_SEG });
    if (!r.canceled) agregar(r.assets);
  };
  const galeria = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: evidencias.length ? ['images'] : ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: caben, quality: 0.6,
    });
    if (!r.canceled) agregar(r.assets);
  };

  const enviar = async () => {
    if (falta || !coordenadas || ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setError(null);
    const registro: NuevoRegistro = {
      envioId: envioId.current,
      categoria: urgencia,
      ...caso,
      descripcion: nota.trim(),
      ...coordenadas,
      direccionAprox: direccion.trim() || undefined,
      ocurridoEn: haceMin ? new Date(Date.now() - haceMin * 60_000).toISOString() : undefined,
      evidencias: evidencias.map(({ esVideo, ...a }) => a),
      audio,
    };
    try {
      let quedo: typeof resultado = 'enviado';
      try {
        await apiRegistrar(registro);
      } catch (e) {
        if (!sinSenal(e)) throw e;
        await guardar(registro);
        quedo = 'guardado';
      }
      if (!esSinClasificar(caso)) recordarCaso(caso).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setResultado(quedo);
    } catch (e) {
      // Se conserva todo lo llenado y el mismo envioId: reintentar no lo duplica
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError(`${mensajeError(e)}\nTu registro sigue aquí: toca Enviar otra vez.`);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  };

  const paleta = colorCategoria(urgencia, isDark);
  const chip = (activo: boolean, color: string) => [styles.chip, activo && { borderColor: color, backgroundColor: color }];
  const chipTexto = (activo: boolean) => [styles.chipTexto, activo && { color: '#FFFFFF' }];
  const opciones = [
    ...(Platform.OS === 'web' ? [] : [['camera', 'Foto', () => camara('images')] as const]),
    ...(Platform.OS === 'web' || evidencias.length ? [] : [['video', 'Video', () => camara('videos')] as const]),
    ['image-plus', Platform.OS === 'web' ? 'Agregar foto o video' : 'Galería', galeria] as const,
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.fondo }}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityLabel="Volver" style={{ padding: 2 }} onPress={volver} hitSlop={10}>
            <MaterialCommunityIcons name="arrow-left" size={26} color={theme.texto} />
          </TouchableOpacity>
          <View style={[styles.headerIcono, { backgroundColor: paleta.tinte }]}>
            <MaterialCommunityIcons name={(tarjetaDe(caso.subtipo)?.subtema.icono ?? 'clipboard-text-outline') as any} size={24} color={paleta.icono} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitulo} numberOfLines={2}>{nombreCaso(caso.subtipo)}</Text>
            <Text style={styles.headerSub}>{CATEGORIAS.find((c) => c.key === urgencia)!.titulo}</Text>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.fila}>
            {URGENCIAS.map((u) => (
              <TouchableOpacity
                key={u.key}
                accessibilityRole="button"
                accessibilityState={{ selected: urgencia === u.key }}
                style={[chip(urgencia === u.key, colorCategoria(u.key, isDark).solido), styles.urgencia]}
                onPress={() => setUrgencia(u.key)}
              >
                <Text style={chipTexto(urgencia === u.key)}>{u.texto}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Seccion icono="map-marker-outline" titulo="Ubicación">
            <View style={styles.ubicacion}>
              <View style={[styles.ubicacionIcono, !buscandoUbicacion && !coordenadas && { backgroundColor: isDark ? 'rgba(220,53,69,0.15)' : '#FDECEE' }]}>
                {buscandoUbicacion
                  ? <ActivityIndicator color={theme.accion} />
                  : <MaterialCommunityIcons name={coordenadas ? 'check-circle-outline' : 'map-marker-off-outline'} size={26} color={coordenadas ? theme.accion : theme.error} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.ubicacionTitulo, !buscandoUbicacion && { color: coordenadas ? theme.accion : theme.error }]}>
                  {buscandoUbicacion ? 'Obteniendo ubicación…' : coordenadas ? 'Ubicación obtenida' : 'Sin ubicación'}
                </Text>
                {!buscandoUbicacion && (
                  <Text style={styles.ubicacionSub} numberOfLines={2}>
                    {coordenadas ? direccion || `${coordenadas.lat.toFixed(5)}, ${coordenadas.lng.toFixed(5)}` : 'Activa el GPS y toca Actualizar'}
                  </Text>
                )}
              </View>
              {!buscandoUbicacion && (
                <TouchableOpacity accessibilityRole="button" style={styles.actualizar} onPress={ubicar}>
                  <Text style={styles.actualizarTexto}>Actualizar</Text>
                </TouchableOpacity>
              )}
            </View>
          </Seccion>

          <Seccion icono="camera-outline" titulo="Evidencia visual" opcional>
            {evidencias.length > 0 && (
              <View style={styles.miniaturas}>
                {evidencias.map((e) => (
                  <View key={e.uri}>
                    {e.esVideo
                      ? <View style={[styles.miniatura, styles.video]}><MaterialCommunityIcons name="play-circle-outline" size={40} color="#FFFFFF" /></View>
                      : <Image source={{ uri: e.uri }} style={styles.miniatura} />}
                    <TouchableOpacity accessibilityLabel="Quitar" hitSlop={8} style={styles.quitar} onPress={() => setEvidencias((l) => l.filter((x) => x !== e))}>
                      <MaterialCommunityIcons name="close" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            {caben > 0 && (
              <View style={styles.fila}>
                {opciones.map(([icono, texto, accion]) => (
                  <TouchableOpacity key={texto} accessibilityRole="button" style={styles.caja} activeOpacity={0.8} onPress={accion}>
                    <MaterialCommunityIcons name={icono} size={32} color={theme.textoSecundario} />
                    <Text style={styles.cajaTexto}>{texto}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {!evidencias.length && <Text style={styles.cajaSub}>Máx. {MAX_FOTOS} fotos o 1 video ({MAX_VIDEO_SEG} seg)</Text>}
          </Seccion>

          <Seccion icono="pencil-outline" titulo="Descripción" opcional>
            <TextInput
              style={styles.input}
              value={nota}
              onChangeText={setNota}
              placeholder="Escribe algo que ayude a la central"
              placeholderTextColor={theme.textoSecundario}
              multiline
              maxLength={MAX_NOTA}
              textAlignVertical="top"
            />
          </Seccion>

          <Seccion icono="microphone-outline" titulo="Nota de voz" opcional>
            <NotaDeVoz audio={audio} onChange={setAudio} />
          </Seccion>

          <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: masDetalles }} style={styles.mas} onPress={() => setMasDetalles((v) => !v)}>
            <Text style={styles.masTexto}>Cambiar hora o dirección</Text>
            <MaterialCommunityIcons name={masDetalles ? 'chevron-up' : 'chevron-down'} size={22} color={isDark ? '#4ADE80' : theme.accionOscuro} />
          </TouchableOpacity>
          {masDetalles && (
            <>
              <Seccion icono="clock-outline" titulo="¿Cuándo ocurrió?">
                <View style={styles.chips}>
                  {HACE_MIN.map((m) => (
                    <TouchableOpacity key={m} accessibilityRole="button" accessibilityState={{ selected: haceMin === m }} style={chip(haceMin === m, theme.accionOscuro)} onPress={() => setHaceMin(m)}>
                      <Text style={chipTexto(haceMin === m)}>{textoHace(m)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Seccion>
              <Seccion icono="map-search-outline" titulo="Dirección o referencia">
                <TextInput
                  style={[styles.input, { minHeight: 50 }]}
                  value={direccion}
                  onChangeText={setDireccion}
                  placeholder="Corrige o completa la dirección"
                  placeholderTextColor={theme.textoSecundario}
                  maxLength={300}
                />
              </Seccion>
            </>
          )}
        </ScrollView>

        {/* Siempre a la vista: no hay que bajar para enviar */}
        <View style={[styles.pie, { paddingBottom: insets.bottom + 12 }]}>
          <Aviso texto={error} />
          {falta && <Text style={styles.falta}>{falta}</Text>}
          <Boton texto="Enviar registro" icono="send" onPress={enviar} cargando={enviando} deshabilitado={!!falta} />
        </View>
      </KeyboardAvoidingView>

      <Modal visible={!!resultado} transparent animationType="fade" onRequestClose={volver}>
        <View style={styles.velo}>
          <View style={styles.exito}>
            <View style={[styles.exitoIcono, resultado === 'guardado' && { backgroundColor: '#B45309' }]}>
              <MaterialCommunityIcons name={resultado === 'guardado' ? 'cloud-upload-outline' : 'check-bold'} size={34} color="#FFFFFF" />
            </View>
            <Text style={styles.exitoTitulo}>{resultado === 'guardado' ? 'Guardado sin señal' : '¡Registro enviado!'}</Text>
            <Text style={styles.exitoTexto}>
              {resultado === 'guardado'
                ? 'Está en tu celular y todavía no llega a la central. Se enviará solo cuando vuelva la señal y abras la app.'
                : 'La central ya lo tiene para validarlo. Verás su código en Mis registros.'}
            </Text>
            <View style={{ alignSelf: 'stretch', gap: 10 }}>
              <Boton texto="Volver al inicio" onPress={volver} />
              <Boton texto="Ver mis registros" secundario onPress={() => router.dismissTo('/registros')} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => {
  const punteado = isDark ? 'rgba(74,222,128,0.3)' : 'rgba(21,128,61,0.3)';
  const suave = isDark ? 'rgba(255,255,255,0.03)' : '#FAFBFA';
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.borde },
    headerIcono: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    headerTitulo: { fontSize: 19, lineHeight: 24, fontFamily: 'Outfit_700Bold', color: theme.texto },
    headerSub: { fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 1 },
    scroll: { padding: 16, gap: 14 },
    fila: { flexDirection: 'row', gap: 8 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: theme.borde, backgroundColor: theme.fondoTarjeta },
    chipTexto: { fontSize: 14.5, fontFamily: 'Outfit_700Bold', color: theme.texto },
    urgencia: { flex: 1, paddingHorizontal: 4, alignItems: 'center' },

    ubicacion: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    ubicacionIcono: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: isDark ? 'rgba(22,163,74,0.15)' : '#E8F5EC' },
    ubicacionTitulo: { fontSize: 16, fontFamily: 'Outfit_700Bold', color: theme.texto },
    ubicacionSub: { fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 2 },
    actualizar: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: theme.borde },
    actualizarTexto: { fontSize: 13, fontFamily: 'Outfit_700Bold', color: theme.texto },

    miniaturas: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
    miniatura: { width: 96, height: 96, borderRadius: 14 },
    video: { backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center' },
    quitar: {
      position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.primario, borderWidth: 2, borderColor: theme.fondoTarjeta,
    },
    caja: {
      flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 16,
      borderWidth: 1.5, borderStyle: 'dashed', borderColor: punteado, backgroundColor: suave,
    },
    cajaTexto: { marginTop: 6, fontSize: 15, fontFamily: 'Outfit_500Medium', color: theme.texto },
    cajaSub: { marginTop: 8, fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, textAlign: 'center' },
    input: { minHeight: 80, borderRadius: 14, borderWidth: 1, borderColor: theme.borde, backgroundColor: suave, padding: 14, fontSize: 15, fontFamily: 'Outfit_500Medium', color: theme.texto },
    mas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44 },
    masTexto: { fontSize: 14.5, fontFamily: 'Outfit_700Bold', color: isDark ? '#4ADE80' : theme.accionOscuro },

    pie: { paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: theme.borde, backgroundColor: theme.fondo },
    falta: { textAlign: 'center', fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
    velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
    exito: { width: '85%', maxWidth: 420, borderRadius: 28, padding: 28, alignItems: 'center', backgroundColor: theme.fondoTarjeta, elevation: 10 },
    exitoIcono: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 20, backgroundColor: theme.accion },
    exitoTitulo: { fontSize: 22, fontFamily: 'Outfit_900Black', color: theme.secundario, marginBottom: 10, textAlign: 'center' },
    exitoTexto: { fontSize: 15, lineHeight: 22, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, textAlign: 'center', marginBottom: 22 },
  });
};
