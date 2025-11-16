# BMAD Agent Deployment Guide

Complete guide for deploying the BMAD AI Agent to production using Docker, AWS, and CI/CD.

## Table of Contents

- [Docker Deployment](#docker-deployment)
- [AWS ECS Deployment](#aws-ecs-deployment)
- [AWS Lambda Deployment](#aws-lambda-deployment)
- [CI/CD Setup](#cicd-setup)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)

---

## Docker Deployment

### Prerequisites

- Docker installed (v20.10+)
- Docker Compose installed (v2.0+)

### Local Build and Run

```bash
# Build Docker image
docker build -t bmad-agent .

# Run container
docker run -p 8080:8080 \
  -e OPENAI_API_KEY=your_key \
  -e DB_URI=mongodb://localhost:27017 \
  -e VECTOR_DB_API=your_key \
  bmad-agent

# Or use docker-compose
docker-compose up -d
```

### Verify Deployment

```bash
# Check container status
docker ps

# Check logs
docker logs bmad-agent

# Test health endpoint
curl http://localhost:8080/
```

---

## AWS ECS Deployment

### Prerequisites

1. AWS CLI installed and configured
2. Docker installed
3. ECR repository created
4. ECS cluster and service configured

### Step 1: Create ECR Repository

```bash
aws ecr create-repository \
  --repository-name bmad-agent \
  --region us-east-1
```

### Step 2: Create IAM Roles

Create two IAM roles:
1. **ECS Task Execution Role** - Allows ECS to pull images and write logs
2. **ECS Task Role** - Allows task to access AWS services

Attach these policies:
- `AmazonECSTaskExecutionRolePolicy`
- `CloudWatchLogsFullAccess` (for logs)

### Step 3: Store Secrets in AWS Secrets Manager

```bash
# Store OpenAI API key
aws secretsmanager create-secret \
  --name bmad/openai-api-key \
  --secret-string "your-openai-api-key" \
  --region us-east-1

# Store DB URI
aws secretsmanager create-secret \
  --name bmad/db-uri \
  --secret-string "mongodb://your-db-uri" \
  --region us-east-1

# Store Vector DB API key
aws secretsmanager create-secret \
  --name bmad/vector-db-api \
  --secret-string "your-vector-db-api-key" \
  --region us-east-1
```

### Step 4: Create ECS Cluster

```bash
aws ecs create-cluster --cluster-name bmad-cluster
```

### Step 5: Register Task Definition

1. Update `aws/ecs/task-definition.json` with your:
   - Account ID
   - Region
   - ECR repository URI
   - Secrets ARNs

2. Register task definition:

```bash
aws ecs register-task-definition \
  --cli-input-json file://aws/ecs/task-definition.json
```

### Step 6: Create ECS Service

1. Create Application Load Balancer (ALB) and Target Group
2. Update `aws/ecs/service.json` with your:
   - Subnet IDs
   - Security Group IDs
   - Target Group ARN

3. Create service:

```bash
aws ecs create-service \
  --cli-input-json file://aws/ecs/service.json
```

### Step 7: Deploy Using Script

```bash
# Make script executable
chmod +x aws/ecs/deploy.sh

# Deploy
./aws/ecs/deploy.sh
```

Or manually:

```bash
# Login to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build and tag
docker build -t bmad-agent .
docker tag bmad-agent:latest \
  YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/bmad-agent:latest

# Push
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/bmad-agent:latest

# Update ECS service
aws ecs update-service \
  --cluster bmad-cluster \
  --service bmad-agent-service \
  --force-new-deployment
```

### Verify ECS Deployment

```bash
# Check service status
aws ecs describe-services \
  --cluster bmad-cluster \
  --services bmad-agent-service

# Check task status
aws ecs list-tasks \
  --cluster bmad-cluster \
  --service-name bmad-agent-service
```

---

## AWS Lambda Deployment

### Prerequisites

- Node.js 20.x
- Serverless Framework installed: `npm install -g serverless`

### Step 1: Configure Serverless

1. Update `aws/lambda/serverless.yml` with your:
   - Region
   - SSM parameter paths for secrets
   - IAM role ARNs

2. Store secrets in AWS Systems Manager Parameter Store:

```bash
# Store secrets
aws ssm put-parameter \
  --name /bmad/openai-api-key \
  --value "your-key" \
  --type SecureString

aws ssm put-parameter \
  --name /bmad/db-uri \
  --value "mongodb://your-uri" \
  --type SecureString

aws ssm put-parameter \
  --name /bmad/vector-db-api \
  --value "your-key" \
  --type SecureString
```

### Step 2: Deploy to Lambda

```bash
# Install dependencies
npm install

# Deploy
cd aws/lambda
serverless deploy --stage production

# Or deploy to specific region
serverless deploy --stage production --region us-east-1
```

### Step 3: Test Lambda

```bash
# Invoke function
serverless invoke -f agent \
  --path test-event.json \
  --stage production
```

### Verify Lambda Deployment

```bash
# List functions
serverless info --stage production

# View logs
serverless logs -f agent --stage production --tail
```

---

## CI/CD Setup

### GitHub Actions

1. **Add Secrets to GitHub Repository:**
   - Go to Settings → Secrets and variables → Actions
   - Add the following secrets:
     - `AWS_ACCESS_KEY_ID`
     - `AWS_SECRET_ACCESS_KEY`
     - `AWS_REGION`
     - `ECR_REPOSITORY`
     - `ECS_CLUSTER`
     - `ECS_SERVICE`

2. **Workflow is already configured** in `.github/workflows/deploy.yml`

3. **Pipeline triggers on:**
   - Push to `main` branch → Builds and deploys to production
   - Push to `develop` branch → Builds and deploys to staging
   - Pull requests → Runs tests only

### GitLab CI/CD

1. **Add CI/CD Variables:**
   - Go to Settings → CI/CD → Variables
   - Add:
     - `AWS_ACCESS_KEY_ID`
     - `AWS_SECRET_ACCESS_KEY`
     - `AWS_REGION`
     - `ECR_REGISTRY`
     - `ECR_REPOSITORY`
     - `ECS_CLUSTER`
     - `ECS_SERVICE`

2. **Pipeline is configured** in `.gitlab-ci.yml`

3. **Manual deployment:**
   - Push to `main` branch
   - Go to CI/CD → Pipelines
   - Click "Play" on the deploy job

---

## Configuration

### Environment Variables

Required environment variables:

```bash
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key

# Database Configuration
DB_URI=mongodb://host:port/database

# Vector Database Configuration
VECTOR_DB_API=your_pinecone_api_key

# Server Configuration
PORT=8080
NODE_ENV=production
```

### Docker Configuration

**Production `.env` file:**
```bash
OPENAI_API_KEY=your_key
DB_URI=mongodb://your-db-uri
VECTOR_DB_API=your_key
PORT=8080
NODE_ENV=production
```

**Docker Compose Override (optional):**
Create `docker-compose.prod.yml`:
```yaml
version: '3.8'
services:
  bmad-agent:
    restart: always
    environment:
      - NODE_ENV=production
```

---

## Monitoring and Logging

### CloudWatch Logs (AWS ECS)

Logs are automatically sent to CloudWatch:

```bash
# View logs
aws logs tail /ecs/bmad-agent --follow
```

### Application Insights

Enable AWS X-Ray for distributed tracing:

1. Add X-Ray daemon sidecar to ECS task
2. Install `aws-xray-sdk-core` in your Node.js app
3. Enable tracing in task definition

---

## Troubleshooting

### Docker Issues

**Container won't start:**
```bash
# Check logs
docker logs bmad-agent

# Check environment variables
docker exec bmad-agent env

# Inspect container
docker inspect bmad-agent
```

**Port already in use:**
```bash
# Change port mapping
docker run -p 3000:8080 bmad-agent
```

### ECS Issues

**Task failing to start:**
```bash
# Check task logs
aws logs get-log-events \
  --log-group-name /ecs/bmad-agent \
  --log-stream-name ecs/bmad-agent/TASK_ID

# Check task status
aws ecs describe-tasks \
  --cluster bmad-cluster \
  --tasks TASK_ID
```

**Secrets not loading:**
- Verify IAM role has `secretsmanager:GetSecretValue` permission
- Check secret ARNs in task definition
- Verify secrets exist in Secrets Manager

### Lambda Issues

**Function timeout:**
- Increase `timeout` in `serverless.yml` (max 15 minutes)
- Consider using Step Functions for long-running workflows

**Cold starts:**
- Enable provisioned concurrency
- Reduce package size
- Use Lambda layers for dependencies

**Memory issues:**
- Increase `memorySize` in `serverless.yml`
- Profile memory usage

---

## Security Best Practices

1. **Never commit secrets** - Use environment variables or secret managers
2. **Use IAM roles** - Don't hardcode AWS credentials
3. **Enable encryption** - Encrypt secrets at rest
4. **Network security** - Use VPC and security groups
5. **Least privilege** - Grant minimum required permissions
6. **Regular updates** - Keep base images and dependencies updated

---

## Scaling

### ECS Auto Scaling

Create auto-scaling target:

```bash
aws application-autoscaling register-scalable-target \
  --service-namespace ecs \
  --scalable-dimension ecs:service:DesiredCount \
  --resource-id service/bmad-cluster/bmad-agent-service \
  --min-capacity 1 \
  --max-capacity 10
```

### Lambda Concurrency

Configure reserved concurrency in `serverless.yml`:

```yaml
functions:
  agent:
    reservedConcurrency: 10
```

---

## Rollback Procedures

### ECS Rollback

```bash
# List recent deployments
aws ecs describe-services \
  --cluster bmad-cluster \
  --services bmad-agent-service \
  --query 'services[0].deployments'

# Update to previous task definition
aws ecs update-service \
  --cluster bmad-cluster \
  --service bmad-agent-service \
  --task-definition bmad-agent:PREVIOUS_REVISION \
  --force-new-deployment
```

### Lambda Rollback

```bash
# List versions
serverless info --stage production

# Deploy previous version
serverless deploy function -f agent --version PREVIOUS_VERSION
```

---

## Additional Resources

- [AWS ECS Documentation](https://docs.aws.amazon.com/ecs/)
- [AWS Lambda Documentation](https://docs.aws.amazon.com/lambda/)
- [Docker Documentation](https://docs.docker.com/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [GitLab CI/CD Documentation](https://docs.gitlab.com/ee/ci/)

---

## Support

For issues or questions:
- Check [Troubleshooting](#troubleshooting) section
- Review CloudWatch logs
- Open an issue on GitHub
- Contact the BMAD team

