# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
# Build
./gradlew clean build

# Build JAR (for Docker)
./gradlew clean bootJar

# Run application
./gradlew bootRun

# Run tests
./gradlew test

# Run a single test class
./gradlew test --tests "com.project.game.MainApplicationTests"
```

## Tech Stack

- Java 17 / Spring Boot 3.5.9 / Gradle
- MySQL (JPA with `ddl-auto=validate` - schema managed by `init.sql`)
- Redis (room state, session management, game actions)
- WebSocket with STOMP (SockJS) for real-time game communication
- LiveKit for WebRTC video/audio
- JWT authentication (access + refresh tokens)
- AWS S3 (or MinIO locally) for storage
- Swagger/OpenAPI for API documentation (`/swagger-ui/**`)

## Architecture Overview

### Package Structure
- `com.project.controller` - REST and WebSocket endpoints
- `com.project.service` - Business logic
- `com.project.repository` - JPA and Redis data access
- `com.project.domain` - JPA entities and Redis DTOs
- `com.project.dto` - Request/Response DTOs
- `com.project.config` - Spring configuration (Security, WebSocket, Redis, Swagger)
- `com.project.common` - Shared utilities (ApiResponse, auth filters, exception handlers)

### Game System
This is a multiplayer social deduction game (Mafia-style) with roles:
- **ALIEN** - Hidden enemy (1-2 players based on player count)
- **HUMAN** - Standard crew member
- **SYSTEM_ENGINEER** - Special human role
- **VIDEO_ENGINEER** - Can use CCTV at night to detect aliens
- **PIRATE** - Can shoot during the day

Game phases cycle: DAY -> NIGHT -> DEFENSE -> DAY (with turn increment)

### Key Services
- `RoomService` - Room CRUD, player join/leave, host delegation
- `GamePhaseService` - Phase state machine with scheduled transitions (5s intervals)
- `RoomConnectionService` - WebSocket connection handling
- `RoomBroadcastService` - STOMP message broadcasting
- `LiveKitService` - WebRTC token generation

### Redis Data Model (in `RedisRoomRepository`)
- `room:{roomId}:info` - Room metadata (RoomInfo)
- `room:{roomId}:players` - Hash of userId -> RoomPlayer
- `room:{roomId}:actions:{turn}` - Game actions per turn
- `room:{roomId}:defense:{turn}` - Defense votes per turn
- `socket:{sessionId}` - WebSocket session mapping

### WebSocket Topics
- `/topic/room/{roomId}` - Public room broadcast
- `/topic/room/{roomId}/{accessToken}` - Private messages (roles, action results)
- `/topic/connect-response/{userId}` - Connection response

### WebSocket Destinations (client -> server)
- `/app/room/{roomId}/connect` - Join room
- `/app/rooms/start/{roomId}` - Start game (host only)
- `/app/room/ready/{roomId}` - Toggle ready state
- `/app/room/{roomId}/leave` - Leave room
- `/app/game/action/pirate/{roomId}` - Pirate shoot action
- `/app/game/action/cctv/{roomId}` - Video engineer CCTV action

## Configuration

Environment variables (with defaults in `application.properties`):
- `MYSQL_HOST`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
- `JWT_SECRET`, `JWT_ACCESS_EXPIRATION`, `JWT_REFRESH_EXPIRATION`
- `S3_ENDPOINT`, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`

Database schema is managed via `src/main/resources/init.sql`.
