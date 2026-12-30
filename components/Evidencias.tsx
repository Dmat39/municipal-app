import { createElement, useState } from 'react';
import { Image, Linking, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useTheme } from '../contexts/ThemeContext';
import type { Archivo } from '../services/api';

/** Fotos, video y nota de voz de un registro ya enviado. */
export function Evidencias({ archivos }: { archivos: Archivo[] }) {
  const [ampliada, setAmpliada] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const fotos = archivos.filter((a) => a.tipo === 'FOTO');
  return (
    <View style={{ gap: 12 }}>
      {fotos.length > 0 && (
        <View style={styles.fotos}>
          {fotos.map((f) => <Foto key={f.id} url={f.url} sola={fotos.length === 1} onPress={() => setAmpliada(f.url)} />)}
        </View>
      )}
      {archivos.map((a) => a.tipo === 'VIDEO' ? <Video key={a.id} url={a.url} /> : a.tipo === 'AUDIO' ? <Voz key={a.id} url={a.url} /> : null)}

      <Modal visible={!!ampliada} transparent animationType="fade" onRequestClose={() => setAmpliada(null)}>
        <View style={styles.visor}>
          {ampliada && <Image source={{ uri: ampliada }} style={{ flex: 1 }} resizeMode="contain" />}
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar foto" style={[styles.cerrar, { top: insets.top + 12 }]} onPress={() => setAmpliada(null)}>
            <MaterialCommunityIcons name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

function Foto({ url, sola, onPress }: { url: string; sola: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  const [falla, setFalla] = useState(false);
  const tamano = { width: sola ? '100%' : '48%', height: sola ? 220 : 140 } as const;
  if (falla) {
    return (
      <View style={[styles.foto, styles.centro, tamano, { backgroundColor: theme.fondoGris }]}>
        <MaterialCommunityIcons name="image-off-outline" size={30} color={theme.textoSecundario} />
        <Text style={[styles.sub, { color: theme.textoSecundario }]}>No se pudo cargar</Text>
      </View>
    );
  }
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ampliar foto" activeOpacity={0.85} style={[styles.foto, tamano, { backgroundColor: theme.fondoGris }]} onPress={onPress}>
      <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" onError={() => setFalla(true)} />
    </TouchableOpacity>
  );
}

function Video({ url }: { url: string }) {
  if (Platform.OS === 'web') {
    return createElement('video', { src: url, controls: true, preload: 'metadata', playsInline: true, style: { width: '100%', maxHeight: 320, borderRadius: 14, backgroundColor: '#000' } });
  }
  // En el celular lo abre su propio reproductor
  return (
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} style={[styles.foto, styles.centro, styles.video]} onPress={() => Linking.openURL(url).catch(() => {})}>
      <MaterialCommunityIcons name="play-circle-outline" size={52} color="#FFFFFF" />
      <Text style={[styles.sub, { color: '#FFFFFF' }]}>Ver video</Text>
    </TouchableOpacity>
  );
}

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Voz({ url }: { url: string }) {
  const { theme, isDark } = useTheme();
  const player = useAudioPlayer({ uri: url });
  const estado = useAudioPlayerStatus(player);
  // Las notas grabadas en el navegador no dicen cuánto duran
  const duracion = Number.isFinite(estado.duration) && estado.duration > 0 ? ` / ${reloj(estado.duration)}` : '';
  const tocar = async () => {
    if (estado.playing) return player.pause();
    if (estado.didJustFinish || (estado.duration > 0 && estado.currentTime >= estado.duration)) await player.seekTo(0);
    player.play();
  };
  return (
    <View style={[styles.voz, { borderColor: isDark ? 'rgba(74,222,128,0.25)' : 'rgba(21,128,61,0.2)', backgroundColor: isDark ? 'rgba(22,163,74,0.08)' : '#F0F7F2' }]}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={estado.playing ? 'Pausar nota de voz' : 'Escuchar nota de voz'} style={[styles.play, { backgroundColor: theme.accion }]} onPress={tocar}>
        <MaterialCommunityIcons name={estado.playing ? 'pause' : 'play'} size={26} color="#FFFFFF" />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={[styles.vozTitulo, { color: theme.texto }]}>Nota de voz</Text>
        <Text style={[styles.sub, { color: theme.textoSecundario }]}>{reloj(estado.currentTime)}{duracion}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  foto: { borderRadius: 14, overflow: 'hidden' },
  centro: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  video: { width: '100%', height: 180, backgroundColor: '#1E293B' },
  sub: { fontSize: 13, fontFamily: 'Outfit_500Medium' },
  voz: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  play: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  vozTitulo: { fontSize: 15, fontFamily: 'Outfit_700Bold' },
  visor: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' },
  cerrar: { position: 'absolute', right: 16, width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
});
