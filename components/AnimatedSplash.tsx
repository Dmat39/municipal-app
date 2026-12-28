import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Image, Dimensions } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

const { width } = Dimensions.get('window');
const DECO_SIZE = Math.round(width * 0.45);

interface Props {
  onAnimationComplete: () => void;
}

export function AnimatedSplash({ onAnimationComplete }: Props) {
  const { theme, isDark } = useTheme();
  const styles = useStyles(theme);
  
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Secuencia de entrada: Fade in + Scale up (spring)
    Animated.sequence([
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 6,
          useNativeDriver: true,
        }),
      ]),
      // Latido de espera
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.05, duration: 180, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]),
      // Pequeña pausa antes de desaparecer
      Animated.delay(150),
      // Salida
      Animated.parallel([
        Animated.timing(opacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1.2, duration: 300, useNativeDriver: true }),
      ])
    ]).start(() => {
      onAnimationComplete();
    });
  }, []);

  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/fondo_sjl_top.png')}
        style={[styles.decoTop, { width: DECO_SIZE, height: DECO_SIZE }]}
        resizeMode="contain"
      />
      <Image
        source={require('../assets/fondo_sjl_bottom.png')}
        style={[styles.decoBottom, { width: DECO_SIZE, height: DECO_SIZE }]}
        resizeMode="contain"
      />
      <Animated.View style={{ opacity: opacityAnim, transform: [{ scale: scaleAnim }], alignItems: 'center' }}>
        <Image source={isDark ? require('../assets/logo_dark.webp') : require('../assets/logo.webp')} style={styles.logo} resizeMode="contain" />
        <Animated.Text style={styles.titulo}>SJL Municipal</Animated.Text>
        <Animated.Text style={styles.subtitulo}>Municipalidad de San Juan de Lurigancho</Animated.Text>
      </Animated.View>
    </View>
  );
}

const useStyles = (theme: any) => StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  decoTop: { position: 'absolute', top: 0, left: 0, opacity: 0.8 },
  decoBottom: { position: 'absolute', bottom: 0, right: 0, opacity: 0.8 },
  logo: { width: 280, height: 90, marginBottom: 24 },
  titulo: {
    fontSize: 22,
    color: theme.secundario,
    fontFamily: 'Outfit_900Black',
    letterSpacing: 0.5,
  },
  subtitulo: {
    fontSize: 14,
    color: theme.textoSecundario,
    marginTop: 8,
    fontFamily: 'Outfit_500Medium',
  },
});
