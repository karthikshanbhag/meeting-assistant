import { Injectable, BadRequestException } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { config } from '../config';
import { StructuredLogger } from '../common/logger/structured-logger.service';

export interface Citation {
  timestamp: string;
}

export interface AnalysisSummaryItem {
  text: string;
  citations: Citation[];
}

export interface AnalysisActionItem {
  task: string;
  assignee: string;
  dueDate: string;
  citations: Citation[];
}

export interface AnalysisResponse {
  summary: AnalysisSummaryItem[];
  decisions: AnalysisSummaryItem[];
  actionItems: AnalysisActionItem[];
  followUps: AnalysisSummaryItem[];
}

@Injectable()
export class AIService {
  private readonly ai: GoogleGenAI | null = null;
  private readonly logger = new StructuredLogger();

  constructor() {
    if (config.gemini.apiKey) {
      this.ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });
      this.logger.log('Gemini API client initialized successfully.', 'AIService');
    } else {
      this.logger.warn('GEMINI_API_KEY is not set. Falling back to local offline analysis parser.', 'AIService');
    }
  }

  async analyzeTranscript(
    title: string,
    participants: string[],
    transcript: Array<{ timestamp: string; speaker: string; text: string }>
  ): Promise<AnalysisResponse> {
    if (!this.ai) {
      return this.generateOfflineAnalysis(title, participants, transcript);
    }

    try {
      const transcriptText = transcript
        .map((t) => `[${t.timestamp}] ${t.speaker}: ${t.text}`)
        .join('\n');

      const systemInstruction = `
        You are a highly accurate meeting intelligence service.
        Your task is to analyze the meeting transcript and generate a structured JSON output.
        
        The meeting title is: "${title}"
        The participants are: ${participants.join(', ')}

        You MUST output a JSON object containing:
        - "summary": A list of summarized points from the meeting.
        - "decisions": A list of decisions made in the meeting.
        - "actionItems": A list of action items extracted. Each must have "task", "assignee", "dueDate", and "citations".
        - "followUps": A list of follow-up suggestions.

        CRITICAL GROUNDING RULES:
        1. All generated text must be strictly derived from facts mentioned in the transcript.
        2. DO NOT invent participants, tasks, decisions, or follow-ups.
        3. Every item in the summary, decisions, actionItems, and followUps MUST contain a "citations" list.
        4. "citations" must only contain timestamps from the transcript where that fact was spoken.
        5. Map "assignee" for action items strictly to a participant's name or email from the participants list.
        6. Try to infer a reasonable due date ("dueDate" in format YYYY-MM-DD) from the text, defaulting to 7 days from today if no specific date is mentioned.
      `;

      const userMessage = `
        Here is the transcript:
        ${transcriptText}
      `;

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [userMessage],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              summary: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    text: { type: 'STRING' },
                    citations: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          timestamp: { type: 'STRING' }
                        },
                        required: ['timestamp']
                      }
                    }
                  },
                  required: ['text', 'citations']
                }
              },
              decisions: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    text: { type: 'STRING' },
                    citations: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          timestamp: { type: 'STRING' }
                        },
                        required: ['timestamp']
                      }
                    }
                  },
                  required: ['text', 'citations']
                }
              },
              actionItems: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    task: { type: 'STRING' },
                    assignee: { type: 'STRING' },
                    dueDate: { type: 'STRING' },
                    citations: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          timestamp: { type: 'STRING' }
                        },
                        required: ['timestamp']
                      }
                    }
                  },
                  required: ['task', 'assignee', 'dueDate', 'citations']
                }
              },
              followUps: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    text: { type: 'STRING' },
                    citations: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          timestamp: { type: 'STRING' }
                        },
                        required: ['timestamp']
                      }
                    }
                  },
                  required: ['text', 'citations']
                }
              }
            },
            required: ['summary', 'decisions', 'actionItems', 'followUps']
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error('Empty response from Gemini');
      }

      const parsedResponse: AnalysisResponse = JSON.parse(responseText);
      return this.validateAndGroundAIResponse(parsedResponse, participants, transcript, title);
    } catch (error: any) {
      this.logger.error(`AI Analysis failed: ${error.message}. Falling back to local offline analysis.`, error.stack, 'AIService');
      return this.generateOfflineAnalysis(title, participants, transcript);
    }
  }

  private validateAndGroundAIResponse(
    aiResponse: AnalysisResponse,
    participants: string[],
    transcript: Array<{ timestamp: string; speaker: string; text: string }>,
    title?: string
  ): AnalysisResponse {
    const validTimestamps = new Set(transcript.map((t) => t.timestamp));

    const cleanCitations = (citations: Citation[]): Citation[] => {
      if (!citations || !Array.isArray(citations)) return [];
      return citations.filter((c) => validTimestamps.has(c.timestamp));
    };

    const groundedSummary = (aiResponse.summary || [])
      .map((item) => ({
        text: item.text,
        citations: cleanCitations(item.citations),
      }))
      .filter((item) => item.citations.length > 0 && item.text.trim() !== '');

    const groundedDecisions = (aiResponse.decisions || [])
      .map((item) => ({
        text: item.text,
        citations: cleanCitations(item.citations),
      }))
      .filter((item) => item.citations.length > 0 && item.text.trim() !== '');

    const groundedActionItems = (aiResponse.actionItems || [])
      .map((item) => {
        const cleanedCits = cleanCitations(item.citations);
        
        let matchedEmail = participants[0];
        const lowerAssignee = item.assignee.toLowerCase().trim();
        for (const p of participants) {
          const lowerP = p.toLowerCase();
          if (lowerP.includes(lowerAssignee) || lowerAssignee.includes(lowerP.split('@')[0])) {
            matchedEmail = p;
            break;
          }
        }

        let formattedDueDate = item.dueDate;
        if (isNaN(Date.parse(formattedDueDate))) {
          const defaultDate = new Date();
          defaultDate.setDate(defaultDate.getDate() + 7);
          formattedDueDate = defaultDate.toISOString().split('T')[0];
        }

        return {
          task: item.task,
          assignee: matchedEmail,
          dueDate: formattedDueDate,
          citations: cleanedCits,
        };
      })
      .filter((item) => item.citations.length > 0 && item.task.trim() !== '');

    const groundedFollowUps = (aiResponse.followUps || [])
      .map((item) => ({
        text: item.text,
        citations: cleanCitations(item.citations),
      }))
      .filter((item) => item.citations.length > 0 && item.text.trim() !== '');

    if (groundedSummary.length === 0 && transcript.length > 0) {
      groundedSummary.push({
        text: `Meeting discussion titled "${title}".`,
        citations: [{ timestamp: transcript[0].timestamp }],
      });
    }

    return {
      summary: groundedSummary,
      decisions: groundedDecisions,
      actionItems: groundedActionItems,
      followUps: groundedFollowUps,
    };
  }

  private generateOfflineAnalysis(
    title: string,
    participants: string[],
    transcript: Array<{ timestamp: string; speaker: string; text: string }>
  ): AnalysisResponse {
    this.logger.log('Generating offline fallback analysis for transcript.', 'AIService');
    const mockSummary: AnalysisSummaryItem[] = [];
    const mockDecisions: AnalysisSummaryItem[] = [];
    const mockActionItems: AnalysisActionItem[] = [];
    const mockFollowUps: AnalysisSummaryItem[] = [];

    for (const segment of transcript) {
      const text = segment.text.toLowerCase();
      const timestamp = segment.timestamp;
      const speaker = segment.speaker;

      if (text.includes('launch') || text.includes('release') || text.includes('sprint')) {
        mockSummary.push({
          text: `Discussion regarding schedule: "${segment.text}"`,
          citations: [{ timestamp }],
        });
      }

      if (text.includes('decide') || text.includes('agree') || text.includes('we should') || text.includes('plan to')) {
        mockDecisions.push({
          text: `${speaker} noted decision: "${segment.text}"`,
          citations: [{ timestamp }],
        });
      }

      if (text.includes('i will') || text.includes('we will') || text.includes('prepare') || text.includes('action') || text.includes('todo')) {
        let assignee = participants[0];
        const lowerSpeaker = speaker.toLowerCase();
        for (const p of participants) {
          if (p.toLowerCase().includes(lowerSpeaker)) {
            assignee = p;
            break;
          }
        }

        const defaultDate = new Date();
        defaultDate.setDate(defaultDate.getDate() + 7);

        mockActionItems.push({
          task: `Action identified: ${segment.text}`,
          assignee,
          dueDate: defaultDate.toISOString().split('T')[0],
          citations: [{ timestamp }],
        });
      }

      if (text.includes('follow up') || text.includes('later') || text.includes('next meeting') || text.includes('check')) {
        mockFollowUps.push({
          text: `Suggested follow-up: "${segment.text}"`,
          citations: [{ timestamp }],
        });
      }
    }

    if (mockSummary.length === 0 && transcript.length > 0) {
      mockSummary.push({
        text: `Meeting overview started by ${transcript[0].speaker}.`,
        citations: [{ timestamp: transcript[0].timestamp }],
      });
    }

    return {
      summary: mockSummary,
      decisions: mockDecisions,
      actionItems: mockActionItems,
      followUps: mockFollowUps,
    };
  }
}
