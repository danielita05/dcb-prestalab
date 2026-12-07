pipeline {
    agent any
    environment {
        COMPOSE_FILE = 'docker-compose.yml'
        ENV_FILE = credentials('prestalab-env')
    }
    stages {
        stage('Ambiente') {
            steps {
                script {
                    if (env.JOB_NAME == 'prestalab-test') {
                        env.COMPOSE_PROJECT_NAME = 'prestalab-test'
                        env.ENV_SUFFIX = '-test'
                        env.ENV_FRONT_PORT = '5184'
                        env.ENV_DB_URL = 'jdbc:mysql://mysql-db:3306/prestalab_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=America/Mexico_City'
                        env.ENV_CORS_ORIGINS = 'https://jid-equipo-devops-test.duckdns.org'
                    } else {
                        env.COMPOSE_PROJECT_NAME = 'prestalab'
                        env.ENV_SUFFIX = ''
                    }
                    echo "Ambiente: ${env.COMPOSE_PROJECT_NAME}"
                }
            }
        }
        stage('Pruebas') {
            steps {
                echo 'Ejecutando pruebas del back...'
                sh '''
                    docker run --rm -e MAVEN_OPTS=-Xmx512m -v "$WORKSPACE/service":/src:ro -v prestalab-m2:/root/.m2 maven:3.9-eclipse-temurin-21 sh -c "cp -r /src /app && cd /app && mvn -B test"
                '''
            }
        }
        stage('Detener servicios') {
            steps {
                echo 'Deteniendo contenedores...'
                sh '''
                    docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} down
                '''
            }
        }
        stage('Eliminar imagenes') {
            steps {
                echo 'Eliminando imagenes anteriores...'
                sh '''
                    IMAGES=$(docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} config --images | grep prestalab || true)
                    for IMAGE in $IMAGES; do
                        echo "Eliminando imagen $IMAGE..."
                        docker rmi "$IMAGE" || true
                    done
                '''
            }
        }
        stage('Construir proyecto') {
            steps {
                echo 'Construyendo nuevas imagenes...'
                sh '''
                    docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} build --no-cache
                '''
            }
        }
        stage('Preparar base de datos') {
            when {
                expression { env.ENV_SUFFIX == '-test' }
            }
            steps {
                echo 'Creando la base prestalab_test si no existe...'
                sh '''
                    echo "CREATE DATABASE IF NOT EXISTS prestalab_test; GRANT ALL PRIVILEGES ON prestalab_test.* TO 'prestalab'@'%';" | docker exec -i mysql-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD"'
                '''
            }
        }
        stage('Levantar servicios') {
            steps {
                echo 'Levantando contenedores...'
                sh '''
                    docker compose -p ${COMPOSE_PROJECT_NAME} -f ${COMPOSE_FILE} --env-file ${ENV_FILE} up -d
                '''
            }
        }
        stage('Verificar') {
            steps {
                echo 'Esperando a que el back responda...'
                sh '''
                    for i in $(seq 1 30); do
                        if docker exec prestalab-front${ENV_SUFFIX} wget -qO- http://prestalab-back:8080/health > /dev/null 2>&1; then
                            echo "PrestaLab esta arriba"
                            exit 0
                        fi
                        sleep 5
                    done
                    echo "El back no respondio a tiempo"
                    docker logs --tail 50 prestalab-back${ENV_SUFFIX}
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            echo 'Ejecucion del pipeline finalizada'
        }
        failure {
            echo 'Error en la ejecucion del pipeline'
        }
    }
}
