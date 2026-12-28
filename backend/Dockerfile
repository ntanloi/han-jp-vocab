# syntax=docker/dockerfile:1

FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY maven-settings.xml /root/.m2/settings.xml
COPY pom.xml .
RUN mvn -B -Dmaven.artifact.threads=2 dependency:go-offline || true

COPY src ./src
RUN mvn -B -Dmaven.artifact.threads=2 package

FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/target/*.jar /app/app.jar

USER app

ENV PORT=8080
# Limit JVM heap for Render free tier (512 MB RAM)
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dserver.port=${PORT} -jar /app/app.jar"]
