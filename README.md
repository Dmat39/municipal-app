# SJL Municipal

App del trabajador municipal (Serenazgo, Fiscalización, Transporte y demás áreas) para registrar incidencias en campo.
Los vecinos usan otra app: `../panico-app` (Alerta SJL). Las dos comparten el backend `../panico-backend`.

1. El trabajador toca **Crear o recuperar cuenta** y pone su DNI. Le llega un código al correo que tiene en Gestionate (1 hora, un solo uso). CECOM lo envía: ver `CORREO_*` en su `.env`.
2. Escribe el código y crea su contraseña. La cuenta queda vinculada a ese celular: para cambiar de celular, reinstalar la app o recuperar la contraseña repite el paso 1.
3. Si ese correo ya no es suyo, registra otro: queda por aprobar en CECOM (campana de la cabecera) y al aprobarlo el código sale solo al correo nuevo.
4. La central también puede generar el código a mano en CECOM: Usuarios → App del trabajador → **Dar acceso**, y el trabajador entra por **Ya tengo un código**.
5. Registra caso, urgencia y ubicación. Foto, nota, audio y hora son opcionales.
6. Llega a **Validación general** con su área; el validador corrige y genera el código `R…`.

## Correr en local

```bash
npm install
cp .env.example .env   # EXPO_PUBLIC_API_URL = http://IP-de-tu-PC:3007 para probar en el celular
npx expo start --port 8082
```
