# Changelog

All notable changes to the Meeting Intelligence Service are documented in this file.

---

## [1.0.0] - 2026-06-05

### Added
- Scaffolded NestJS application structure.
- Configured Docker Compose for local PostgreSQL database.
- Added AsyncLocalStorage middleware to inject and track trace IDs on all requests.
- Implemented structured JSON logging mapped to the active trace context.
- Configured global exception filters and response interceptors to standardize error and success structures.
- Modeled TypeORM entities: User, Meeting, ActionItem, and ReminderHistory.
- Implemented JWT-based Passport authentication and bcrypt password hashing.
- Integrated Google Gemini API using structured schema outputs.
- Developed a post-processing verification guard to enforce citation validation and date fallbacks.
- Built meeting CRUD operations with pagination.
- Added background schedule for checking overdue action items with a 24-hour notification rate limit.
- Implemented Discord Webhook client for overdue notifications.
- Added dynamically generated Swagger documentation at `/api-docs`.
- Wrote Jest unit tests verifying grounding guards and reminder deduplication.
