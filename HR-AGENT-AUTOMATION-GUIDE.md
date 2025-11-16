# HR Agent Workflow Automation Guide

## Analysis of .tmpost File Structure

The `.tmpost` file (Postman Collection v2.1.0) provides a structured way to test and automate BMAD API endpoints. Here's how it works:

### Key Components:
1. **Collection Info** - Metadata about the API collection
2. **Items** - Individual API requests organized in folders
3. **Variables** - Reusable values like `base_url`
4. **Events** - Pre-request scripts and tests for automation
5. **Request/Response** - HTTP method, headers, body, and expected responses

---

## Step-by-Step: Automating HR Agent Workflows

### **Prerequisites**
1. BMAD API server running (`npm run start`)
2. Postman installed
3. Import `hr-agent-automation.tmpost` collection
4. Environment variables configured (`.env` file)

---

## Automation Workflow Steps

### **Step 1: Initialize HR Agent Session**

**Purpose:** Start an HR Agent session before running any workflows

**Endpoint:** `POST /agent/start`

**Request Body:**
```json
{
  "sessionId": "hr-session-{{timestamp}}",
  "agentType": "hr",
  "department": "Human Resources"
}
```

**Automation Script (Postman Test):**
```javascript
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.environment.set('session_id', response.sessionId);
    pm.environment.set('agent_status', 'running');
    console.log('HR Agent started:', response.sessionId);
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "AI agent started successfully",
  "sessionId": "hr-session-1234567890",
  "status": "running"
}
```

---

### **Step 2: Verify Agent Status**

**Purpose:** Ensure agent is running before executing workflows

**Endpoint:** `GET /agent/status`

**Response:** Returns current agent state and session information

---

### **Step 3: Employee Onboarding Automation**

**Purpose:** Automate new employee onboarding process

**Endpoint:** `POST /agent/workflow`

**Request Body:**
```json
{
  "workflowId": "hr-onboarding",
  "employeeData": {
    "name": "John Doe",
    "email": "john.doe@company.com",
    "department": "Engineering",
    "position": "Software Engineer",
    "startDate": "2024-01-15"
  },
  "tasks": [
    "setup-account",
    "assign-buddy",
    "schedule-orientation",
    "create-access-credentials"
  ]
}
```

**Automation Flow:**
1. Trigger onboarding workflow
2. Save workflow ID to environment variable
3. Query onboarding status periodically
4. Complete remaining tasks when notified

**Status Query Example:**
```json
{
  "query": "What is the status of onboarding for hr-onboarding-123?"
}
```

---

### **Step 4: Employee Query Automation**

**Purpose:** Automate common HR queries for self-service

**Common HR Queries:**

#### **Leave Policies Query**
```json
{
  "query": "What are the leave policies for full-time employees?",
  "context": "hr-query",
  "employeeId": "EMP001"
}
```

#### **Benefits Information Query**
```json
{
  "query": "What health insurance options are available for employees?",
  "context": "benefits"
}
```

#### **Training Requirements Query**
```json
{
  "query": "What mandatory training courses are required for new managers?",
  "context": "training"
}
```

**Endpoint:** `POST /agent/query`

**Automation Strategy:**
- Create a query library with common HR questions
- Use variables to personalize queries (employeeId, department, etc.)
- Schedule periodic queries for policy updates
- Integrate with chatbot/helpdesk systems

---

### **Step 5: Performance Review Automation**

**Purpose:** Automate annual/quarterly performance reviews

**Endpoint:** `POST /agent/workflow`

**Request Body:**
```json
{
  "workflowId": "hr-performance-review",
  "reviewData": {
    "employeeId": "EMP001",
    "reviewPeriod": "Q4-2024",
    "reviewerId": "MGR001",
    "type": "annual"
  }
}
```

**Automation Timeline:**
1. **Week 1:** Trigger review workflow for all eligible employees
2. **Week 2:** Send reminder queries to reviewers
3. **Week 3:** Check completion status
4. **Week 4:** Generate summary reports via queries

**Status Check:**
```json
{
  "query": "What is the status of performance review for employee EMP001?"
}
```

---

### **Step 6: Leave Management Automation**

**Purpose:** Automate leave request processing and tracking

**Endpoint:** `POST /agent/workflow`

**Request Body:**
```json
{
  "workflowId": "hr-leave-request",
  "leaveData": {
    "employeeId": "EMP001",
    "leaveType": "annual",
    "startDate": "2024-02-01",
    "endDate": "2024-02-05",
    "reason": "Personal vacation"
  }
}
```

**Automation Steps:**
1. Employee submits leave request via workflow
2. System checks leave balance via query
3. Auto-approve if within policy limits
4. Notify manager if approval required
5. Update calendar and team schedule

**Balance Query:**
```json
{
  "query": "What is the leave balance for employee EMP001?"
}
```

---

### **Step 7: Offboarding Automation**

**Purpose:** Automate employee exit process

**Endpoint:** `POST /agent/workflow`

**Request Body:**
```json
{
  "workflowId": "hr-offboarding",
  "employeeData": {
    "employeeId": "EMP001",
    "lastWorkingDate": "2024-03-31",
    "reason": "Resignation"
  },
  "tasks": [
    "revoke-access",
    "exit-interview",
    "final-payroll",
    "return-equipment"
  ]
}
```

---

## Advanced Automation Strategies

### **1. Batch Processing**

**Automate multiple employees at once:**

```javascript
// Postman Collection Runner Script
const employees = [
  { id: "EMP001", name: "John Doe" },
  { id: "EMP002", name: "Jane Smith" },
  // ... more employees
];

employees.forEach(emp => {
  pm.sendRequest({
    url: pm.variables.get("base_url") + "/agent/workflow",
    method: "POST",
    body: {
      mode: "raw",
      raw: JSON.stringify({
        workflowId: "hr-onboarding",
        employeeData: emp
      })
    }
  });
});
```

### **2. Scheduled Automation**

**Use Postman Monitors or external schedulers:**

- **Postman Monitors:** Schedule collection runs hourly/daily
- **cron jobs:** Use system cron for time-based triggers
- **CI/CD pipelines:** Integrate with Jenkins/GitHub Actions

**Example cron job:**
```bash
# Run onboarding check every day at 9 AM
0 9 * * * curl -X POST http://localhost:3000/agent/workflow \
  -H "Content-Type: application/json" \
  -d '{"workflowId":"hr-onboarding","employeeData":{...}}'
```

### **3. Error Handling & Retries**

**Postman Test Script:**
```javascript
if (pm.response.code !== 200) {
    // Retry logic
    const maxRetries = 3;
    let retryCount = pm.environment.get("retry_count") || 0;
    
    if (retryCount < maxRetries) {
        pm.environment.set("retry_count", retryCount + 1);
        // Retry request
    } else {
        // Log error and notify admin
        console.error("Max retries reached. Workflow failed.");
    }
}
```

### **4. Webhook Integration**

**Receive notifications when workflows complete:**

```javascript
// In your server.js, add webhook support
async function handleAgentWorkflow(req, res) {
    // ... existing workflow logic ...
    
    // Trigger webhook after workflow completion
    if (body.webhookUrl) {
        await fetch(body.webhookUrl, {
            method: 'POST',
            body: JSON.stringify({
                workflowId: workflowId,
                status: 'completed',
                timestamp: new Date().toISOString()
            })
        });
    }
}
```

---

## Complete Automation Example

### **End-to-End Onboarding Automation:**

```bash
# 1. Start HR Agent
curl -X POST http://localhost:3000/agent/start \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"hr-onboarding-batch","agentType":"hr"}'

# 2. Trigger Onboarding for New Employee
curl -X POST http://localhost:3000/agent/workflow \
  -H "Content-Type: application/json" \
  -d '{
    "workflowId": "hr-onboarding",
    "employeeData": {
      "name": "Alice Johnson",
      "email": "alice@company.com",
      "department": "Marketing",
      "position": "Marketing Manager"
    }
  }'

# 3. Query Status (poll every 30 minutes)
curl -X POST http://localhost:3000/agent/query \
  -H "Content-Type: application/json" \
  -d '{"query": "What is the onboarding status for alice@company.com?"}'

# 4. Send Welcome Email Query
curl -X POST http://localhost:3000/agent/query \
  -H "Content-Type: application/json" \
  -d '{"query": "Send welcome email to alice@company.com with onboarding checklist"}'
```

---

## Integration with Existing Systems

### **1. HRIS Integration**
- Connect BMAD API to your HRIS (Workday, BambooHR, etc.)
- Sync employee data automatically
- Update employee records based on workflow results

### **2. Slack/Teams Integration**
- Use webhooks to notify channels when workflows complete
- Allow employees to trigger workflows via Slack commands
- Query HR policies directly from chat

### **3. Employee Portal Integration**
- Embed API calls in your employee self-service portal
- Allow employees to query HR information directly
- Submit leave requests and track status in real-time

---

## Best Practices

1. **Always start agent session** before running workflows
2. **Use environment variables** for session IDs and workflow IDs
3. **Implement retry logic** for failed requests
4. **Log all automation activities** for audit trails
5. **Monitor agent status** periodically
6. **Handle errors gracefully** with fallback mechanisms
7. **Use webhooks** for real-time notifications instead of polling
8. **Secure API keys** - never commit `.env` files

---

## Troubleshooting

### **Agent Not Running Error**
```json
{
  "success": false,
  "error": "Agent is not running. Please start the agent first."
}
```
**Solution:** Call `POST /agent/start` first

### **Invalid Workflow ID**
**Solution:** Ensure workflow ID matches an existing workflow in your BMAD installation

### **Session Expired**
**Solution:** Restart agent session if workflows fail with session errors

---

## Next Steps

1. **Import `hr-agent-automation.tmpost`** into Postman
2. **Configure environment variables** (base_url, etc.)
3. **Test each workflow** individually
4. **Set up monitoring** for production use
5. **Integrate with existing HR systems**
6. **Create custom workflows** for your specific HR processes

For more information, see the [BMAD Documentation](https://github.com/bmad-code-org/BMAD-METHOD).

