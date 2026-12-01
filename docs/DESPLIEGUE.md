# Despliegue de PrestaLab en EC2 con Jenkins

Guía paso a paso para dejar PrestaLab corriendo en la EC2, desplegado por Jenkins con un pipeline de **test** y otro de **prod**, y publicado con HTTPS en un dominio de DuckDNS.

En la misma EC2 conviven **tres proyectos** (el de cada integrante del equipo). Por eso todo lo de PrestaLab lleva el prefijo `prestalab-` (contenedores, red, volumen e imágenes) y solo publica un puerto en el host.

## 0. Lo que ya debe existir en la EC2

- Git, Docker y el plugin `docker compose`.
- Jenkins instalado, y el usuario `jenkins` dentro del grupo `docker`:
  ```bash
  sudo usermod -aG docker jenkins
  sudo systemctl restart jenkins
  ```
- El contenedor `nginx` con certbot y un certificado válido para el dominio (en `~/environment`). Es **un solo nginx para los tres proyectos**.
- Un dominio de DuckDNS apuntando a la IP pública de la EC2.

### Security Group (reglas de entrada)

Solo deben estar abiertos estos puertos:

| Puerto | Uso |
|---|---|
| 22 | SSH para administrar la EC2 |
| 80 | HTTP (certbot y redirección a HTTPS) |
| 443 | HTTPS, entrada única a los tres proyectos |
| 8080 | Jenkins |
| 3306 | MySQL (un único puerto, según la rúbrica) |

Los puertos de los contenedores **no** se abren en el Security Group. Todo entra por nginx en el 443.

## 1. Puertos que usa PrestaLab

| Contenedor | Puerto publicado en el host | Puerto interno |
|---|---|---|
| `prestalab-front` | 5174 (solo lo usa el nginx de la EC2) | 80 |
| `prestalab-back` | ninguno | 8080 |
| `prestalab-mysql` | `127.0.0.1:3307`, solo dentro de la EC2 | 3306 |

El back solo se ve dentro de la red `prestalab-net`. MySQL además escucha en `127.0.0.1:3307` de la EC2, que no es alcanzable desde internet, para poder abrir la base con DataGrip por un túnel SSH (ver sección 7.1). El front reenvía `/prestalab-api/` al back por esa red. El 5174 no está en el Security Group, así que desde internet no se alcanza.

Si otro proyecto del equipo ya usa el 5174, cambia el puerto izquierdo de `prestalab-front` en `docker-compose.yml` y el `proxy_pass` del paso 5.

## 2. Crear las credenciales en Jenkins

Las variables de entorno y el acceso a GitHub se guardan como **credentials** de Jenkins, nunca en el repositorio.

### 2.1 Variables de entorno (`prestalab-env`)

1. Copia `.env.example` a un archivo en tu computadora, por ejemplo `prestalab.env`.
2. Cambia los valores. Como mínimo:
   - `ENV_DB_PASSWORD` y `ENV_DB_ROOT_PASSWORD`: contraseñas nuevas.
   - `ENV_JWT_SECRET`: una cadena larga y aleatoria, de 32 caracteres o más. Puedes generarla con `openssl rand -base64 48`.
   - `ENV_ADMIN_PASSWORD`: la contraseña del Super Admin (mínimo 8 caracteres, con letra y número).
   - `ENV_CORS_ORIGINS`: `https://tudominio.duckdns.org`.
   - `ENV_SEED_DEMO`: `true` para la demo (crea cuentas y equipos de ejemplo), `false` en producción.
3. En Jenkins ve a **Administrar Jenkins → Credentials → System → Global credentials → Add Credentials**.
4. Elige:
   - **Kind:** Secret file
   - **File:** sube `prestalab.env`
   - **ID:** `prestalab-env` (tiene que llamarse exactamente así, el `Jenkinsfile` lo busca con ese nombre)
5. Guarda.

### 2.2 Acceso a GitHub

Como el repositorio es privado, crea otra credencial:

- **Kind:** Username with password
- **Username:** tu usuario de GitHub
- **Password:** un Personal Access Token con permiso de lectura del repo
- **ID:** `github-prestalab`

## 3. Crear los pipelines de test y prod

Se crean **dos tareas** que usan el mismo `Jenkinsfile`, cada una apuntando a su rama.

| Tarea | Rama | Cuándo corre |
|---|---|---|
| `prestalab-test` | `*/test` | Al hacer merge de un PR de `develop` a `test` |
| `prestalab-prod` | `*/prod` | Al hacer merge de un PR de `test` a `prod` |

Para cada una:

1. En Jenkins: **Nueva tarea → Pipeline**, con el nombre de la tabla.
2. En **Build Triggers** marca **GitHub hook trigger for GITScm polling**.
3. En **Pipeline**:
   - **Definition:** Pipeline script from SCM
   - **SCM:** Git
   - **Repository URL:** la URL del repositorio
   - **Credentials:** `github-prestalab`
   - **Branch Specifier:** `*/test` o `*/prod`
   - **Script Path:** `Jenkinsfile`
4. Guarda y dale **Construir ahora** una vez para probarla.

### Webhook en GitHub

En el repositorio: **Settings → Webhooks → Add webhook**

- **Payload URL:** `http://IP_DE_LA_EC2:8080/github-webhook/`
- **Content type:** `application/json`
- **Events:** Just the push event

Con un solo webhook basta: Jenkins revisa qué rama cambió y solo dispara la tarea que la sigue. Un merge a `test` despliega test, y un merge a `prod` despliega prod.

### Qué hace el pipeline

1. **Pruebas:** corre las 23 pruebas del back (`mvn test`) en un contenedor de Maven. Si alguna falla, el pipeline se detiene y no se toca lo que ya está desplegado.
2. **Detener servicios:** `docker compose down`. No borra el volumen, así que los datos de MySQL se conservan.
3. **Eliminar imágenes:** borra solo las imágenes de PrestaLab, no la de MySQL.
4. **Construir proyecto:** `docker compose build --no-cache`.
5. **Levantar servicios:** `docker compose up -d`. MySQL arranca primero y el back espera a que esté sano.
6. **Verificar:** espera hasta que `/health` del back responda. Si no responde, muestra los logs del back y marca el build como fallido.

## 4. Flujo de ramas

```
main  (subida inicial, ya no se toca)
  └── develop  ──PR──▶  test  ──PR──▶  prod
                        (Jenkins test)  (Jenkins prod)
```

Nunca se hace push directo a `test` ni a `prod`, siempre por Pull Request.

## 5. Publicar con HTTPS en el nginx de la EC2

En `~/environment/nginx/default.conf`, dentro del bloque `server` que escucha en `443 ssl` (el mismo donde están los otros proyectos), agrega:

```nginx
location /prestalab/ {
    proxy_pass http://host.docker.internal:5174;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /prestalab-api/ {
    proxy_pass http://host.docker.internal:5174;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Los dos bloques mandan al contenedor del front. Ese contenedor sirve la app en `/prestalab/` y reenvía `/prestalab-api/` al back por la red interna de Docker.

Notas:

- `proxy_pass` va **sin** `/` al final, para que nginx conserve la ruta completa.
- Así queda **una sola configuración HTTPS** para las tres apps, cada una en su ruta.

Después valida y reinicia nginx. Con `reload` no toma el archivo nuevo, porque está montado como archivo suelto:

```bash
cd ~/environment
docker exec nginx nginx -t
docker compose restart nginx
```

Abre `https://tudominio.duckdns.org/prestalab/`.

## 6. PWA

La app se puede instalar y avisa cuando no hay conexión. Solo funciona bajo **HTTPS** (o en `localhost`), así que se prueba ya publicada:

1. Abre `https://tudominio.duckdns.org/prestalab/` en Chrome.
2. Aparece el botón **Instalar app** en el login o en el menú, y también el ícono de instalar en la barra de direcciones.
3. Para probar el modo sin conexión: DevTools → **Network → Offline**. Arriba de la barra inferior aparece el aviso "Estás sin conexión", lo último que se cargó se sigue viendo y las acciones que cambian datos muestran un mensaje en lugar de fallar.

## 7. Comprobar que todo funciona

En la EC2, uno por uno:

```bash
docker ps
docker network inspect prestalab-net
docker exec prestalab-front wget -qO- http://prestalab-back:8080/health
curl -s https://tudominio.duckdns.org/prestalab-api/health
```

### 7.1 Ver la base de producción en DataGrip

1. Nueva conexión MySQL.
2. Pestaña **SSH/SSL**: activa *Use SSH tunnel*.
   - Host: IP de la EC2. Puerto: 22. Usuario: `ubuntu`.
   - Autenticación: *Key pair*, con la llave `.pem` de la EC2.
3. Pestaña **General**:
   - Host: `127.0.0.1`. Puerto: `3307`.
   - Usuario, contraseña y base: los valores de `ENV_DB_USERNAME`, `ENV_DB_PASSWORD` y `ENV_DB_NAME`.

El puerto 3307 no se abre en el Security Group: solo se llega a él a través del túnel SSH.

## 8. Problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| El pipeline falla en `credentials('prestalab-env')` | No existe la credencial o tiene otro ID | Créala como en el paso 2.1 con el ID `prestalab-env` |
| Falla la etapa **Pruebas** | Una regla del back se rompió | Revisa en la consola de Jenkins qué prueba falló |
| `permission denied ... docker.sock` | El usuario `jenkins` no está en el grupo `docker` | `sudo usermod -aG docker jenkins` y reinicia Jenkins |
| El back se reinicia en bucle | `ENV_JWT_SECRET` tiene menos de 32 caracteres, o la URL de la base está mal | Revisa `docker logs prestalab-back` |
| 502 en `/prestalab-api/` | El back no ha terminado de arrancar, o el puerto en nginx está mal | Espera unos segundos y revisa que `proxy_pass` apunte al 5174 |
| La página sale en blanco | Falta el bloque `/prestalab/` en nginx, o se usó `nginx -s reload` | Agrega el bloque y usa `docker compose restart nginx` |
| `port is already allocated` | Otro proyecto del equipo ya usa el 5174 | Cambia el puerto del front en el compose y en nginx |
| No hay memoria al construir | La EC2 tiene poca RAM y la comparten tres proyectos y Jenkins | Agrega swap: `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile` |
| No aparece "Instalar app" | La página no está en HTTPS, o ya está instalada | Ábrela con `https://` |
| Se perdieron los datos | Se corrió `docker compose down -v` | No uses `-v`, ese flag borra el volumen de MySQL |
