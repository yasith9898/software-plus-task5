#!/bin/bash
# AWS ECS Deployment Script for BMAD Agent

set -e

# Configuration
REGION="${AWS_REGION:-us-east-1}"
CLUSTER_NAME="${ECS_CLUSTER:-bmad-cluster}"
SERVICE_NAME="${ECS_SERVICE:-bmad-agent-service}"
ECR_REPO="${ECR_REPO:-YOUR_ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com/bmad-agent}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

echo "🚀 Starting BMAD Agent deployment to AWS ECS..."

# Step 1: Login to ECR
echo "📦 Logging into ECR..."
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $ECR_REPO

# Step 2: Build Docker image
echo "🔨 Building Docker image..."
docker build -t bmad-agent:$IMAGE_TAG .

# Step 3: Tag image for ECR
echo "🏷️  Tagging image..."
docker tag bmad-agent:$IMAGE_TAG $ECR_REPO:$IMAGE_TAG

# Step 4: Push to ECR
echo "⬆️  Pushing image to ECR..."
docker push $ECR_REPO:$IMAGE_TAG

# Step 5: Update ECS service
echo "🔄 Updating ECS service..."
aws ecs update-service \
  --cluster $CLUSTER_NAME \
  --service $SERVICE_NAME \
  --force-new-deployment \
  --region $REGION

echo "✅ Deployment initiated! Monitor progress with:"
echo "   aws ecs describe-services --cluster $CLUSTER_NAME --services $SERVICE_NAME --region $REGION"

