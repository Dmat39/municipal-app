import React, { useRef } from 'react';
import { Animated, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';

/** Alto de la fila del logo, sin contar la barra de estado */
export const ALTO_CABECERA = 72;

/** Rombos de la municipalidad en una esquina, como en Alerta SJL. `suave`: más claros, donde llevan un título encima. */
export function Rombos({ esquina, suave }: { esquina: 'arriba' | 'abajo'; suave?: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const lado = width < 370 || height < 720 ? 140 : 180;
  return (
    <View style={[styles.rombos, { width: lado, height: lado }, suave && { opacity: 0.24 }, esquina === 'arriba' ? { left: 0, top: insets.top } : { right: 0, bottom: 0 }]}>
      <Image
        source={esquina === 'arriba' ? require('../assets/fondo_sjl_top.png') : require('../assets/fondo_sjl_bottom.png')}
        style={{ width: lado, height: lado }}
      />
    </View>
  );
}

/** Rombos de la cabecera, juntos en cada esquina como en el logo. `x` se mide desde su lado. */
const MOSAICO: { lado: 'left' | 'right'; x: number; y: number; t: number; color: string }[] = [
  { lado: 'left', x: -34, y: -36, t: 76, color: '#FFB02E' },
  { lado: 'left', x: 34, y: 30, t: 38, color: '#4FB0D0' },
  { lado: 'left', x: -24, y: 66, t: 48, color: '#9BD143' },
  { lado: 'right', x: -34, y: 74, t: 56, color: '#F5358F' },
  { lado: 'right', x: 34, y: 104, t: 20, color: '#FFB02E' },
];

/** Pantalla con cabecera: logo centrado y rombos de la municipalidad en las esquinas. */
export function PantallaPortada({ boton, abajo, children }: {
  /** Arriba a la derecha */
  boton: React.ReactNode;
  /** Espacio libre al final */
  abajo: number;
  children: React.ReactNode;
}) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  return (
    <View style={{ flex: 1, backgroundColor: theme.fondo }}>
      <Rombos esquina="abajo" />
      <Animated.ScrollView
        bounces={false}
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top, paddingBottom: abajo }}
      >
        <View style={[styles.mosaico, { height: insets.top + ALTO_CABECERA + 80 }]}>
          {MOSAICO.map(({ lado, x, y, t, color }) => (
            <View key={lado + y} style={[styles.rombo, { [lado]: x, top: insets.top + y, width: t, height: t, borderRadius: t * 0.22, backgroundColor: color }]} />
          ))}
        </View>
        <View style={styles.cabecera}>
          <Image
            accessibilityLabel="San Juan de Lurigancho, es momento de crecer"
            source={isDark ? require('../assets/logo_dark.webp') : require('../assets/logo.webp')}
            resizeMode="contain"
            style={styles.logo}
          />
          <View style={styles.boton}>{boton}</View>
        </View>
        {children}
      </Animated.ScrollView>
      {/* Al bajar, el contenido no se mezcla con la hora y la batería */}
      <Animated.View
        style={[styles.barraEstado, {
          height: insets.top, backgroundColor: theme.fondo,
          opacity: y.interpolate({ inputRange: [0, 20], outputRange: [0, 1], extrapolate: 'clamp' }),
        }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rombos: { position: 'absolute', opacity: 0.35, pointerEvents: 'none' },
  mosaico: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden', pointerEvents: 'none' },
  rombo: { position: 'absolute', opacity: 0.38, transform: [{ rotate: '45deg' }] },
  cabecera: { height: ALTO_CABECERA, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 172, height: 58 },
  boton: { position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' },
  barraEstado: { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none' },
});
