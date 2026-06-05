# Meeting Intelligence Service

This repository contains my implementation of the Hintro backend assignment for the Meeting Intelligence Service. It is built using NestJS, TypeORM, and PostgreSQL, and integrates with the Google Gemini API to extract grounded insights and action items from transcripts.

## Tech Stack
- Framework: NestJS (TypeScript)
- ORM: TypeORM
- Database: PostgreSQL (with local Docker Compose support)
- AI SDK: Google Gen AI SDK (Gemini 2.5 Flash model)
- Authentication: JWT with Passport passport-jwt strategy
- Task Scheduling: Built-in NestJS scheduler (@nestjs/schedule)
- API Docs: Swagger OpenAPI integration

---

## Local Setup

### 1. Prerequisites
- Node.js (v18 or higher)
- Docker and Docker Compose

### 2. Install Dependencies
Run the install command to fetch packages:
```bash
npm install
```

### 3. Environment Config
Copy the example environment template to create your `.env` file:
```bash
cp .env.example .env
```
Open the `.env` file and configure:
- `DATABASE_URL`: PostgreSQL connection string (defaults to local docker postgres)
- `JWT_SECRET`: Secret key for JWT generation
- `GEMINI_API_KEY`: Your Gemini API key. If left blank, the application automatically runs in offline mode using a local regex-based parser, so the endpoints can be tested fully without an active API key.
- `DISCORD_WEBHOOK_URL`: Discord webhook to receive overdue item notifications.

### 4. Run PostgreSQL Database
Start the database container locally:
```bash
docker compose up -d
```

### 5. Running the API Server
Start the development server:
```bash
npm run start:dev
```
Or run the production build:
```bash
npm run build
npm run start:prod
```

### 6. Running Tests
Run the Jest test suite:
```bash
npm run test
```

---

## API Routes & Docs

Once the server starts, interactive Swagger docs are hosted at:
`http://localhost:3000/api-docs`

Exposed Endpoints:
- `GET /health`: Checks system health status.
- `GET /api/evaluation`: Assessor metadata payload.
- `POST /api/auth/register`: Create a user account.
- `POST /api/auth/login`: Authenticate and receive a JWT.
- `POST /api/meetings`: Save a meeting transcript.
- `GET /api/meetings`: List user meetings (supports pagination).
- `GET /api/meetings/:id`: Fetch meeting detail and generated insights.
- `POST /api/meetings/:id/analyze`: Run AI grounding analysis on a transcript.
- `GET /api/action-items`: List and filter action items.
- `PATCH /api/action-items/:id/status`: Update status (PENDING, IN_PROGRESS, COMPLETED).
- `GET /api/action-items/overdue`: List overdue action items.
- `POST /api/action-items/reminders/trigger`: Manually run the overdue notifier immediately.

---

## Response Structure

Success Response Format:
```json
{
  "traceId": "7f87a8b0-ca12-4cf3-a78b-3e5e1e6b9c9f",
  "success": true,
  "data": {
    "id": "e00ebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    "title": "Sprint Planning",
    "participants": ["alice@example.com", "bob@example.com"],
    "meetingDate": "2026-05-20T10:00:00.000Z",
    "transcript": [
      { "timestamp": "00:10", "speaker": "John", "text": "We should launch next Friday." }
    ]
  }
}
```

Error Response Format:
```json
{
  "traceId": "a92e352b-45cf-4dfd-bde9-bf39c63d551e",
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is required"
  }
}
```
