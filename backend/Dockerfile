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
# Tune JVM for Render free tier (512 MB RAM, fractional CPU) for faster startup and lower memory use
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70.0 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dserver.port=${PORT} -jar /app/app.jar"]
