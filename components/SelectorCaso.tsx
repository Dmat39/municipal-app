import React, { useEffect, useMemo, useState } from 'react';
import { Modal, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { legible, SIN_CLASIFICAR } from '../constants/casos';
import { apiCatalogo, mensajeError, TipoCaso } from '../services/api';
import type { Caso } from '../services/storage';
import { EstadoPantalla } from './Pantalla';

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Catálogo oficial con buscador. Elegir el subtipo ya define el tipo. */
export function SelectorCaso({ visible, onElegir, onCerrar }: {
  visible: boolean;
  onElegir: (caso: Caso) => void;
  onCerrar: () => void;
}) {
  const { theme, isDark } = useTheme();
  const verde = isDark ? '#4ADE80' : theme.accionOscuro;
  const [catalogo, setCatalogo] = useState<TipoCaso[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const cargar = () => {
    setError(null);
    apiCatalogo().then(setCatalogo, (e) => setError(mensajeError(e)));
  };
  useEffect(() => { if (visible && !catalogo) cargar(); }, [visible]);

  const secciones = useMemo(() => {
    const palabras = sinTildes(busqueda).split(/\s+/).filter(Boolean);
    return (catalogo ?? [])
      .map((c) => ({
        title: c.tipo,
        data: c.subtipos.filter((s) => {
          const texto = sinTildes(`${c.tipo} ${s}`);
          return palabras.every((p) => texto.includes(p));
        }),
      }))
      .filter((s) => s.data.length);
  }, [catalogo, busqueda]);

  const elegir = (c: Caso) => { setBusqueda(''); onElegir(c); };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCerrar}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.fondo }}>
        <View style={[styles.barra, { borderBottomColor: theme.borde }]}>
          <TouchableOpacity onPress={onCerrar} hitSlop={10} accessibilityLabel="Volver">
            <MaterialCommunityIcons name="arrow-left" size={26} color={theme.texto} />
          </TouchableOpacity>
          <TextInput
            style={[styles.buscador, { color: theme.texto, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F1F3F5' }]}
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar: robo, ruidos, poste…"
            placeholderTextColor={theme.textoSecundario}
          />
        </View>
        <TouchableOpacity style={[styles.fila, styles.nose, { borderBottomColor: theme.borde, backgroundColor: isDark ? 'rgba(22,163,74,0.08)' : '#F0F7F2' }]} onPress={() => elegir(SIN_CLASIFICAR)}>
          <MaterialCommunityIcons name="help-circle-outline" size={24} color={verde} />
          <Text style={[styles.subtipo, { color: verde, fontFamily: 'Outfit_700Bold' }]}>No estoy seguro, que lo clasifique la central</Text>
        </TouchableOpacity>
        {error ? (
          <EstadoPantalla tipo="error" icono="wifi-off" titulo="No se pudo cargar la lista" texto={error} accion={{ texto: 'Reintentar', icono: 'refresh', onPress: cargar }} />
        ) : (
          <SectionList
            sections={secciones}
            keyExtractor={(s, i) => `${i}-${s}`}
            keyboardShouldPersistTaps="handled"
            stickySectionHeadersEnabled
            ListEmptyComponent={<Text style={[styles.vacio, { color: theme.textoSecundario }]}>{catalogo ? 'Ningún caso coincide con tu búsqueda' : 'Cargando lista…'}</Text>}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.tipo, { color: verde, backgroundColor: theme.fondo }]}>{legible(section.title)}</Text>
            )}
            renderItem={({ item, section }) => (
              <TouchableOpacity style={[styles.fila, { borderBottomColor: theme.borde }]} onPress={() => elegir({ tipo: section.title, subtipo: item })}>
                <Text style={[styles.subtipo, { color: theme.texto }]}>{legible(item)}</Text>
              </TouchableOpacity>
            )}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  buscador: { flex: 1, minWidth: 0, height: 46, borderRadius: 14, paddingHorizontal: 14, fontSize: 15.5, fontFamily: 'Outfit_500Medium' },
  tipo: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, fontSize: 13, fontFamily: 'Outfit_700Bold' },
  fila: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  nose: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subtipo: { flexShrink: 1, fontSize: 15.5, fontFamily: 'Outfit_500Medium', lineHeight: 21 },
  vacio: { textAlign: 'center', marginTop: 40, fontSize: 15, fontFamily: 'Outfit_500Medium' },
});
