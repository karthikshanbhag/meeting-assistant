import { AIService } from './ai';

describe('AIService Grounding Validation', () => {
  let aiService: AIService;

  beforeEach(() => {
    aiService = new AIService();
  });

  it('should clean and remove citations with timestamps that do not exist in the transcript', async () => {
    const transcript = [
      { timestamp: '00:10', speaker: 'Alice', text: 'Let us launch next Friday.' },
      { timestamp: '00:20', speaker: 'Bob', text: 'I will prepare the release notes.' },
    ];
    const participants = ['alice@example.com', 'bob@example.com'];

    // Mock response returned by Gemini containing a hallucinated timestamp "00:45"
    const rawAiResponse = {
      summary: [
        { text: 'Launch is set for Friday.', citations: [{ timestamp: '00:10' }, { timestamp: '00:45' }] }
      ],
      decisions: [],
      actionItems: [],
      followUps: []
    };

    // Access the private validation guard method using type casting
    const result = (aiService as any).validateAndGroundAIResponse(rawAiResponse, participants, transcript);

    expect(result.summary[0].citations).toHaveLength(1);
    expect(result.summary[0].citations[0].timestamp).toBe('00:10');
  });

  it('should map assignee names to valid participant email addresses', async () => {
    const transcript = [
      { timestamp: '00:20', speaker: 'Bob', text: 'I will prepare the release notes.' }
    ];
    const participants = ['alice@example.com', 'bob@example.com'];

    const rawAiResponse = {
      summary: [],
      decisions: [],
      actionItems: [
        {
          task: 'Prepare release notes',
          assignee: 'Bob', // Name only
          dueDate: '2026-06-12',
          citations: [{ timestamp: '00:20' }]
        }
      ],
      followUps: []
    };

    const result = (aiService as any).validateAndGroundAIResponse(rawAiResponse, participants, transcript);

    expect(result.actionItems).toHaveLength(1);
    expect(result.actionItems[0].assignee).toBe('bob@example.com');
  });

  it('should fallback to 7 days from today if AI returns an invalid due date', async () => {
    const transcript = [
      { timestamp: '00:20', speaker: 'Bob', text: 'I will prepare the release notes.' }
    ];
    const participants = ['bob@example.com'];

    const rawAiResponse = {
      summary: [],
      decisions: [],
      actionItems: [
        {
          task: 'Prepare release notes',
          assignee: 'bob@example.com',
          dueDate: 'invalid-date-format', // invalid
          citations: [{ timestamp: '00:20' }]
        }
      ],
      followUps: []
    };

    const result = (aiService as any).validateAndGroundAIResponse(rawAiResponse, participants, transcript);

    expect(result.actionItems).toHaveLength(1);
    
    // The date should be parseable and valid
    const parsedDate = Date.parse(result.actionItems[0].dueDate);
    expect(isNaN(parsedDate)).toBe(false);
    
    const expectedDefault = new Date();
    expectedDefault.setDate(expectedDefault.getDate() + 7);
    const expectedString = expectedDefault.toISOString().split('T')[0];
    expect(result.actionItems[0].dueDate).toBe(expectedString);
  });
});
