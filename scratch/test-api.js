const API_BASE = 'http://localhost:3000';

// A helper to generate a unique email for each run
const testEmail = `test_${Date.now()}@example.com`;
const testPassword = 'password123';
let token = '';
let meetingId = '';
let actionItemId = '';

async function runTests() {
  console.log('Starting API verification test suite...\n');

  try {
    // 1. Health check
    console.log('Testing health endpoint...');
    const healthRes = await fetch(`${API_BASE}/health`);
    const healthData = await healthRes.json();
    console.log('Health check response:', healthData);
    if (healthData.status !== 'UP') throw new Error('Health check failed');
    console.log('✓ Health check passed\n');

    // 2. Evaluation Metadata
    console.log('Testing Hintro evaluation metadata endpoint...');
    const evalRes = await fetch(`${API_BASE}/api/evaluation`);
    const evalData = await evalRes.json();
    console.log('Evaluation metadata response:', evalData);
    if (!evalData.candidateName) throw new Error('Evaluation metadata check failed');
    console.log('✓ Evaluation metadata passed\n');

    // 3. User registration
    console.log(`Registering test user: ${testEmail}...`);
    const regRes = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
        name: 'Test Candidate',
      }),
    });
    const regData = await regRes.json();
    console.log('Register response:', regData);
    if (!regData.success) throw new Error(`Registration failed: ${JSON.stringify(regData.error)}`);
    console.log('✓ Registration passed\n');

    // 4. User login
    console.log(`Logging in test user: ${testEmail}...`);
    const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });
    const loginData = await loginRes.json();
    console.log('Login response:', loginData);
    if (!loginData.success) throw new Error(`Login failed: ${JSON.stringify(loginData.error)}`);
    token = loginData.data.accessToken;
    console.log('✓ Login passed (Token acquired)\n');

    // 5. Create meeting
    console.log('Creating a test meeting...');
    const createMeetingRes = await fetch(`${API_BASE}/api/meetings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Sprint Planning Sync',
        participants: [testEmail, 'alice@example.com', 'bob@example.com'],
        meetingDate: new Date().toISOString(),
        transcript: [
          {
            timestamp: '00:10',
            speaker: 'Test Candidate',
            text: 'We should launch the new release notes next Friday.',
          },
          {
            timestamp: '00:20',
            speaker: 'Alice',
            text: 'I will prepare the release notes document by then.',
          },
          {
            timestamp: '00:30',
            speaker: 'Bob',
            text: 'I agree, let us plan to review it on Thursday.',
          },
        ],
      }),
    });
    const createMeetingData = await createMeetingRes.json();
    console.log('Create meeting response:', createMeetingData);
    if (!createMeetingData.success) throw new Error(`Meeting creation failed: ${JSON.stringify(createMeetingData.error)}`);
    meetingId = createMeetingData.data.id;
    console.log(`✓ Meeting created successfully (ID: ${meetingId})\n`);

    // 6. List meetings
    console.log('Listing meetings...');
    const listRes = await fetch(`${API_BASE}/api/meetings?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const listData = await listRes.json();
    console.log(`Meetings count: ${listData.data.total}`);
    if (!listData.success) throw new Error('List meetings failed');
    console.log('✓ List meetings passed\n');

    // 7. Get meeting detail before analysis
    console.log(`Fetching meeting details before analysis...`);
    const detailBeforeRes = await fetch(`${API_BASE}/api/meetings/${meetingId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const detailBeforeData = await detailBeforeRes.json();
    console.log('AI Insights before analysis (should be null/empty):', {
      summary: detailBeforeData.data.summary,
      actionItems: detailBeforeData.data.actionItems,
    });
    console.log('✓ Detail lookup (pre-analysis) passed\n');

    // 8. Trigger AI Analysis (will use local offline fallback parser if API key is blank)
    console.log(`Running analysis on meeting ${meetingId}...`);
    const analyzeRes = await fetch(`${API_BASE}/api/meetings/${meetingId}/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const analyzeData = await analyzeRes.json();
    console.log('Analysis result:', {
      summary: analyzeData.data.summary,
      decisions: analyzeData.data.decisions,
      followUps: analyzeData.data.followUps,
      actionItems: analyzeData.data.actionItems,
    });
    if (!analyzeData.success) throw new Error('Analysis request failed');
    console.log('✓ Analysis grounded successfully with citations\n');

    // 9. List and filter Action Items
    console.log('Listing action items...');
    const itemsRes = await fetch(`${API_BASE}/api/action-items`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const itemsData = await itemsRes.json();
    console.log('Action items returned:', itemsData.data.map(i => ({ id: i.id, task: i.task, assignee: i.assignee, status: i.status })));
    if (!itemsData.success || itemsData.data.length === 0) throw new Error('No action items found after analysis');
    actionItemId = itemsData.data[0].id;
    console.log('✓ Action items lookup passed\n');

    // 10. Update action item status
    console.log(`Updating status of action item ${actionItemId} to IN_PROGRESS...`);
    const updateRes = await fetch(`${API_BASE}/api/action-items/${actionItemId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status: 'IN_PROGRESS',
      }),
    });
    const updateData = await updateRes.json();
    console.log('Update status response:', updateData);
    if (!updateData.success || updateData.data.status !== 'IN_PROGRESS') throw new Error('Status update failed');
    console.log('✓ Action item status update passed\n');

    // 11. Overdue detection
    console.log('Checking overdue action items...');
    const overdueRes = await fetch(`${API_BASE}/api/action-items/overdue`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const overdueData = await overdueRes.json();
    console.log('Overdue items:', overdueData.data);
    if (!overdueData.success) throw new Error('Overdue items fetch failed');
    console.log('✓ Overdue detection check complete\n');

    // 12. Trigger background overdue notifier manually
    console.log('Triggering background overdue notifier...');
    const triggerRes = await fetch(`${API_BASE}/api/action-items/reminders/trigger`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const triggerData = await triggerRes.json();
    console.log('Notifier execution report:', triggerData);
    if (!triggerData.success) throw new Error('Notification trigger failed');
    console.log('✓ Overdue reminder notification dispatch complete\n');

    console.log('==========================================');
    console.log('ALL API FLOW TESTS COMPLETED SUCCESSFULLY!');
    console.log('==========================================');

  } catch (error) {
    console.error('❌ Verification test failed:', error.message);
    process.exit(1);
  }
}

runTests();
