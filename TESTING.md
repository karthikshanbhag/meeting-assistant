# Testing Documentation

This document describes the testing scenarios, automated unit tests, and edge cases I handled to ensure the reliability of the service.

---

## 1. Automated Unit Tests
I wrote unit tests using Jest to verify the grounding parser and overdue reminder scheduler.

### A. AI Grounding and Verification (`ai.spec.ts`)
- **Citation Filtering**: Verifies that citations referencing timestamps not present in the transcript are stripped out.
- **Fuzzy Assignee Mapping**: Verifies that name-based assignees (like "Bob") are resolved to participant emails (like "bob@example.com").
- **Date Fallbacks**: Verifies that malformed due date formats are caught and replaced with a default date (7 days from execution).

### B. Overdue Notifier (`reminder.spec.ts`)
- **Anti-Spam Guard**: Verifies that if a successful notification was sent for an action item within the last 24 hours, the scheduler skips that item.
- **Notification Logs**: Verifies that every notification attempt creates a database audit entry in `ReminderHistory`.

To run the automated tests:
```bash
npm run test
```

---

## 2. Manual Verification (via Swagger UI)

I tested the complete API flow using the Swagger UI interactive documentation at `http://localhost:3000/api-docs`:

### A. Authentication Flow
- Registered a user via `POST /api/auth/register`.
- Logged in via `POST /api/auth/login` to retrieve the JWT token.
- Tested accessing protected routes without a bearer token (correctly returns `401 Unauthorized`).

### B. Meeting Management & Analysis
- Created a meeting with a transcript using the bearer token.
- Called `/api/meetings/:id/analyze` to trigger the grounding parser.
- Inspected the meeting details to verify that summaries, decisions, and action items were created with valid citations.

### C. Overdue Scanner Trigger
- Created a past-due action item.
- Called the manual trigger endpoint `POST /api/action-items/reminders/trigger`.
- Verified in the application logs that the formatted Discord payload was generated, and audited the database to ensure the `ReminderHistory` log was written.

---

## 3. Edge Cases Handled
- **Missing API Keys**: If `GEMINI_API_KEY` is not set, the service switches to the local rule-based parser rather than failing.
- **Database SSL Connections**: Added automatic SSL validation for platforms like Render and Supabase where database connections force SSL.
- **Route Collisions**: Placed the `/api/action-items/overdue` endpoint before parameterized routes like `/api/action-items/:id` to prevent route handler parameter mismatches.
