# Sistema de reservas para barbería

Aplicación web completa: página pública de reservas (sin registro, solo nombre + fecha + hora) y panel administrativo privado para que el barbero gestione horarios y citas.

## Stack

- **Frontend**: React + TypeScript + Tailwind CSS (Vite), en `frontend/`
- **Backend**: ASP.NET Core Web API (.NET 8), arquitectura por capas (Domain / Application / Infrastructure / Api), en `backend/`
- **Base de datos**: PostgreSQL + Entity Framework Core
- **Autenticación**: JWT (solo para el panel del barbero)
- **Notificaciones**: correo al administrador al crear una cita (SMTP o Resend)

## Estructura

```
backend/
  Barberia.Domain/          Entidades del dominio (Appointment, WorkingHour, etc.)
  Barberia.Application/     DTOs e interfaces de servicios (contratos)
  Barberia.Infrastructure/  EF Core, DbContext, migraciones, implementación de servicios, JWT, email
  Barberia.Api/             Controladores, Program.cs, configuración
frontend/
  src/pages/public/         Página pública de reservas
  src/pages/admin/          Dashboard, citas, horarios, configuración
  src/components/           Sidebar, layout, rutas protegidas
  src/api/                  Cliente axios y llamadas a la API
```

## 1. Requisitos

- .NET 8 SDK
- Node.js 18+
- PostgreSQL 14+ (o Docker)

## 2. Base de datos

Con Docker (recomendado para desarrollo):

```bash
docker compose up -d
```

Esto levanta PostgreSQL en `localhost:5432`, base `barberia`, usuario `postgres`, contraseña `postgres`.

Si usas tu propio PostgreSQL, crea una base de datos vacía y ajusta la cadena de conexión en el siguiente paso.

## 3. Backend

### Configurar credenciales (nunca en el código)

En desarrollo, usa `dotnet user-secrets` desde `backend/Barberia.Api`:

```bash
cd backend/Barberia.Api
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=barberia;Username=postgres;Password=postgres"
dotnet user-secrets set "Jwt:Secret" "una-clave-secreta-larga-y-aleatoria"
dotnet user-secrets set "AdminSeed:Username" "admin"
dotnet user-secrets set "AdminSeed:Password" "una-contraseña-segura"
dotnet user-secrets set "Email:AdminNotificationEmail" "correo-del-barbero@ejemplo.com"
```

En producción, define las mismas claves como **variables de entorno** (ASP.NET Core las mapea automáticamente, usando `__` en vez de `:`), por ejemplo:

```
ConnectionStrings__DefaultConnection=Host=...;Port=5432;Database=barberia;Username=...;Password=...
Jwt__Secret=...
AdminSeed__Username=admin
AdminSeed__Password=...
Email__Provider=Smtp            # o "Resend"
Email__AdminNotificationEmail=correo-del-barbero@ejemplo.com
Email__SmtpHost=smtp.tuservidor.com
Email__SmtpPort=587
Email__SmtpUser=...
Email__SmtpPassword=...
Email__ResendApiKey=...         # si usas Resend en vez de SMTP
```

`AdminSeed:Username` / `AdminSeed:Password` solo se usan la primera vez que arranca la API (si no existe ningún usuario administrador, se crea uno con esas credenciales).

### Ejecutar migraciones y levantar la API

Las migraciones se aplican automáticamente al iniciar la aplicación (`DbSeeder.SeedAsync`). Para iniciar:

```bash
cd backend/Barberia.Api
dotnet run
```

La API queda en `http://localhost:5000` (o el puerto que indique la consola) con Swagger disponible en `/swagger` en entorno de desarrollo.

Para generar una nueva migración tras cambiar el modelo:

```bash
cd backend
dotnet ef migrations add NombreDeLaMigracion --project Barberia.Infrastructure --startup-project Barberia.Infrastructure -o Migrations
```

## 4. Frontend

```bash
cd frontend
cp .env.example .env     # ajusta VITE_API_URL si tu API corre en otro puerto
npm install
npm run dev
```

La app queda en `http://localhost:5173`.

- **Página pública**: `/` — el enlace que se comparte por WhatsApp.
- **Panel admin**: `/admin/login`

## 5. Primeros pasos como barbero

1. Entra a `/admin/login` con el usuario/contraseña configurados en `AdminSeed`.
2. Ve a **Horarios** y activa los días que trabajas, define horario de inicio/fin y, si quieres, un descanso.
3. Ve a **Configuración** y elige la duración de cada cita (30, 45 o 60 min).
4. Comparte el enlace de la página pública (`/`) con tus clientes.
5. Revisa el **Dashboard** y **Citas** para ver y gestionar las reservas que van llegando.

## 6. Reglas de negocio implementadas

- No se pueden reservar fechas u horarios pasados.
- No se puede reservar fuera del horario laboral configurado, en un descanso, en un horario bloqueado, ni en una fecha bloqueada (vacaciones/feriados).
- No se permiten dos citas activas en el mismo horario: validado en el backend y reforzado con un índice único filtrado en PostgreSQL (`Date + StartTime`, excluyendo canceladas), para evitar condiciones de carrera.
- Cancelar una cita libera automáticamente ese horario (si el día sigue habilitado).
- Todas las fechas/horas se interpretan en la zona horaria `America/Santo_Domingo`.
- La disponibilidad siempre se calcula en el backend; el frontend nunca decide por sí solo qué horarios están libres.

## 7. Notas sobre el correo

Si no configuras `Email:AdminNotificationEmail` (o las credenciales SMTP/Resend), el sistema sigue funcionando normalmente: simplemente se registra en el log que no se pudo enviar el correo, sin afectar la reserva del cliente. Una futura versión podrá enviar confirmación al cliente, pero eso requeriría pedirle su correo, lo cual esta primera versión evita intencionalmente.

## 8. Despliegue en producción

Arquitectura recomendada: **base de datos** en Neon o Supabase, **backend** en Railway o Render, **frontend** en Vercel o Netlify. Los tres tienen plan gratuito suficiente para empezar.

### 8.1. Base de datos (Neon o Supabase)

1. Crea un proyecto/base de datos Postgres gratis en [neon.tech](https://neon.tech) o [supabase.com](https://supabase.com).
2. Copia la cadena de conexión que te dan. Ambos requieren SSL; usa un formato como:
   ```
   Host=ep-xxxx.neon.tech;Port=5432;Database=barberia;Username=xxxx;Password=xxxx;SSL Mode=Require;Trust Server Certificate=true
   ```
3. No necesitas crear tablas a mano: al arrancar, la API aplica las migraciones automáticamente.

### 8.2. Backend (Railway o Render)

Ambos detectan el `Dockerfile` en `backend/` automáticamente (apunta el "root directory" del servicio a `backend/`).

Variables de entorno a configurar en el panel del servicio (usa `__` en vez de `:`):

```
ConnectionStrings__DefaultConnection = <la cadena de conexión de Neon/Supabase>
Jwt__Secret                         = <genera una cadena aleatoria larga, ej: openssl rand -base64 48>
AdminSeed__Username                 = admin
AdminSeed__Password                 = <contraseña segura para el barbero>
Email__Provider                     = Smtp  (o Resend)
Email__AdminNotificationEmail       = correo-del-barbero@ejemplo.com
Email__SmtpHost / SmtpUser / SmtpPassword / SmtpPort   (si usas Smtp)
Email__ResendApiKey                 (si usas Resend)
Cors__AllowedOrigins__0             = https://tu-frontend.vercel.app
```

No necesitas configurar `PORT`: Railway/Render lo inyectan solos y la API ya lo detecta (`Program.cs` lee `PORT`).

Al terminar el primer deploy, prueba `https://tu-backend.up.railway.app/health` → debe responder `{"status":"ok"}`.

### 8.3. Frontend (Vercel o Netlify)

1. Conecta el repositorio, con "root directory" = `frontend/`.
2. Build command: `npm run build` — output: `dist` (ya viene configurado en `vercel.json` / `netlify.toml`, incluyendo las reglas para que `/admin/*` no de 404 al refrescar la página).
3. Variable de entorno:
   ```
   VITE_API_URL = https://tu-backend.up.railway.app/api
   ```
4. Una vez desplegado, actualiza `Cors__AllowedOrigins__0` en el backend con la URL final de Vercel/Netlify y vuelve a desplegar el backend.

### 8.4. Primer uso en producción

1. Entra a `https://tu-frontend.vercel.app/admin/login` con el usuario/contraseña de `AdminSeed`.
2. Configura horarios y duración de citas (sección 5).
3. Comparte `https://tu-frontend.vercel.app/` por WhatsApp.

### 8.5. Seguridad ya incluida para producción

- El endpoint público de reservas tiene **rate limiting** (5 solicitudes/minuto por IP) para evitar abuso.
- Swagger solo está disponible en entorno `Development`; en producción queda deshabilitado.
- Las rutas del panel admin exigen JWT válido (401 sin token).
- La app respeta encabezados `X-Forwarded-*` para funcionar correctamente detrás del proxy/HTTPS de Railway/Render/Vercel.
