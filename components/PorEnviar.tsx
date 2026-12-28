import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { nombreCaso } from '../constants/casos';
import { useTheme } from '../contexts/ThemeContext';
import { usePendientes } from '../hooks/usePendientes';

const hora = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

/** Lo guardado sin señal, arriba de Mis registros. */
export function PorEnviar() {
  const { theme, isDark } = useTheme();
  const { pendientes, enviando, enviarAhora, reintentar, descartar } = usePendientes();
  const [porBorrar, setPorBorrar] = useState<string | null>(null);
  if (!pendientes.length) return null;
  const ambar = isDark ? '#FCD34D' : '#B45309';
  const hayPorEnviar = pendientes.some((p) => !p.rechazo);
  const enlace = (texto: string, color: string, onPress: () => void) => (
    <TouchableOpacity accessibilityRole="button" style={styles.enlace} onPress={onPress}><Text style={[styles.enlaceTexto, { color }]}>{texto}</Text></TouchableOpacity>
  );

  return (
    <View style={[styles.caja, { borderColor: ambar, backgroundColor: isDark ? 'rgba(252,211,77,0.07)' : '#FFFBEB' }]}>
      <View style={styles.fila}>
        <MaterialCommunityIcons name="cloud-upload-outline" size={24} color={ambar} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.titulo, { color: theme.texto }]}>{pendientes.length === 1 ? '1 registro por enviar' : `${pendientes.length} registros por enviar`}</Text>
          <Text style={[styles.sub, { color: theme.textoSecundario }]}>{enviando ? 'Enviando…' : hayPorEnviar ? 'Están en tu celular. Se envían solos al volver la señal.' : 'La central no los aceptó. Revisa el motivo.'}</Text>
        </View>
        {hayPorEnviar && !enviando && enlace('Enviar ahora', isDark ? '#4ADE80' : theme.accionOscuro, enviarAhora)}
      </View>
      {pendientes.map((p) => (
        <View key={p.envioId} style={[styles.item, { borderTopColor: theme.borde }]}>
          <Text style={[styles.caso, { color: theme.texto }]} numberOfLines={1}>{nombreCaso(p.subtipo)}</Text>
          <Text style={[styles.sub, { color: theme.textoSecundario }]} numberOfLines={1}>{[hora(p.ocurridoEn ?? p.guardadoEn), p.descripcion].filter(Boolean).join(' · ')}</Text>
          {p.rechazo && (
            <>
              <Text accessibilityRole="alert" style={[styles.sub, { color: isDark ? '#FCA5A5' : '#A3162A' }]}>{p.rechazo}</Text>
              <View style={{ flexDirection: 'row', gap: 18 }}>
                {porBorrar === p.envioId ? (
                  <>
                    {enlace('Sí, borrar', theme.error, () => descartar(p.envioId))}
                    {enlace('Conservar', theme.texto, () => setPorBorrar(null))}
                  </>
                ) : (
                  <>
                    {enlace('Reintentar', isDark ? '#4ADE80' : theme.accionOscuro, () => reintentar(p.envioId))}
                    {enlace('Borrar', theme.error, () => setPorBorrar(p.envioId))}
                  </>
                )}
              </View>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { fontSize: 15.5, fontFamily: 'Outfit_700Bold' },
  sub: { fontSize: 13, lineHeight: 18, fontFamily: 'Outfit_500Medium', marginTop: 1 },
  item: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 10, paddingTop: 10 },
  caso: { fontSize: 14.5, fontFamily: 'Outfit_700Bold' },
  enlace: { minHeight: 40, justifyContent: 'center' },
  enlaceTexto: { fontSize: 14, fontFamily: 'Outfit_700Bold' },
});
