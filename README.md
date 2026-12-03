# PrestaLab

Sistema web para el **préstamo de equipo de laboratorio** con control de acceso basado en roles (RBAC).
Los alumnos consultan el catálogo y solicitan equipo, los encargados aprueban y registran devoluciones,
y el Super Admin gestiona usuarios, laboratorios e inventario.

**Problema que resuelve:** en muchos laboratorios el préstamo de laptops, proyectores o microscopios se lleva en papel o en hojas sueltas.
No se sabe qué equipo está disponible, quién lo tiene, cuándo lo debe devolver ni quién autorizó el préstamo.
PrestaLab centraliza el inventario, las solicitudes y las devoluciones, con un historial de quién hizo cada cosa.

El front es una **PWA**: se puede instalar en el celular o la computadora y avisa cuando no hay conexión.

## Roles y permisos (RBAC)

| Acción | Super Admin | Encargado | Alumno |
|---|:---:|:---:|:---:|
| Ver catálogo de equipos | Sí | Sí | Sí |
| Editar su perfil y cambiar su contraseña | Sí | Sí | Sí |
| Solicitar un préstamo | No | No | Sí |
| Ver y cancelar sus solicitudes | No | No | Sí |
| Ver panel de inicio (estadísticas) | Sí | Sí | No |
| Aprobar / rechazar solicitudes | Sí | Sí | No |
| Registrar devoluciones | Sí | Sí | No |
| CRUD de equipos | Sí | No | No |
| CRUD de laboratorios | Sí | No | No |
| CRUD de usuarios, roles, acceso y restablecer contraseñas | Sí | No | No |

El RBAC se aplica en dos capas:

- **Back:** cada endpoint está protegido con `@PreAuthorize` según el rol que viene en el token JWT. Si un rol intenta algo que no le toca, la API responde **403**.
- **Front:** el menú y las rutas se muestran según el rol del usuario. Si alguien escribe a mano una ruta que no le toca, lo regresa a su inicio.

## Seguridad

- Inicio de sesión con **JWT** firmado (HS384) y con expiración configurable.
- Contraseñas guardadas con **BCrypt**. Deben tener de 8 a 64 caracteres, con al menos una letra y un número.
- **Validación de datos** en el front (al lado de cada campo) y en el back (Bean Validation, con mensajes en español).
- Respuestas claras: **401** si no hay sesión o el token no sirve, **403** si el rol no tiene permiso.
- Las cuentas desactivadas no pueden iniciar sesión, y su token deja de funcionar al momento.
- Nadie puede modificar ni borrar su propia cuenta desde Usuarios, para no quedarse sin administrador.
- **Auditoría:** cada préstamo guarda quién lo aprobó o rechazó, cuándo, y quién recibió la devolución.
- Variables sensibles fuera del repo: en Jenkins viven como credentials.

## Pruebas

El back tiene **23 pruebas automatizadas** que Jenkins corre antes de construir las imágenes:

- `LoanServiceTest` (12): reglas de negocio de los préstamos.
- `RbacIntegrationTest` (11): login, tokens, permisos 401/403 por rol y validaciones, contra una base H2 en memoria.

Para correrlas en local sin instalar Maven:

```bash
cd service
docker run --rm -v "$PWD":/app -w /app maven:3.9-eclipse-temurin-21 mvn test
```

## Stack

| Capa | Tecnología |
|---|---|
| Front | React 19 + Vite, React Router, iconos Lucide, PWA (manifest y service worker), servido con Nginx |
| Back | Spring Boot 4 (Java 21), Spring Security + JWT, Spring Data JPA, JUnit 5 + Mockito |
| Base de datos | MySQL 8 |
| Contenedores | Docker + Docker Compose |
| CI/CD | Jenkins (Jenkinsfile) |
| Publicación | Nginx del servidor + DuckDNS + HTTPS con Let's Encrypt |

## Estructura

```
prestalab/
├── client/                 Front (React + Vite)
│   ├── public/             Manifest, service worker e íconos de la PWA
│   ├── src/
│   │   ├── components/     Layout, modales, badges, toasts, aviso sin conexión...
│   │   ├── hooks/          Estado de conexión e instalación de la PWA
│   │   ├── pages/          Login, Inicio, Catálogo, Solicitudes, Laboratorios, Mi perfil...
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
│   ├── src/test/           Pruebas unitarias y de integración
│   └── Dockerfile
├── docs/
│   ├── DESPLIEGUE.md       Guía paso a paso para EC2, Jenkins y HTTPS
│   └── RUBRICA.md          Cómo cumple cada punto de la rúbrica
├── docker-compose.yml
├── Jenkinsfile
└── .env.example            Variables de entorno (sin valores reales)
```

## Ramas

| Rama | Uso |
|---|---|
| `main` | Subida inicial con la estructura, ya no se toca |
| `develop` | Desarrollo del día a día |
| `test` | La despliega el pipeline `prestalab-test` |
| `prod` | La despliega el pipeline `prestalab-prod` |

Flujo: `main` → `develop` → **PR** a `test` → **PR** a `prod`. Nunca se hace push directo a `test` ni a `prod`.

## Correr en local

Requisitos: Docker Desktop y el MySQL compartido del equipo (contenedor `mysql-db` en la red `vante-net`) con la base `prestalab` y su usuario creados.

```bash
cp .env.example .env
docker compose up -d --build
```

| Servicio | URL |
|---|---|
| App | http://localhost:5174/prestalab/ |
| API | http://localhost:5174/prestalab-api/health |

El back no publica puertos en el host. Se conecta a MySQL por la red `vante-net`.
Para entrar a MySQL: `docker exec -it mysql-db mysql -u prestalab -p prestalab`.

Para desarrollar el front con recarga en vivo, apunta el proxy de `vite.config.js` al back (por ejemplo, publicando temporalmente su puerto) y corre:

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
| Super Admin | `admin@prestalab.mx` | la de `ENV_ADMIN_PASSWORD` |
| Encargado | `encargado@prestalab.mx` | `Encargado123!` |
| Alumno | `alumno@prestalab.mx` | `Alumno123!` |

## Variables de entorno

| Variable | Para qué sirve |
|---|---|
| `ENV_SERVER_PORT` | Puerto interno del back (8080) |
| `ENV_DB_NAME` | Nombre de la base de datos |
| `ENV_DB_USERNAME` / `ENV_DB_PASSWORD` | Usuario de MySQL que usa el back |
| `ENV_DB_URL` | URL JDBC, apunta al contenedor compartido `mysql-db` |
| `ENV_JWT_SECRET` | Clave para firmar los tokens, **mínimo 32 caracteres** |
| `ENV_JWT_EXPIRATION_MINUTES` | Duración de la sesión |
| `ENV_CORS_ORIGINS` | Orígenes permitidos, separados por coma |
| `ENV_ADMIN_EMAIL` / `ENV_ADMIN_PASSWORD` | Primer Super Admin |
| `ENV_SEED_DEMO` | `true` crea cuentas, laboratorios y equipos de ejemplo |

En Jenkins estas variables viven en una credencial de tipo **Secret file** llamada `prestalab-env`. Nunca se sube el `.env` al repositorio.

## API

Todas las rutas, salvo `/auth/login` y `/health`, piden el header `Authorization: Bearer <token>`.

| Método | Ruta | Roles |
|---|---|---|
| POST | `/auth/login` | Público |
| GET / PUT | `/auth/me` | Todos (ver y editar su nombre) |
| PATCH | `/auth/password` | Todos (cambiar su contraseña) |
| GET | `/health` | Público |
| GET | `/equipment` | Todos |
| POST / PUT / DELETE | `/equipment` | ADMIN |
| GET | `/loans` | ADMIN, ENCARGADO |
| GET | `/loans/mine` | Todos |
| POST | `/loans` | ALUMNO |
| PATCH | `/loans/{id}/approve`, `/reject`, `/return` | ADMIN, ENCARGADO |
| PATCH | `/loans/{id}/cancel` | ALUMNO (solo las suyas) |
| GET | `/stats` | ADMIN, ENCARGADO |
| GET | `/laboratories` | Todos |
| POST / PUT / DELETE | `/laboratories` | ADMIN |
| GET / POST / PUT / PATCH / DELETE | `/users` | ADMIN |
| PATCH | `/users/{id}/password` | ADMIN (restablecer contraseña) |

## Reglas de negocio

- Solo se puede pedir equipo **disponible**.
- La fecha de inicio no puede estar en el pasado y el préstamo dura **máximo 14 días**.
- Un alumno no puede tener dos solicitudes activas del mismo equipo.
- Al aprobar, el equipo pasa a **Prestado**. Al registrar la devolución, vuelve a **Disponible**.
- Un préstamo aprobado cuya fecha de devolución ya pasó se marca como **Vencido**.
- Un equipo con préstamos registrados no se puede eliminar, se cambia a **Mantenimiento**.
- Un laboratorio con equipos asignados no se puede eliminar.
- Un usuario con préstamos registrados no se puede eliminar, se desactiva.

## PWA

- Se puede **instalar** desde el botón "Instalar app" o desde el ícono del navegador.
- **Modo sin conexión:** la app abre aunque no haya internet y muestra lo último que se cargó (catálogo, solicitudes, laboratorios).
- Un aviso en pantalla indica que estás **sin conexión** y otro avisa cuando vuelve.
- Las acciones que modifican datos se bloquean sin conexión, con un mensaje claro en lugar de un error.
- Al cerrar sesión se borra la caché de datos, para que otra persona no vea información ajena en el mismo dispositivo.
