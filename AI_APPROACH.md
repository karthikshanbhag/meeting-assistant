# AI Integration & Grounding Strategy

This document describes the approach I implemented to integrate the Gemini API and ensure accurate, grounded insights from meeting transcripts.

---

## 1. Prompt Design & Structured JSON Outputs
To extract insights reliably, I utilized the Google Gemini SDK (`gemini-2.5-flash` model) configured with structured schema outputs:

- **Response Type**: Enforced `application/json` output.
- **Strict Response Schema**: Passed a JSON schema representing the `AnalysisResponse` structure (containing arrays for summary, decisions, actionItems, and followUps). This prevents the LLM from adding conversational preambles or markdown block wrappers.
- **System Instructions**: Set strict contextual instructions telling the model to act as a focused meeting analyst, forbidding the creation of any information not present in the transcript.

---

## 2. Citation Strategy & Transcript Grounding
To meet the grounding requirement, the prompt requires that every generated point contains a `citations` array with one or more `{ "timestamp": "MM:SS" }` entries:
- Citations must map to the exact timestamps in the transcript where the dialogue occurred.
- Action item assignees must be mapped directly to meeting participants.

---

## 3. Backend Verification Guard
Even with strict prompt boundaries, LLMs can hallucinate timestamps or names. To guarantee reliability, I implemented a post-processing verification guard in the backend service (`AIService.validateAndGroundAIResponse`):

1. **Citation Verification**: The guard builds a Set of all valid timestamps from the provided transcript. If the LLM generates a citation referencing a timestamp that does not exist in the source transcript, the guard filters it out.
2. **Assignee Email Mapping**: When the LLM extracts an assignee name (like "Alice"), the guard runs a fuzzy search against the meeting's participant email list (like "alice@example.com") to resolve it to a valid, contactable email.
3. **Due Date Normalization**: If the LLM extracts an invalid date or fails to find one, the guard automatically falls back to exactly 7 days from the current date in YYYY-MM-DD format.

These rules ensure that the database is never populated with hallucinated data, preventing failures down the line.

---

## 4. Offline Fallback Parser
To support offline development and testing, if the `GEMINI_API_KEY` is not present, the service automatically routes analysis requests to a local rule-based parser. The local parser scans the transcript text for action keywords (like "I will", "launch", "decided", etc.) to generate grounded summaries, decisions, and action items complete with valid transcript citations.
