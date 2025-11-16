/**
 * AWS Lambda Handler for BMAD Agent
 * 
 * Note: Lambda has execution time limits (15 min max)
 * For long-running workflows, consider Step Functions or ECS
 */

const http = require('http');
const url = require('url');

// Import your agent logic here
// const agentHandler = require('../server');

/**
 * Lambda handler function
 */
exports.handler = async (event, context) => {
  console.log('Event:', JSON.stringify(event, null, 2));
  
  // Parse the request
  const requestMethod = event.httpMethod || event.requestContext?.http?.method || 'POST';
  const path = event.path || event.rawPath || '/';
  const body = event.body ? JSON.parse(event.body) : {};
  const headers = event.headers || {};

  // Simple routing
  let response;

  try {
    switch (path) {
      case '/agent/start':
        if (requestMethod === 'POST') {
          response = await handleAgentStart(body);
        } else {
          response = { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
        }
        break;

      case '/agent/query':
        if (requestMethod === 'POST') {
          response = await handleAgentQuery(body);
        } else {
          response = { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
        }
        break;

      case '/agent/workflow':
        if (requestMethod === 'POST') {
          response = await handleAgentWorkflow(body);
        } else {
          response = { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
        }
        break;

      case '/agent/status':
        if (requestMethod === 'GET') {
          response = await handleAgentStatus();
        } else {
          response = { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
        }
        break;

      default:
        response = {
          statusCode: 404,
          body: JSON.stringify({ error: 'Endpoint not found' }),
        };
    }
  } catch (error) {
    console.error('Error:', error);
    response = {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error.message,
      }),
    };
  }

  // Return API Gateway compatible response
  return {
    statusCode: response.statusCode || 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
    body: typeof response.body === 'string' ? response.body : JSON.stringify(response.body),
  };
};

// Agent handlers (reuse from server.js or refactor)
async function handleAgentStart(body) {
  const sessionId = body.sessionId || `session-${Date.now()}`;
  return {
    statusCode: 200,
    body: {
      success: true,
      message: 'AI agent started successfully',
      sessionId,
      status: 'running',
    },
  };
}

async function handleAgentQuery(body) {
  const query = body.query || body.message;
  if (!query) {
    return {
      statusCode: 400,
      body: { success: false, error: 'Query or message is required' },
    };
  }

  // Integrate with your AI agent logic here
  return {
    statusCode: 200,
    body: {
      success: true,
      query,
      response: `Agent received: "${query}". Integrate with your AI agent logic.`,
      timestamp: new Date().toISOString(),
    },
  };
}

async function handleAgentWorkflow(body) {
  const workflowId = body.workflowId || body.workflow;
  if (!workflowId) {
    return {
      statusCode: 400,
      body: { success: false, error: 'workflowId or workflow is required' },
    };
  }

  // Integrate with your workflow engine here
  return {
    statusCode: 200,
    body: {
      success: true,
      workflowId,
      status: 'triggered',
      message: `Workflow "${workflowId}" has been triggered.`,
      timestamp: new Date().toISOString(),
    },
  };
}

async function handleAgentStatus() {
  return {
    statusCode: 200,
    body: {
      success: true,
      agent: { running: true, status: 'operational' },
    },
  };
}

