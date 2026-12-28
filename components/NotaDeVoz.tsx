import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Platform } from 'react-native';
import { avisar } from '../utils/avisar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../contexts/ThemeContext';
import { ThemeColorsType } from '../constants/colors';
import type { Adjunto } from '../services/api';

// expo-audio es un módulo nativo: si la app instalada aún no lo incluye
// (development build antigua), no debe romper la pantalla.
let Audio: typeof import('expo-audio') | null = null;
try {
  Audio = require('expo-audio');
} catch {
  Audio = null;
}

const MAX_MS = 30_000;

interface Props {
  audio: Adjunto | null;
  onChange: (audio: Adjunto | null) => void;
}

export function NotaDeVoz(props: Props) {
  if (!Audio) return <NoDisponible />;
  return <Grabadora {...props} />;
}

const formatear = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
};

function Grabadora({ audio, onChange }: Props) {
  const A = Audio!;
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);

  const recorder = A.useAudioRecorder(A.RecordingPresets.HIGH_QUALITY);
  const recState = A.useAudioRecorderState(recorder, 200);
  const player = A.useAudioPlayer(null);
  const playState = A.useAudioPlayerStatus(player);
  const [duracion, setDuracion] = useState(0);

  // Punto rojo parpadeante mientras graba
  const parpadeo = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!recState.isRecording) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(parpadeo, { toValue: 0.2, duration: 500, useNativeDriver: true }),
        Animated.timing(parpadeo, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [recState.isRecording]);

  // Corte automático a los 30 segundos
  useEffect(() => {
    if (recState.isRecording && recState.durationMillis >= MAX_MS) detener();
  }, [recState.durationMillis, recState.isRecording]);

  const iniciar = async () => {
    try {
      const permiso = await A.requestRecordingPermissionsAsync();
      if (!permiso.granted) {
        avisar('Micrófono desactivado', 'Activa el permiso del micrófono en la configuración de tu celular para grabar notas de voz.');
        return;
      }
      if (Platform.OS !== 'web') {
        await A.setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      }
      await recorder.prepareToRecordAsync();
      recorder.record();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      avisar('Error', 'No se pudo iniciar la grabación. Intenta nuevamente.');
    }
  };

  const detener = async () => {
    try {
      const ms = recState.durationMillis;
      await recorder.stop();
      if (Platform.OS !== 'web') {
        await A.setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (recorder.uri) {
        setDuracion(Math.min(ms, MAX_MS));
        player.replace({ uri: recorder.uri });
        // En web el navegador graba en webm y entrega una URL blob: (sin extensión)
        const ext = recorder.uri.startsWith('blob:') || recorder.uri.startsWith('data:')
          ? 'webm'
          : (recorder.uri.split('.').pop() || 'm4a').toLowerCase();
        onChange({ uri: recorder.uri, name: `nota-voz.${ext}`, type: ext === 'm4a' ? 'audio/m4a' : `audio/${ext}` });
      }
    } catch {
      avisar('Error', 'No se pudo guardar la grabación.');
    }
  };

  const reproducir = () => {
    if (playState.playing) {
      player.pause();
    } else {
      if (playState.didJustFinish || (playState.duration > 0 && playState.currentTime >= playState.duration)) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  const eliminar = () => {
    player.pause();
    setDuracion(0);
    onChange(null);
  };

  // ── Grabando ──
  if (recState.isRecording) {
    const progreso = Math.min(recState.durationMillis / MAX_MS, 1);
    return (
      <View style={[styles.caja, styles.cajaGrabando]}>
        <View style={styles.filaGrabando}>
          <Animated.View style={[styles.puntoRojo, { opacity: parpadeo }]} />
          <Text style={styles.tiempo}>{formatear(recState.durationMillis)}</Text>
          <Text style={styles.tiempoMax}> / 0:30</Text>
        </View>
        <View style={styles.barra}>
          <View style={[styles.barraLlena, { width: `${progreso * 100}%` }]} />
        </View>
        <TouchableOpacity style={styles.btnDetener} activeOpacity={0.85} onPress={detener}>
          <MaterialCommunityIcons name="stop" size={22} color="#FFFFFF" />
          <Text style={styles.btnDetenerTexto}>Detener</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Grabación lista ──
  if (audio) {
    return (
      <View style={styles.grabado}>
        <TouchableOpacity style={styles.btnPlay} activeOpacity={0.8} onPress={reproducir}>
          <MaterialCommunityIcons name={playState.playing ? 'pause' : 'play'} size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.grabadoTitulo}>Nota de voz</Text>
          <Text style={styles.grabadoSub}>
            {playState.playing ? `${formatear(playState.currentTime * 1000)} / ` : ''}{formatear(duracion)}
          </Text>
        </View>
        <TouchableOpacity style={styles.btnEliminar} activeOpacity={0.7} onPress={eliminar}>
          <MaterialCommunityIcons name="trash-can-outline" size={22} color={theme.error} />
        </TouchableOpacity>
      </View>
    );
  }

  // ── Vacío ──
  return (
    <TouchableOpacity style={styles.caja} activeOpacity={0.8} onPress={iniciar}>
      <MaterialCommunityIcons name="microphone-outline" size={36} color={theme.textoSecundario} />
      <Text style={styles.cajaTitulo}>Grabar nota de voz</Text>
      <Text style={styles.cajaSub}>Máximo 30 segundos</Text>
    </TouchableOpacity>
  );
}

function NoDisponible() {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme, isDark);
  return (
    <View style={[styles.caja, { borderStyle: 'solid', opacity: 0.7 }]}>
      <MaterialCommunityIcons name="microphone-off" size={32} color={theme.textoSecundario} />
      <Text style={styles.cajaTitulo}>No disponible</Text>
      <Text style={styles.cajaSub}>Actualiza la app para grabar notas de voz</Text>
    </View>
  );
}

const useStyles = (theme: ThemeColorsType, isDark: boolean) => StyleSheet.create({
  caja: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 26,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: isDark ? 'rgba(96,165,250,0.3)' : 'rgba(0,56,118,0.3)',
    backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#FAFBFD',
  },
  cajaGrabando: {
    borderStyle: 'solid',
    borderColor: theme.primario,
    backgroundColor: isDark ? 'rgba(200,16,46,0.08)' : '#FFF5F6',
  },
  cajaTitulo: { marginTop: 8, fontSize: 16, fontFamily: 'Outfit_500Medium', color: theme.texto },
  cajaSub: { marginTop: 3, fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, textAlign: 'center' },

  filaGrabando: { flexDirection: 'row', alignItems: 'center' },
  puntoRojo: { width: 12, height: 12, borderRadius: 6, backgroundColor: theme.primario, marginRight: 10 },
  tiempo: { fontSize: 26, fontFamily: 'Outfit_700Bold', color: theme.texto },
  tiempoMax: { fontSize: 16, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario },
  barra: {
    width: '100%', height: 6, borderRadius: 3, marginVertical: 14,
    backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.07)', overflow: 'hidden',
  },
  barraLlena: { height: '100%', backgroundColor: theme.primario, borderRadius: 3 },
  btnDetener: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: theme.primario, paddingVertical: 10, paddingHorizontal: 22, borderRadius: 14,
  },
  btnDetenerTexto: { color: '#FFFFFF', fontSize: 15, fontFamily: 'Outfit_700Bold' },

  grabado: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 12, borderRadius: 16, borderWidth: 1,
    borderColor: isDark ? 'rgba(96,165,250,0.25)' : 'rgba(0,56,118,0.2)',
    backgroundColor: isDark ? 'rgba(59,130,246,0.08)' : '#EEF5FC',
  },
  btnPlay: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: theme.accion, alignItems: 'center', justifyContent: 'center',
  },
  grabadoTitulo: { fontSize: 15, fontFamily: 'Outfit_700Bold', color: theme.texto },
  grabadoSub: { fontSize: 13, fontFamily: 'Outfit_500Medium', color: theme.textoSecundario, marginTop: 2 },
  btnEliminar: { padding: 8 },
});
