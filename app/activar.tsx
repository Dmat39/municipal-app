import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Aviso, Boton, Campo, PantallaCuenta } from '../components/ui';
import { CENTRAL_TELEFONO } from '../constants/config';
import { useAuth } from '../hooks/useAuth';
import { apiCambiarCorreo, apiConsultarCorreo, apiEnviarCodigo, CorreoRegistrado, mensajeError } from '../services/api';
import { errorPassword } from '../utils/password';
import { volver } from '../utils/volver';

/** dni → correo (confirma adónde llegará) → codigo; o correo → nuevo → espera, si ese correo ya no es suyo. */
type Paso = 'dni' | 'correo' | 'nuevo' | 'espera' | 'codigo';

const REVISAR_CORREO_MS = 15_000;

/** ABCD-2345: la raya sale sola al escribir la quinta letra, y así también se puede borrar. */
const conRaya = (texto: string) => {
  const c = texto.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
};

export default function Activar() {
  const { activar } = useAuth();
  const [paso, setPaso] = useState<Paso>('dni');
  const [dni, setDni] = useState('');
  const [registrado, setRegistrado] = useState<CorreoRegistrado | null>(null);
  const [nuevo, setNuevo] = useState('');
  const [porAprobar, setPorAprobar] = useState('');
  const [enviado, setEnviado] = useState<{ destino: string; minutos: number } | null>(null);
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState<'correo' | 'activar' | null>(null);

  // Mientras ve su correo, y al volver a la app: si lo cambiaron en Gestionate, aparece solo
  useEffect(() => {
    if (paso !== 'correo') return;
    let vigente = true;
    const revisar = () => {
      if (AppState.currentState !== 'active') return;
      apiConsultarCorreo(dni).then((r) => { if (vigente) setRegistrado(r); }, () => {}); // sin señal se queda el que ya ve
    };
    const reloj = setInterval(revisar, REVISAR_CORREO_MS);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') revisar(); });
    return () => { vigente = false; clearInterval(reloj); sub.remove(); };
  }, [paso, dni]);

  const ir = (p: Paso) => {
    setError(null);
    setPaso(p);
  };

  const conDni = () => {
    setError(dni.length === 8 ? null : 'Ingresa los 8 dígitos de tu DNI.');
    return dni.length === 8;
  };

  const intentar = async (accion: () => Promise<void>) => {
    if (cargando) return;
    setCargando('correo');
    setError(null);
    try {
      await accion();
    } catch (e) {
      setError(mensajeError(e));
    }
    setCargando(null);
  };

  const consultar = () => {
    if (!conDni()) return;
    intentar(async () => {
      setRegistrado(await apiConsultarCorreo(dni));
      setPaso('correo');
    });
  };

  const pedirCodigo = () => intentar(async () => {
    setEnviado(await apiEnviarCodigo(dni));
    setCodigo('');
    setPaso('codigo');
  });

  const pedirCambio = () => {
    if (!/^\S+@\S+\.\S{2,}$/.test(nuevo.trim())) return setError('Escribe tu correo completo, por ejemplo nombre@gmail.com.');
    intentar(async () => {
      setPorAprobar((await apiCambiarCorreo(dni, nuevo.trim())).correo);
      setPaso('espera');
    });
  };

  const enviar = async () => {
    if (codigo.length !== 9) return setError('El código tiene 8 letras y números, por ejemplo ABCD-2345.');
    const problema = errorPassword(password, repetida);
    if (problema) return setError(problema);
    setCargando('activar');
    setError(null);
    try {
      await activar(dni, codigo, password);
    } catch (e) {
      setError(mensajeError(e));
      setCargando(null);
    }
  };

  if (paso === 'dni') {
    return (
      <PantallaCuenta titulo="Crea o recupera tu cuenta" texto="Escribe tu DNI y te diremos a qué correo te llegará el código.">
        <Aviso texto={error} />
        <Campo etiqueta="DNI" placeholder="8 dígitos" value={dni} onChangeText={(v) => setDni(v.replace(/\D/g, '').slice(0, 8))} keyboardType="number-pad" returnKeyType="done" onSubmitEditing={consultar} />
        <Boton texto="Continuar" onPress={consultar} cargando={!!cargando} />
        <Boton texto="Ya tengo un código" secundario onPress={() => { if (conDni()) { setEnviado(null); ir('codigo'); } }} deshabilitado={!!cargando} />
        <Boton texto="Volver" secundario onPress={volver} deshabilitado={!!cargando} />
      </PantallaCuenta>
    );
  }

  if (paso === 'correo') {
    const { destino, cambio } = registrado!;
    const pedido = cambio && (cambio.estado === 'PENDIENTE'
      ? `Pediste usar ${cambio.correo} y falta que la central lo apruebe.`
      : `La central no aprobó ${cambio.correo}. Llama al ${CENTRAL_TELEFONO}.`);
    return (
      <PantallaCuenta
        titulo={destino ? 'Confirma tu correo' : 'Registra tu correo'}
        texto={destino ? `Te enviaremos el código a:\n${destino}` : 'No encontramos un correo tuyo que podamos usar. Registra uno para recibir tu código.'}
      >
        <Aviso texto={error ?? pedido} />
        {destino && <Boton texto="Enviar código" onPress={pedirCodigo} cargando={!!cargando} />}
        <Boton texto={destino ? 'Ese no es mi correo' : 'Registrar mi correo'} secundario={!!destino} onPress={() => ir('nuevo')} deshabilitado={!!cargando} />
        <Boton texto="Volver" secundario onPress={() => ir('dni')} deshabilitado={!!cargando} />
      </PantallaCuenta>
    );
  }

  if (paso === 'nuevo') {
    return (
      <PantallaCuenta titulo="Tu correo nuevo" texto="Por seguridad, la central lo aprueba antes de enviarte el código. Puede que te llamen para confirmar que eres tú.">
        <Aviso texto={error} />
        <Campo etiqueta="Correo nuevo" placeholder="nombre@gmail.com" value={nuevo} onChangeText={(v) => setNuevo(v.replace(/\s/g, ''))} keyboardType="email-address" autoComplete="email" maxLength={150} returnKeyType="done" onSubmitEditing={pedirCambio} />
        <Boton texto="Enviar para aprobar" onPress={pedirCambio} cargando={!!cargando} />
        <Boton texto="Volver" secundario onPress={() => ir('correo')} deshabilitado={!!cargando} />
      </PantallaCuenta>
    );
  }

  if (paso === 'espera') {
    return (
      <PantallaCuenta titulo="Falta que lo aprueben" texto={`Cuando la central apruebe tu correo, el código llegará solo a ${porAprobar}. Puedes cerrar la app mientras tanto.`}>
        <Boton texto="Ya me llegó el código" onPress={() => { setEnviado(null); ir('codigo'); }} />
        <Boton texto="Volver al inicio" secundario onPress={volver} />
      </PantallaCuenta>
    );
  }

  return (
    <PantallaCuenta
      titulo="Escribe tu código"
      texto={enviado
        ? `Lo enviamos a ${enviado.destino}. Vence en ${enviado.minutos} minutos. Si no lo ves, revisa Spam o Correo no deseado.`
        : `Es el último que llegó a tu correo o el que te dio la central (${CENTRAL_TELEFONO}).`}
    >
      <Aviso texto={error} />
      <Campo etiqueta="Código" placeholder="ABCD-2345" value={codigo} onChangeText={(v) => setCodigo(conRaya(v))} autoCapitalize="characters" />
      <Campo etiqueta="Crea tu contraseña" placeholder="Mínimo 6 caracteres" secreto value={password} onChangeText={setPassword} />
      <Campo etiqueta="Repite tu contraseña" placeholder="La misma de arriba" secreto value={repetida} onChangeText={setRepetida} returnKeyType="done" onSubmitEditing={enviar} />
      <Boton texto="Activar en este celular" onPress={enviar} cargando={cargando === 'activar'} deshabilitado={cargando === 'correo'} />
      {enviado && <Boton texto="Enviar otro código" secundario onPress={pedirCodigo} cargando={cargando === 'correo'} deshabilitado={!!cargando} />}
      <Boton texto="Volver" secundario onPress={() => ir('dni')} deshabilitado={!!cargando} />
    </PantallaCuenta>
  );
}
