# Desarrollo local con Docker

Puedes levantar toda la aplicación con Compose o usar Docker para PostgreSQL y MongoDB y ejecutar el frontend y el backend con Node. Los comandos de esta guía usan PowerShell.

## Requisitos

- Docker Desktop en modo de contenedores Linux o Docker Engine con Compose v2.23 o posterior.
- Node 24 y npm en tu equipo para el modo con aplicaciones locales.
- Para iniciar sesión, un cliente OAuth de Google de tipo **Aplicación web** con `http://localhost:5173` en **Orígenes autorizados de JavaScript**. Si Google restringe el acceso en modo de prueba, agrega la cuenta que vas a usar. [Configuración de Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid)

| Servicio | Dirección local predeterminada |
| --- | --- |
| Frontend | `http://localhost:5173` |
| API | `http://localhost:3000/api/v1` |
| PostgreSQL | `127.0.0.1:5432` |
| MongoDB | `127.0.0.1:27017` |

## Todo en Docker

1. Desde la raíz del repositorio, prepara el archivo de entorno y genera un secreto para la API.

   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   docker run --rm node:24-bookworm-slim node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

2. Completa en el `.env` de la raíz el ID del cliente OAuth, el secreto generado y el correo de Google que tendrá el rol de administrador. Compose usa el mismo ID de cliente para el backend y el frontend. [Plantilla de entorno](../.env.example)

   ```dotenv
   GOOGLE_CLIENT_ID=TU_ID.apps.googleusercontent.com
   JWT_SECRET=PEGA_EL_SECRETO_GENERADO
   INITIAL_ADMIN_EMAIL=tu-correo@gmail.com
   ```

3. Construye y levanta los cuatro servicios. Compose espera a que las bases estén listas y el backend aplica la migración de PostgreSQL antes de iniciar. Ejecuta el segundo comando después del arranque para asignar el rol de administrador.

   ```powershell
   docker compose up --build --wait
   docker compose run --rm --no-deps backend npm run db:admin
   ```

4. Abre la pantalla de inicio de sesión y elige la cuenta de Google que configuraste como administradora. [Inicio de sesión](http://localhost:5173/login)

Si cambias `FRONTEND_PORT` en el `.env` raíz, registra el nuevo origen en Google. Compose usa ese puerto para CORS y `BACKEND_PORT` para la URL de la API que recibe Vite.

## Bases en Docker y aplicaciones con Node

1. Desde la raíz, levanta las bases. Si venías usando el entorno completo, primero ejecuta `docker compose stop frontend backend` para liberar los puertos de las aplicaciones.

   ```powershell
   docker compose up --wait postgres mongo
   ```

2. En una terminal, entra en `mp-back` y prepara su archivo de entorno local.

   ```powershell
   cd mp-back
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

   Completa `mp-back/.env` con tus valores de Google y JWT. Estas URLs corresponden a los puertos y contraseñas predeterminados de Compose. Si cambiaste las variables de las bases en el `.env` raíz, ajusta también las URLs. [Plantilla del backend](../mp-back/.env.example)

   ```dotenv
   PORT=3000
   CORS_ORIGINS=http://localhost:5173
   DATABASE_URL=postgresql://make_program:make_program_pg_dev@127.0.0.1:5432/make_program
   MONGODB_URI=mongodb://make_program:make_program_mongo_dev@127.0.0.1:27017/make_program?authSource=make_program
   GOOGLE_CLIENT_ID=TU_ID.apps.googleusercontent.com
   JWT_SECRET=PEGA_EL_SECRETO_GENERADO
   JWT_EXPIRES_IN=1h
   INITIAL_ADMIN_EMAIL=tu-correo@gmail.com
   ```

   Desde `mp-back`, instala las dependencias, aplica el esquema y arranca la API. Ejecuta `db:admin` si quieres dar acceso de administrador a la cuenta configurada.

   ```powershell
   npm ci
   npm run db:migrate
   npm run db:admin
   npm run dev
   ```

3. En otra terminal, desde la raíz, entra en `mp-front` y prepara su archivo de entorno.

   ```powershell
   cd mp-front
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

   Configura en `mp-front/.env` el mismo ID de Google que usa el backend. [Plantilla del frontend](../mp-front/.env.example)

   ```dotenv
   VITE_API_URL=http://localhost:3000/api/v1
   VITE_GOOGLE_CLIENT_ID=TU_ID.apps.googleusercontent.com
   ```

   Inicia Vite desde `mp-front`.

   ```powershell
   npm ci
   npm run dev -- --port 5173 --strictPort
   ```

4. Abre la pantalla de inicio de sesión. Usa `localhost` en el navegador para que el origen coincida con Google y CORS. [Inicio de sesión](http://localhost:5173/login)

## Operaciones habituales

Ejecuta los comandos de Compose desde la raíz.

| Operación | Comando |
| --- | --- |
| Ver servicios y puertos | `docker compose ps` |
| Seguir los logs de la API y el frontend en Docker | `docker compose logs -f backend frontend` |
| Trabajar con recarga automática en Docker | `docker compose up --watch` |
| Cargar datos de ejemplo en el entorno completo | `docker compose run --rm --no-deps backend npm run db:seed` |
| Detener y retirar los contenedores conservando las bases | `docker compose down` |

Compose Watch sincroniza los cambios del frontend y del código fuente de la API. Los cambios en `package.json` o `package-lock.json` reconstruyen la imagen correspondiente, y los cambios en `mp-back/db` reinician la API para aplicar la migración. En modo local puedes detener Vite y Express con **Ctrl+C** en sus terminales.

Para usar cuentas de Google al cargar los datos de ejemplo con Compose, configura `SEED_GROUP_LEADER_EMAIL` y `SEED_EDUCATOR_EMAIL` en el `.env` de la raíz antes de ejecutar `db:seed`.

PostgreSQL y MongoDB crean la base y el usuario `make_program` al inicializar sus volúmenes. Si actualizas una contraseña en un entorno existente, actualiza también el usuario de la base. Usa contraseñas de aplicación compatibles con una URL, por ejemplo valores hexadecimales, porque Compose las inserta en las cadenas de conexión.

Para abrir únicamente el sandbox público, ejecuta `docker compose up --build frontend` y entra en [http://localhost:5173/schedule](http://localhost:5173/schedule).

## Reutilización en GitHub Actions

Cada Dockerfile instala las dependencias del lockfile, incluidas las herramientas de desarrollo. Un flujo de integración puede levantar `postgres` y `mongo` con Compose, aplicar la migración desde la imagen del backend y sobrescribir el comando de cada imagen para sus verificaciones. Usa volúmenes aislados por trabajo y configura credenciales de Google solo si el flujo usa el inicio de sesión real. [Definición de los servicios](../compose.yaml)
