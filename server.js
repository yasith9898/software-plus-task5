require('dotenv').config();
const http = require('http');
const url = require('url');

const PORT = process.env.PORT || 3000;

// Simple in-memory storage for demo purposes
let agentState = {
  running: false,
  sessionId: null,
};

/**
 * Parse request body
 */
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Send JSON response
 */
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

/**
 * Start the AI agent
 */
async function handleAgentStart(req, res) {
  try {
    const body = await parseBody(req);
    const sessionId = body.sessionId || `session-${Date.now()}`;

    agentState = {
      running: true,
      sessionId,
      startedAt: new Date().toISOString(),
    };

    sendJSON(res, 200, {
      success: true,
      message: 'AI agent started successfully',
      sessionId: agentState.sessionId,
      status: 'running',
    });
  } catch (error) {
    sendJSON(res, 400, {
      success: false,
      error: error.message,
    });
  }
}

/**
 * Send queries to AI agent
 */
async function handleAgentQuery(req, res) {
  try {
    if (!agentState.running) {
      return sendJSON(res, 400, {
        success: false,
        error: 'Agent is not running. Please start the agent first.',
      });
    }

    const body = await parseBody(req);
    const query = body.query || body.message;

    if (!query) {
      return sendJSON(res, 400, {
        success: false,
        error: 'Query or message is required',
      });
    }

    // In a real implementation, this would interact with the AI agent
    // For now, return a mock response
    sendJSON(res, 200, {
      success: true,
      sessionId: agentState.sessionId,
      query,
      response: `Agent received your query: "${query}". This is a placeholder response. Integrate with your AI agent logic here.`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    sendJSON(res, 400, {
      success: false,
      error: error.message,
    });
  }
}

/**
 * Trigger automation workflows
 */
async function handleAgentWorkflow(req, res) {
  try {
    if (!agentState.running) {
      return sendJSON(res, 400, {
        success: false,
        error: 'Agent is not running. Please start the agent first.',
      });
    }

    const body = await parseBody(req);
    const workflowId = body.workflowId || body.workflow;

    if (!workflowId) {
      return sendJSON(res, 400, {
        success: false,
        error: 'workflowId or workflow is required',
      });
    }

    // In a real implementation, this would trigger the workflow
    sendJSON(res, 200, {
      success: true,
      sessionId: agentState.sessionId,
      workflowId,
      status: 'triggered',
      message: `Workflow "${workflowId}" has been triggered. Integrate with your workflow engine here.`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    sendJSON(res, 400, {
      success: false,
      error: error.message,
    });
  }
}

/**
 * Get agent status
 */
function handleAgentStatus(req, res) {
  sendJSON(res, 200, {
    success: true,
    agent: agentState,
  });
}

/**
 * Handle CORS
 */
function handleCORS(res, method) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return true;
  }
  return false;
}

/**
 * Main request handler
 */
const server = http.createServer(async (req, res) => {
  // Handle CORS
  if (handleCORS(res, req.method)) {
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;
  const method = req.method;

  // Route handling
  if (path === '/agent/start' && method === 'POST') {
    await handleAgentStart(req, res);
  } else if (path === '/agent/query' && method === 'POST') {
    await handleAgentQuery(req, res);
  } else if (path === '/agent/workflow' && method === 'POST') {
    await handleAgentWorkflow(req, res);
  } else if (path === '/agent/status' && method === 'GET') {
    handleAgentStatus(req, res);
  } else if (path === '/' && method === 'GET') {
    sendJSON(res, 200, {
      message: 'BMAD API Server',
      version: '1.0.0',
      endpoints: {
        'POST /agent/start': 'Start the AI agent',
        'POST /agent/query': 'Send queries to AI agent',
        'POST /agent/workflow': 'Trigger automation workflows',
        'GET /agent/status': 'Get agent status',
      },
    });
  } else {
    sendJSON(res, 404, {
      success: false,
      error: 'Endpoint not found',
    });
  }
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 BMAD API Server running on http://localhost:${PORT}`);
  console.log(`📡 Available endpoints:`);
  console.log(`   POST   /agent/start    - Start the AI agent`);
  console.log(`   POST   /agent/query    - Send queries to AI agent`);
  console.log(`   POST   /agent/workflow - Trigger automation workflows`);
  console.log(`   GET    /agent/status   - Get agent status`);
  console.log(`\n💡 Make sure your .env file is configured with your API keys.`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n🛑 SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

