import { useState } from 'react';
import { Aviso, Boton, Campo, PantallaCuenta } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { mensajeError } from '../services/api';
import { errorPassword } from '../utils/password';

export default function CambiarPassword() {
  const { cambiarPassword, salir } = useAuth();
  const [password, setPassword] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const guardar = async () => {
    const problema = errorPassword(password, repetida);
    if (problema) return setError(problema);
    setCargando(true);
    setError(null);
    try {
      await cambiarPassword(password);
    } catch (e) {
      setError(mensajeError(e));
      setCargando(false);
    }
  };

  return (
    <PantallaCuenta titulo="Crea tu contraseña" texto="Entraste con una contraseña temporal. Pon una nueva para continuar.">
      <Aviso texto={error} />
      <Campo etiqueta="Nueva contraseña" placeholder="Mínimo 6 caracteres" secreto value={password} onChangeText={setPassword} />
      <Campo etiqueta="Repite tu contraseña" placeholder="La misma de arriba" secreto value={repetida} onChangeText={setRepetida} returnKeyType="done" onSubmitEditing={guardar} />
      <Boton texto="Guardar y continuar" onPress={guardar} cargando={cargando} />
      <Boton texto="Salir" secundario onPress={() => salir()} />
    </PantallaCuenta>
  );
}
