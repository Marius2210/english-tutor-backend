# English Tutor Backend

Backend REST para una aplicación de aprendizaje de inglés mediante conversación por voz. El servidor recibe audio del estudiante, lo transcribe, genera una respuesta personalizada con inteligencia artificial y guarda el historial de la conversación.

El proyecto está diseñado como una API independiente para conectarse con una aplicación web o móvil.

## Características principales

- Registro e inicio de sesión de usuarios.
- Contraseñas protegidas con `bcrypt`.
- Autenticación basada en tokens JWT.
- Sesiones demo independientes, con expiración y límite de mensajes.
- Recepción de archivos de audio mediante `multipart/form-data`.
- Transcripción de voz a texto con Whisper a través de Groq.
- Respuestas de tutoría generadas con un modelo de lenguaje de Groq.
- Correcciones gramaticales y feedback educativo en cada respuesta.
- Historial de conversaciones persistido en SQL Server.
- Transacciones para guardar de forma consistente cada interacción.
- Eliminación de los archivos de audio temporales después de procesarlos.
- Validación de UUIDs, credenciales, límites de consulta y archivos recibidos.

## Flujo principal

```text
Cliente
  |
  | audio + JWT
  v
Express / Multer
  |
  v
Controlador -> Servicio de tutoría
                  |
                  +--> Groq Whisper: audio -> texto
                  |
                  +--> Groq Chat: texto + historial -> tutoría JSON
                  |
                  +--> SQL Server: guarda conversación y mensajes
```

## Arquitectura

El código está organizado por responsabilidades:

```text
src/
├── config/           Variables de entorno y configuración
├── controllers/      Entrada HTTP y respuestas de la API
├── infrastructure/  Clientes externos: Groq y SQL Server
├── middleware/       Autenticación JWT y autenticación demo
├── repository/       Consultas y persistencia de datos
├── routes/           Definición de endpoints
└── services/         Lógica de negocio y sesiones demo
```

Esta separación facilita cambiar la base de datos, sustituir el proveedor de IA o conectar otro cliente sin mezclar esas responsabilidades con las rutas HTTP.

## Tecnologías

- Node.js
- Express 5
- JavaScript con módulos ES (`import` / `export`)
- SQL Server mediante `mssql`
- Groq SDK
- Whisper para transcripción de audio
- JWT (`jsonwebtoken`)
- `bcryptjs`
- Multer
- CORS
- Dotenv

## Requisitos

- Node.js 18 o superior.
- pnpm.
- Una instancia de SQL Server accesible.
- Una cuenta y una API key de Groq.
- Las tablas `Users`, `Conversations` y `Messages` creadas en la base de datos configurada.

El archivo `schema.sql` crea la base de datos y las tablas necesarias para una instalación nueva.

## Instalación

1. Clona el repositorio y entra en la carpeta del proyecto.

2. Instala las dependencias:

   ```bash
   pnpm install
   ```

3. Crea el archivo de variables de entorno a partir de la plantilla:

   ```bash
   # macOS / Linux
   cp .env.example .env

   # PowerShell
   Copy-Item .env.example .env
   ```

4. Completa `.env` con tus credenciales de Groq, JWT y SQL Server.

5. Ejecuta `schema.sql` en SQL Server Management Studio o Azure Data Studio con un usuario que pueda crear bases de datos y tablas. El script crea `EnglishTutor` si no existe; si usas otro nombre en `DB_NAME`, cambia ambas referencias a `EnglishTutor` en el script antes de ejecutarlo. Las tablas deben no existir todavía.

6. Inicia el servidor:

   ```bash
   node server.js
   ```

Por defecto, la API queda disponible en `http://localhost:5000`, según el valor de `PORT` configurado.

## Variables de entorno

| Variable | Descripción |
| --- | --- |
| `PORT` | Puerto HTTP del servidor. |
| `GROQ_API_KEY` | API key para los servicios de Groq. |
| `GROQ_MODEL` | Modelo usado para generar las respuestas del tutor. |
| `JWT_SECRET` | Secreto utilizado para firmar los tokens. |
| `JWT_EXPIRES_IN` | Duración del token de usuario, por ejemplo `1d`. |
| `DEMO_SESSION_EXPIRES_IN` | Duración de una sesión demo, por ejemplo `30m`. |
| `DB_SERVER` | Host o dirección del servidor SQL Server. |
| `DB_PORT` | Puerto de SQL Server, normalmente `1433`. |
| `DB_NAME` | Nombre de la base de datos. |
| `DB_USER` | Usuario de la base de datos. |
| `DB_PASSWORD` | Contraseña de la base de datos. |
| `DB_ENCRYPT` | Indica si la conexión SQL debe utilizar cifrado. |


## API

### Salud del servidor

```http
GET /health
```

Respuesta:

```json
{
  "ok": true,
  "service": "english-tutor-backend"
}
```

### Autenticación

#### Registrar usuario

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "email": "student@example.com",
  "password": "strong-password",
  "displayName": "Student"
}
```

#### Iniciar sesión

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "student@example.com",
  "password": "strong-password"
}
```

Ambos endpoints devuelven los datos básicos del usuario y un JWT. Para las rutas protegidas, envía el token así:

```http
Authorization: Bearer <token>
```

### Modo demo

#### Crear una sesión demo

```http
POST /api/demo/session
```

La respuesta incluye un token temporal y el número máximo de mensajes permitidos. La sesión demo se almacena en memoria y no crea registros permanentes en SQL Server.

### Tutoría por voz

#### Procesar audio de un usuario registrado

```http
POST /api/chat
Authorization: Bearer <user-token>
Content-Type: multipart/form-data
```

Campos del formulario:

| Campo | Tipo | Obligatorio | Descripción |
| --- | --- | --- | --- |
| `audio` | Archivo | Sí | Audio que contiene el mensaje del estudiante. |
| `conversationId` | UUID | No | Conversación existente. Si se omite, se crea una nueva. |

#### Procesar audio en modo demo

```http
POST /api/demo/chat
Authorization: Bearer <demo-token>
Content-Type: multipart/form-data
```

Utiliza los mismos campos que `/api/chat`, pero aplica las restricciones de la sesión demo.

Una respuesta exitosa contiene el texto transcrito, la respuesta del tutor, una posible corrección y feedback:

```json
{
  "conversationId": "uuid",
  "userText": "I have went to the cinema yesterday",
  "aiText": "What movie did you watch?",
  "correction": "Use 'went' instead of 'have went' when referring to a finished time in the past.",
  "feedback": "Good attempt. You communicated your idea clearly."
}
```

### Historial

```http
GET /api/conversations?limit=50
Authorization: Bearer <user-token>
```

```http
GET /api/conversations/:conversationId/messages?limit=20
Authorization: Bearer <user-token>
```

Los límites se acotan en el backend para evitar consultas excesivamente grandes.

## Decisiones técnicas destacadas

- **Respuestas estructuradas de IA:** el modelo recibe un esquema JSON estricto con `reply`, `correction` y `feedback`, lo que facilita el consumo desde el frontend.
- **Persistencia consistente:** cada turno guarda el mensaje del usuario, la respuesta del asistente y la actualización de la conversación dentro de una transacción SQL.
- **Aislamiento de usuarios:** las consultas de conversaciones verifican tanto el identificador de la conversación como el usuario autenticado.
- **Privacidad de archivos:** el audio se conserva únicamente durante el procesamiento y después se elimina.
- **Modo demo controlado:** permite probar la experiencia sin crear una cuenta ni persistir conversaciones, limitando el consumo del servicio de IA.

## Autor
Mario Ernesto Meléndez Portillo