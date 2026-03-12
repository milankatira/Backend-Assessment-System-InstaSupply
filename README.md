# Backend Assessment System

This project is a technical assessment implementation for a backend developer position. It features a Node.js-based system with three interconnected services: an **Upload API**, a **Fetch API**, and a **Kafka Consumer Service**.

## Technology Stack

- **Node.js** (TypeScript, Express)
- **PostgreSQL** (Relational Database)
- **Redis** (Caching Layer)
- **Kafka** (Event-Driven Messaging)
- **Docker & Docker Compose** (Infrastucture)
- **Jest** (Unit Testing)

## Architecture Overview

### System Diagram

```mermaid
graph TD
    Client[Client / curl] -->|POST /upload| UploadAPI[Upload API]
    Client -->|GET /users| FetchAPI[Fetch API]

    subgraph "Infrastructure"
        DB[(PostgreSQL)]
        Cache[(Redis)]
        Broker{Kafka}
    end

    UploadAPI -->|1. Save/Upsert| DB
    UploadAPI -->|2. Publish Event| Broker

    Broker -->|3. Consume Event| Consumer[Kafka Consumer]
    Consumer -->|4. Update Cache| Cache

    FetchAPI -->|1. Try Cache| Cache
    FetchAPI -.->|2. Fallback| DB
```

### Data Flow

1.  **Upload API**: Accepts CSV files via REST. Validates and saves data to PostgreSQL (handling re-uploads via upsert). Publishes events to Kafka for each update.
2.  **Fetch API**: Retrieves all user records. Uses Redis for caching with a fallback to the database if the cache is empty.
3.  **Kafka Consumer**: A standalone service that listens to the Kafka topic. It updates the Redis cache whenever new data is uploaded.

### Sequence Diagram (Write Flow)

```mermaid
sequenceDiagram
    participant C as Client
    participant U as Upload API
    participant DB as PostgreSQL
    participant K as Kafka
    participant KC as Kafka Consumer
    participant R as Redis

    C->>U: POST /upload (CSV)
    loop Each Row
        U->>DB: UPSERT User Data
        U->>K: Publish 'USER_UPDATED'
    end
    U-->>C: 200 OK (Processed Count)

    K->>KC: Consume Event
    KC->>R: HSET User Cache
```

---

## Local Setup Instructions

### Prerequisites

- [Docker](https://www.docker.com/get-started) and [Docker Compose](https://docs.docker.com/compose/install/) installed on your machine.

### 1. Clone and Run

Simply run the following command from the project root:

```bash
docker-compose up --build
```

This will:

- Pull and start PostgreSQL, Redis, and Kafka.
- Build and start the Upload API (Port 4000), Fetch API (Port 4001), and Kafka Consumer.
- Initialize the database schema automatically.

### 2. Verify Services are Running

- **Upload API**: `http://localhost:4000/health`
- **Fetch API**: `http://localhost:4001/health`

---

## How to Test

### 1. Upload a CSV File

Use `curl` or Postman to upload the provided `sample.csv`:

```bash
curl -X POST -F "file=@sample.csv" http://localhost:4000/upload
```

**Expected Result**:

- The API returns a success message with the processed records.
- You should see logs in the `upload-api` container showing database persistence.
- You should see logs in the `kafka-consumer` container showing it received the event and updated Redis.

### 2. Fetch Records (Cache Check)

```bash
curl http://localhost:4001/users
```

**Expected Result**:

- First call: Might fetch from DB if the consumer hasn't finished, or from Cache if it has.
- Subsequent calls: Should show `"source": "cache"` in the JSON response.

### 3. Verify Cache Fallback

You can manually clear the Redis cache to see the fallback in action:

```bash
docker exec -it redis redis-cli FLUSHALL
curl http://localhost:3001/users
```

**Expected Result**:

- The API will show `"source": "database"` and then re-populate the cache for next time.

### 4. Re-upload (Graceful Handling)

Upload the same CSV again. The system will update existing records (upsert) based on the email address, ensuring no duplicate corruption occurs.

---

## Running Unit Tests

To run tests locally for each service:

```bash
# Upload API
cd upload-api && npm test

# Fetch API
cd fetch-api && npm test

# Kafka Consumer
cd kafka-consumer && npm test
```

---

## Deliverables Checklist

- [x] `docker-compose.yml` for full stack.
- [x] REST APIs for Upload and Fetch.
- [x] Kafka Producer and Consumer integration.
- [x] Redis Caching with fallback.
- [x] PostgreSQL persistence with upsert logic.
- [x] Unit tests for all components.
- [x] Environment variables configuration.
- [x] `README.md` with instructions.
