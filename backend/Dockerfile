# Imagem do backend (Render, Cloud Run ou qualquer plataforma de containers). Build: docker build -t rolo-futil-backend backend/

# --- build: compila o jar com o Maven Wrapper do projeto ---
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY mvnw pom.xml ./
COPY .mvn .mvn
# baixa as dependências numa camada própria (só refaz quando o pom.xml muda)
RUN ./mvnw -q -B dependency:go-offline
COPY src src
RUN ./mvnw -q -B -DskipTests package \
 && java -Djarmode=tools -jar target/*.jar extract --layers --launcher --destination /app

# --- runtime: só a JRE e o app, em camadas (dependências mudam pouco, o código muda sempre) ---
FROM eclipse-temurin:21-jre
RUN useradd --system --uid 1001 app
WORKDIR /app
COPY --from=build /app/dependencies/ ./
COPY --from=build /app/spring-boot-loader/ ./
COPY --from=build /app/snapshot-dependencies/ ./
COPY --from=build /app/application/ ./
USER app

ENV SPRING_PROFILES_ACTIVE=prod
# Memória proporcional ao limite do container; JIT e GC leves para subir rápido quando o backend acorda
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Djava.awt.headless=true"
EXPOSE 8080
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
