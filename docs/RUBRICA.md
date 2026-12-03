# PrestaLab frente a la rúbrica del proyecto integrador

Cómo cumple PrestaLab cada criterio de *Requerimientos para entrega de proyecto integrador* (Gestión del Proceso de Desarrollo de Software, septiembre a diciembre 2026), y dónde está la evidencia.

Todo está desplegado en la EC2 y publicado en la EC2 del equipo: https://jid-equipo-devops.duckdns.org/prestalab/. La guía de despliegue está en [DESPLIEGUE.md](DESPLIEGUE.md).

## Generales

| Requerimiento | Estado | Evidencia |
|---|:---:|---|
| Objetivo alcanzable que resuelve una problemática | Cumplido | Control del préstamo de equipo de laboratorio, sin papel y con historial de quién autorizó cada préstamo. Ver la introducción del [README](../README.md). |
| Backend, frontend y conexión a base de datos | Cumplido | `service/` (Spring Boot), `client/` (React) y MySQL 8 en el contenedor compartido `mysql-db` (una base por proyecto) |
| Montado en AWS dentro de un EC2 | Cumplido | [DESPLIEGUE.md](DESPLIEGUE.md), pasos 0 a 5 |
| Contexto de seguridad [1] | Cumplido | Login con JWT, BCrypt, validación en front y back, `@PreAuthorize` por rol, 401/403, cuentas desactivables. Ver `SecurityConfig`, `JwtFilter` y la sección Seguridad del README. |
| Módulos funcionales repartidos entre roles | Cumplido | Alumno: catálogo y mis préstamos. Encargado: inicio y solicitudes. Super Admin: además equipos, laboratorios y usuarios. |
| Usuario SuperAdmin con CRUDs de catálogos principales | Cumplido | Rol `ADMIN` (se muestra como **Super Admin**) con CRUD de **equipos**, **laboratorios** y **usuarios** |
| Mínimo 2 roles | Cumplido | 3 roles: Super Admin, Encargado y Alumno |
| Interfaz funcional y atractiva (UI/UX) [2] | Cumplido | Paleta pastel consistente, iconos, diseño adaptable a celular, solicitar un préstamo en 2 clics, validación al lado de cada campo, confirmaciones y avisos |

## En materia

| Requerimiento | Estado | Evidencia |
|---|:---:|---|
| EC2 con Jenkins, Docker y git | Cumplido | [DESPLIEGUE.md](DESPLIEGUE.md), paso 0 |
| Los 3 proyectos montados en el EC2 con Docker | Cumplido | PrestaLab usa nombres con prefijo `prestalab-` y un solo puerto de host para convivir con los otros dos proyectos |
| Pipelines de test y prod | Cumplido | Un `Jenkinsfile` usado por las tareas `prestalab-test` (`*/test`) y `prestalab-prod` (`*/prod`). Paso 3 de la guía. |
| Pipelines y webhooks bien configurados | Cumplido | Webhook `http://IP:8080/github-webhook/` y trigger *GitHub hook trigger for GITScm polling*. Paso 3 de la guía. |
| IaC correcta [3] | Cumplido | `service/Dockerfile`, `client/Dockerfile`, `docker-compose.yml`, `Jenkinsfile`, `.env.example` y `client/nginx.conf` |
| Montados en HTTP dentro del EC2 sin salida a internet por el host [4] | Cumplido | El back y MySQL no publican puertos. El front solo publica el 5174, que no está en el Security Group. Reglas de entrada: 22, 80, 443, 8080 y 3306. |
| Dominio por DuckDNS apuntando a la IP del EC2 | Cumplido | `jid-equipo-devops.duckdns.org` apunta a la IP elástica de la EC2 del equipo |
| Entorno para certbot y renovación de certificados | Cumplido | Contenedor `nginx` + `certbot` en `~/environment`, compartido por los tres proyectos |
| Proxy inverso y HTTPS | Cumplido | Bloques `location /prestalab/` y `/prestalab-api/` en el `default.conf`. Paso 5 de la guía. |
| Accesibles desde fuera por dominio y HTTPS [5] | Cumplido | `https://jid-equipo-devops.duckdns.org/prestalab/`, una sola configuración HTTPS para todas las apps (`/vante/`, `/prestalab/`) |

## Opcionales (puntos extra)

| Requerimiento | Estado | Evidencia |
|---|:---:|---|
| El frontend es una PWA [6] | Cumplido | `client/public/manifest.webmanifest`, `client/public/sw.js`, botón **Instalar app**, aviso de **sin conexión** y acciones bloqueadas offline. Chrome la reporta instalable, sin errores. |

## No funcionales

| Criterio | Estado | Evidencia |
|---|:---:|---|
| 1. Corre bajo HTTPS | Cumplido | Paso 5 de la guía |
| 2. No es un proyecto reciclado | Cumplido | Proyecto nuevo de este cuatrimestre |
| 3. Historial creíble de desarrollo | Cumplido | Commits por funcionalidad (back, front, pruebas, infraestructura, documentación) en `develop` |
| 4. Flujo de despliegue en el repositorio [7] | Cumplido | `main` (subida inicial) → `develop` → PR → `test` → PR → `prod` |
| 5. Variables de entorno y credenciales de GitHub como credentials de Jenkins | Cumplido | `credentials('prestalab-env')` en el `Jenkinsfile` y `github-prestalab` en la configuración SCM. Paso 2 de la guía. |

## Extra de calidad

- 23 pruebas automatizadas, y el pipeline no despliega si alguna falla.
- Auditoría de quién aprobó, rechazó o recibió cada préstamo.
- Mi perfil con cambio de contraseña, y restablecimiento de contraseñas por el Super Admin.
