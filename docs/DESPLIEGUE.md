# Despliegue de PrestaLab en EC2 con Jenkins

Guía paso a paso para dejar PrestaLab corriendo en la EC2, desplegado por Jenkins y publicado con HTTPS en un dominio de DuckDNS.

## 0. Lo que ya debe existir en la EC2

- Docker y el plugin `docker compose`.
- Jenkins instalado, y el usuario `jenkins` dentro del grupo `docker`:
  ```bash
  sudo usermod -aG docker jenkins
  sudo systemctl restart jenkins
  ```
- El contenedor `nginx` con certbot y un certificado válido para tu dominio (el mismo que ya usamos para PMNG).
- Security Group con los puertos **22, 80, 443 y 8080** abiertos. Los puertos de PrestaLab (5174, 8090 y 3307) **no** necesitan abrirse, porque todo entra por nginx en el 443.

## 1. Puertos que usa PrestaLab

| Contenedor | Puerto en la EC2 | Puerto interno |
|---|---|---|
| `prestalab-front` | 5174 | 80 |
| `prestalab-back` | 8090 | 8080 |
| `prestalab-mysql` | 3307 | 3306 |

Están elegidos para no chocar con PMNG (5173, 8089 y 3306) ni con Jenkins (8080).

## 2. Crear la credencial con las variables en Jenkins

1. Copia `.env.example` a un archivo en tu computadora, por ejemplo `prestalab.env`.
2. Cambia los valores. Como mínimo:
   - `ENV_DB_PASSWORD` y `ENV_DB_ROOT_PASSWORD`: contraseñas nuevas.
   - `ENV_JWT_SECRET`: una cadena larga y aleatoria, de 32 caracteres o más. Puedes generarla con `openssl rand -base64 48`.
   - `ENV_ADMIN_PASSWORD`: la contraseña del administrador.
   - `ENV_CORS_ORIGINS`: `https://tudominio.duckdns.org`.
3. En Jenkins ve a **Administrar Jenkins → Credentials → System → Global credentials → Add Credentials**.
4. Elige:
   - **Kind:** Secret file
   - **File:** sube `prestalab.env`
   - **ID:** `prestalab-env` (tiene que llamarse exactamente así, el `Jenkinsfile` lo busca con ese nombre)
5. Guarda.

## 3. Crear el pipeline

1. En Jenkins: **Nueva tarea → Pipeline**, nombre `prestalab`.
2. En **Pipeline**:
   - **Definition:** Pipeline script from SCM
   - **SCM:** Git
   - **Repository URL:** la URL del repositorio
   - **Credentials:** las de GitHub (si el repo es privado)
   - **Branch Specifier:** `*/test`
   - **Script Path:** `Jenkinsfile`
3. Si quieres que corra solo al hacer push o merge a `test`:
   - En **Build Triggers** marca **GitHub hook trigger for GITScm polling**.
   - En GitHub: **Settings → Webhooks → Add webhook**, con Payload URL `http://IP_DE_LA_EC2:8080/github-webhook/` y Content type `application/json`.
4. Dale **Construir ahora**.

El pipeline hace esto:

1. **Detener servicios:** `docker compose down`. No borra el volumen, así que los datos de MySQL se conservan.
2. **Eliminar imágenes:** borra solo las imágenes de PrestaLab, no la de MySQL.
3. **Construir proyecto:** `docker compose build --no-cache`.
4. **Levantar servicios:** `docker compose up -d`. MySQL arranca primero y el back espera a que esté sano.
5. **Verificar:** espera hasta que `/health` del back responda. Si no responde, muestra los logs del back y marca el build como fallido.

## 4. Publicar con HTTPS en el nginx de la EC2

En el `default.conf` del contenedor `nginx` (en PMNG está en `~/environment/nginx/default.conf`), dentro del bloque `server` que escucha en `443 ssl`, agrega:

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

Nota: `proxy_pass` va **sin** `/` al final, para que nginx conserve la ruta completa.

Después reinicia nginx (con `reload` no toma el archivo nuevo porque está montado como archivo suelto):

```bash
cd ~/environment
docker exec nginx nginx -t
docker compose restart nginx
```

Abre `https://tudominio.duckdns.org/prestalab/`.

## 5. Comprobar que todo funciona

En la EC2, uno por uno:

```bash
docker ps
docker network inspect prestalab-net
curl -s localhost:8090/health
curl -s https://tudominio.duckdns.org/prestalab-api/health
```

## 6. Problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| El pipeline falla en `credentials('prestalab-env')` | No existe la credencial o tiene otro ID | Créala como en el paso 2 con el ID `prestalab-env` |
| `permission denied ... docker.sock` | El usuario `jenkins` no está en el grupo `docker` | `sudo usermod -aG docker jenkins` y reinicia Jenkins |
| El back se reinicia en bucle | `ENV_JWT_SECRET` tiene menos de 32 caracteres, o la URL de la base está mal | Revisa `docker logs prestalab-back` |
| 502 en `/prestalab-api/` | El back no ha terminado de arrancar, o el puerto en nginx está mal | Espera unos segundos y revisa que `proxy_pass` apunte al 5174 |
| La página sale en blanco | Falta el bloque `/prestalab/` en nginx, o se usó `nginx -s reload` | Agrega el bloque y usa `docker compose restart nginx` |
| No hay memoria al construir | La EC2 tiene poca RAM y Jenkins también la usa | Construye con Jenkins apagado, o usa una instancia más grande |
| Se perdieron los datos | Se corrió `docker compose down -v` | No uses `-v`, ese flag borra el volumen de MySQL |
