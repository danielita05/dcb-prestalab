# PrestaLab

Sistema web para el **préstamo de equipo de laboratorio** con control de acceso basado en roles (RBAC).
Los alumnos consultan el catálogo y solicitan equipo, los encargados aprueban y registran devoluciones,
y el administrador gestiona usuarios, roles e inventario.

## Roles y permisos (RBAC)

| Acción | Administrador | Encargado | Alumno |
|---|:---:|:---:|:---:|
| Ver catálogo de equipos | ✅ | ✅ | ✅ |
| Solicitar un préstamo | ❌ | ❌ | ✅ |
| Ver y cancelar sus solicitudes | ❌ | ❌ | ✅ |
| Ver panel de inicio (estadísticas) | ✅ | ✅ | ❌ |
| Aprobar / rechazar solicitudes | ✅ | ✅ | ❌ |
| Registrar devoluciones | ✅ | ✅ | ❌ |
| Crear, editar y eliminar equipos | ✅ | ❌ | ❌ |
| Crear usuarios, cambiar roles y desactivar cuentas | ✅ | ❌ | ❌ |

El RBAC se aplica en dos capas:

- **Back:** cada endpoint está protegido con `@PreAuthorize` según el rol que viene en el token JWT. Si un rol intenta algo que no le toca, la API responde **403**.
- **Front:** el menú y las rutas se muestran según el rol del usuario.

## Stack

| Capa | Tecnología |
|---|---|
| Front | React 19 + Vite, React Router, iconos Lucide, servido con Nginx |
| Back | Spring Boot 4 (Java 21), Spring Security + JWT, Spring Data JPA |
| Base de datos | MySQL 8 |
| Contenedores | Docker + Docker Compose |
| CI/CD | Jenkins (Jenkinsfile) |
| Publicación | Nginx del servidor + DuckDNS + HTTPS con Let's Encrypt |

## Estructura

```
prestalab/
├── client/                 Front (React + Vite)
│   ├── src/
│   │   ├── components/     Layout, modales, badges, toasts...
│   │   ├── pages/          Login, Inicio, Catálogo, Solicitudes...
│   │   ├── api.js          Cliente HTTP con el token JWT
│   │   ├── auth.jsx        Sesión y rol del usuario
│   │   └── styles.css      Paleta pastel y estilos
│   ├── nginx.conf          Sirve /prestalab/ y reenvía /prestalab-api/ al back
│   └── Dockerfile
├── service/                Back (Spring Boot)
│   ├── src/main/java/utez/edu/mx/prestalab/
│   │   ├── config/         Seguridad, CORS y datos iniciales
│   │   ├── controller/     Endpoints REST
│   │   ├── dto/            Objetos de entrada y salida
│   │   ├── model/          Entidades JPA
│   │   ├── repository/     Repositorios
│   │   ├── security/       JWT
│   │   └── service/        Reglas de negocio de préstamos
│   └── Dockerfile
├── docs/
│   └── DESPLIEGUE.md       Guía paso a paso para EC2, Jenkins y HTTPS
├── docker-compose.yml
├── Jenkinsfile
└── .env.example            Variables de entorno (sin valores reales)
```

## Ramas

| Rama | Uso |
|---|---|
| `main` | Estructura base del proyecto |
| `develop` | Desarrollo del día a día |
| `test` | Rama que despliega Jenkins en la EC2 |
| `prod` | Versión final entregable |

Flujo: `develop` → PR a `test` (Jenkins despliega) → PR a `prod`.

## Correr en local

Requisitos: Docker Desktop.

```bash
cp .env.example .env
docker compose up -d --build
```

| Servicio | URL |
|---|---|
| App | http://localhost:5174/prestalab/ |
| API | http://localhost:8090/health |
| MySQL | `localhost:3307` (usuario y contraseña del `.env`) |

Para desarrollar el front con recarga en vivo (con el back corriendo en Docker):

```bash
cd client
npm install
npm run dev
```

y abre http://localhost:5173/prestalab/

## Cuentas de prueba

Se crean solas la primera vez si `ENV_SEED_DEMO=true`:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@prestalab.mx` | la de `ENV_ADMIN_PASSWORD` |
| Encargado | `encargado@prestalab.mx` | `Encargado123!` |
| Alumno | `alumno@prestalab.mx` | `Alumno123!` |

## Variables de entorno

| Variable | Para qué sirve |
|---|---|
| `ENV_SERVER_PORT` | Puerto interno del back (8080) |
| `ENV_DB_NAME` | Nombre de la base de datos |
| `ENV_DB_USERNAME` / `ENV_DB_PASSWORD` | Usuario de MySQL que usa el back |
| `ENV_DB_ROOT_PASSWORD` | Contraseña de root de MySQL |
| `ENV_DB_URL` | URL JDBC, apunta al alias `prestalab-mysql` |
| `ENV_JWT_SECRET` | Clave para firmar los tokens, **mínimo 32 caracteres** |
| `ENV_JWT_EXPIRATION_MINUTES` | Duración de la sesión |
| `ENV_CORS_ORIGINS` | Orígenes permitidos, separados por coma |
| `ENV_ADMIN_EMAIL` / `ENV_ADMIN_PASSWORD` | Primer administrador |
| `ENV_SEED_DEMO` | `true` crea cuentas y equipos de ejemplo |

En Jenkins estas variables viven en una credencial de tipo **Secret file** llamada `prestalab-env`. Nunca se sube el `.env` al repositorio.

## API

Todas las rutas, salvo `/auth/login` y `/health`, piden el header `Authorization: Bearer <token>`.

| Método | Ruta | Roles |
|---|---|---|
| POST | `/auth/login` | Público |
| GET | `/auth/me` | Todos |
| GET | `/health` | Público |
| GET | `/equipment` | Todos |
| POST / PUT / DELETE | `/equipment` | ADMIN |
| GET | `/loans` | ADMIN, ENCARGADO |
| GET | `/loans/mine` | Todos |
| POST | `/loans` | ALUMNO |
| PATCH | `/loans/{id}/approve`, `/reject`, `/return` | ADMIN, ENCARGADO |
| PATCH | `/loans/{id}/cancel` | ALUMNO (solo las suyas) |
| GET | `/stats` | ADMIN, ENCARGADO |
| GET / POST / PATCH | `/users` | ADMIN |

## Reglas de negocio

- Solo se puede pedir equipo **disponible**.
- La fecha de inicio no puede estar en el pasado y el préstamo dura **máximo 14 días**.
- Un alumno no puede tener dos solicitudes activas del mismo equipo.
- Al aprobar, el equipo pasa a **Prestado**. Al registrar la devolución, vuelve a **Disponible**.
- Un préstamo aprobado cuya fecha de devolución ya pasó se marca como **Vencido**.
- Un equipo con préstamos registrados no se puede eliminar, se cambia a **Mantenimiento**.
