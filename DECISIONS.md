# Technical Decisions

This document outlines the architectural decisions and choices I made while developing the Meeting Intelligence Service.

---

## 1. Backend Framework: NestJS
I selected NestJS as the core framework. 

- **Rationale**: 
  I wanted a clean, modular structure that keeps business logic decoupled from HTTP handlers. NestJS provides dependency injection, built-in task scheduling (`@nestjs/schedule`), a robust piping mechanism for input validation (`class-validator`), and clean Swagger documentation decorators out of the box.
- **Alternatives Considered**: 
  - *Express with TypeScript*: While Express is highly flexible, configuring validation, error filters, and scheduling manually often leads to fragmented boilerplates in larger projects.
  - *FastAPI*: Although FastAPI is strong for AI prototyping, I decided on TypeScript to maintain stack consistency with Node-based setups.
- **Trade-offs**: 
  NestJS has a slightly larger footprint and more abstractions than Express, but it makes the codebase significantly easier to extend, read, and test.

---

## 2. Database & ORM: PostgreSQL + TypeORM
I chose PostgreSQL as the relational database, coupled with TypeORM.

- **Rationale**: 
  - Our domain entities (`User`, `Meeting`, `ActionItem`, `ReminderHistory`) have clear relational associations.
  - PostgreSQL offers robust native `JSONB` support, which is ideal for storing rich meeting transcripts and structured AI summaries directly on the records without needing heavy SQL join tables.
  - TypeORM integrates natively with NestJS, allowing me to define database entities using TypeScript decorators that align with the framework's style.
- **Alternatives Considered**: 
  - *Prisma ORM*: Prisma is excellent, but TypeORM's decorator-based classes keep entity definition self-contained in standard Nest module folder structures.
  - *MongoDB*: While MongoDB is a natural fit for transcripts, it lacks the relational constraints and transaction safety useful for logging reminder history.
- **Trade-offs**: 
  TypeORM migrations require more management than Prisma, but using `synchronize: true` for development makes it easy to run local and deploy-time schema updates for assessment.

---

## 3. Authentication: JWT (JSON Web Tokens)
I implemented JWT-based stateless authentication to protect the API routes.

- **Rationale**: 
  JWTs provide a simple, stateless security mechanism that requires no database lookups or Redis caches to verify incoming requests. User information (ID and email) is safely encoded in the token, which is extracted by a custom passport guard.
- **Alternatives Considered**: 
  - *Session-Based Cookies*: Require maintaining session storage on the server-side, which increases infrastructure complexity for API-only services.
- **Trade-offs**: 
  Tokens cannot be easily invalidated on-demand before they expire. However, for a service of this scope, setting a short token expiration (e.g., 24 hours) is a standard and safe trade-off.

---

## 4. Notifications: Discord Webhook
I chose Discord Webhooks as the external alert integration.

- **Rationale**: 
  Discord webhooks are free, require zero OAuth setup or user directories, support clean rich embeds, and are extremely reliable to fire using native fetch requests. This satisfies Hintro's external integration check without requiring sandbox email domain verifications or complex API developer accounts.
- **Alternatives Considered**: 
  - *Slack Webhook*: Extremely similar setup, but Discord is slightly easier for public testing since anybody can spin up a channel and get a webhook URL instantly.
  - *SendGrid / Resend*: Require verified sender domains to prevent spam delivery, which blocks immediate sandbox testing.
- **Trade-offs**: 
  While Discord is a chat platform, the webhook protocol behaves identically to Slack, allowing the underlying notification service to be easily refactored for Slack or Teams.

---

## 5. Traceability: AsyncLocalStorage
I used Node.js's native `AsyncLocalStorage` to propagate request-level trace IDs.

- **Rationale**: 
  I wanted to satisfy Hintro's trace ID logging requirement without polluting every function signature from controllers to services with a `traceId` argument. By wrapping requests in an `AsyncLocalStorage` context at the middleware level, the custom logger can dynamically fetch the active trace ID from anywhere in the call stack.
- **Trade-offs**: 
  None. `AsyncLocalStorage` is a core Node API with negligible performance overhead.
