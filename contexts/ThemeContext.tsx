import React, { createContext, useState, useEffect, useContext } from 'react';
import { useColorScheme, LayoutAnimation, Appearance } from 'react-native';
import { LightColors, DarkColors, ThemeColorsType } from '../constants/colors';
import { guardarPreferencia, obtenerPreferencia } from '../services/storage';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextProps {
  theme: ThemeColorsType;
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
}

export const ThemeContext = createContext<ThemeContextProps>({} as ThemeContextProps);

const getSystemScheme = (): 'light' | 'dark' =>
  Appearance.getColorScheme() ?? 'light';

export function ThemeProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const hookScheme = useColorScheme();
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(
    hookScheme ?? getSystemScheme()
  );
  const [mode, setModeState] = useState<ThemeMode>('system');

  // Escuchar cambios del sistema operativo
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemTheme(colorScheme ?? 'light');
    });
    return () => sub.remove();
  }, []);

  // Sincronizar si useColorScheme funciona en el dispositivo
  useEffect(() => {
    if (hookScheme != null) setSystemTheme(hookScheme);
  }, [hookScheme]);

  // Cargar preferencia guardada (solo light/dark manuales)
  useEffect(() => {
    obtenerPreferencia('themeMode').then(savedMode => {
      if (savedMode === 'light' || savedMode === 'dark') {
        setModeState(savedMode as ThemeMode);
      }
      // Si era 'system' o null, se queda en 'system' por defecto
    });
  }, []);

  const setMode = (newMode: ThemeMode) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setModeState(newMode);
    if (newMode === 'system') {
      guardarPreferencia('themeMode', '');
    } else {
      guardarPreferencia('themeMode', newMode);
    }
  };

  const toggleTheme = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (mode === 'system') {
      // Saltar al opuesto de lo que se ve ahora — evita el doble toque
      setMode(isDark ? 'light' : 'dark');
    } else if (mode === 'dark') {
      setMode('light');
    } else {
      setMode('system');
    }
  };

  const activeThemeStr = mode === 'system' ? systemTheme : mode;
  const isDark = activeThemeStr === 'dark';
  const theme = isDark ? DarkColors : LightColors;

  return (
    <ThemeContext.Provider value={{ theme, mode, toggleTheme, setMode, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
