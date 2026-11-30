# PrestaLab frente a la rúbrica del proyecto integrador

Cómo cumple PrestaLab cada criterio de *Requerimientos para entrega de proyecto integrador* (Gestión del Proceso de Desarrollo de Software, septiembre a diciembre 2026), y dónde está la evidencia.

- ✅ Ya está en el repositorio.
- 🖥️ Se completa al desplegar en la EC2 siguiendo [DESPLIEGUE.md](DESPLIEGUE.md).

## Generales

| Requerimiento | Estado | Evidencia |
|---|:---:|---|
| Objetivo alcanzable que resuelve una problemática | ✅ | Control del préstamo de equipo de laboratorio, sin papel y con historial de quién autorizó cada préstamo. Ver la introducción del [README](../README.md). |
| Backend, frontend y conexión a base de datos | ✅ | `service/` (Spring Boot), `client/` (React) y MySQL 8 en `docker-compose.yml` |
| Montado en AWS dentro de un EC2 | 🖥️ | [DESPLIEGUE.md](DESPLIEGUE.md), pasos 0 a 5 |
| Contexto de seguridad [1] | ✅ | Login con JWT, BCrypt, validación en front y back, `@PreAuthorize` por rol, 401/403, cuentas desactivables. Ver `SecurityConfig`, `JwtFilter` y la sección Seguridad del README. |
| Módulos funcionales repartidos entre roles | ✅ | Alumno: catálogo y mis préstamos. Encargado: inicio y solicitudes. Super Admin: además equipos, laboratorios y usuarios. |
| Usuario SuperAdmin con CRUDs de catálogos principales | ✅ | Rol `ADMIN` (se muestra como **Super Admin**) con CRUD de **equipos**, **laboratorios** y **usuarios** |
| Mínimo 2 roles | ✅ | 3 roles: Super Admin, Encargado y Alumno |
| Interfaz funcional y atractiva (UI/UX) [2] | ✅ | Paleta pastel consistente, iconos, diseño adaptable a celular, solicitar un préstamo en 2 clics, validación al lado de cada campo, confirmaciones y avisos |

## En materia

| Requerimiento | Estado | Evidencia |
|---|:---:|---|
| EC2 con Jenkins, Docker y git | 🖥️ | [DESPLIEGUE.md](DESPLIEGUE.md), paso 0 |
| Los 3 proyectos montados en el EC2 con Docker | 🖥️ | PrestaLab usa nombres con prefijo `prestalab-` y un solo puerto de host para convivir con los otros dos proyectos |
| Pipelines de test y prod | ✅ 🖥️ | Un `Jenkinsfile` usado por las tareas `prestalab-test` (`*/test`) y `prestalab-prod` (`*/prod`). Paso 3 de la guía. |
| Pipelines y webhooks bien configurados | 🖥️ | Webhook `http://IP:8080/github-webhook/` y trigger *GitHub hook trigger for GITScm polling*. Paso 3 de la guía. |
| IaC correcta [3] | ✅ | `service/Dockerfile`, `client/Dockerfile`, `docker-compose.yml`, `Jenkinsfile`, `.env.example` y `client/nginx.conf` |
| Montados en HTTP dentro del EC2 sin salida a internet por el host [4] | ✅ 🖥️ | El back y MySQL no publican puertos. El front solo publica el 5174, que no está en el Security Group. Reglas de entrada: 22, 80, 443, 8080 y 3306. |
| Dominio por DuckDNS apuntando a la IP del EC2 | 🖥️ | Paso 0 de la guía |
| Entorno para certbot y renovación de certificados | 🖥️ | Contenedor `nginx` + `certbot` en `~/environment`, compartido por los tres proyectos |
| Proxy inverso y HTTPS | ✅ 🖥️ | Bloques `location /prestalab/` y `/prestalab-api/` en el `default.conf`. Paso 5 de la guía. |
| Accesibles desde fuera por dominio y HTTPS [5] | 🖥️ | `https://tudominio.duckdns.org/prestalab/`, una sola configuración HTTPS para todas las apps |

## Opcionales (puntos extra)

| Requerimiento | Estado | Evidencia |
|---|:---:|---|
| El frontend es una PWA [6] | ✅ | `client/public/manifest.webmanifest`, `client/public/sw.js`, botón **Instalar app**, aviso de **sin conexión** y acciones bloqueadas offline. Chrome la reporta instalable, sin errores. |

## No funcionales

| Criterio | Estado | Evidencia |
|---|:---:|---|
| 1. Corre bajo HTTPS | 🖥️ | Paso 5 de la guía |
| 2. No es un proyecto reciclado | ✅ | Proyecto nuevo de este cuatrimestre |
| 3. Historial creíble de desarrollo | ✅ | Commits por funcionalidad (back, front, pruebas, infraestructura, documentación) en `develop` |
| 4. Flujo de despliegue en el repositorio [7] | ✅ | `main` (subida inicial) → `develop` → PR → `test` → PR → `prod` |
| 5. Variables de entorno y credenciales de GitHub como credentials de Jenkins | ✅ 🖥️ | `credentials('prestalab-env')` en el `Jenkinsfile` y `github-prestalab` en la configuración SCM. Paso 2 de la guía. |

## Extra de calidad

- 23 pruebas automatizadas, y el pipeline no despliega si alguna falla.
- Auditoría de quién aprobó, rechazó o recibió cada préstamo.
- Mi perfil con cambio de contraseña, y restablecimiento de contraseñas por el Super Admin.
