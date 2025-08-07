#!/bin/bash

# AWS ECS Deployment Script for Co-App Production
set -e

# Configuration matching your existing setup
AWS_REGION=${AWS_REGION:-us-east-1}
ECR_REPOSITORY=${ECR_REPOSITORY:-co-app-service-prod}
ECS_CLUSTER_NAME=${ECS_CLUSTER_NAME:-co-app-cluster-prod}
ECS_SERVICE_NAME=${ECS_SERVICE_NAME:-co-app-service-prod}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting Co-App production deployment...${NC}"

# Get AWS Account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REGISTRY=$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

echo -e "${YELLOW}AWS Account ID: $AWS_ACCOUNT_ID${NC}"
echo -e "${YELLOW}ECR Registry: $ECR_REGISTRY${NC}"
echo -e "${YELLOW}ECR Repository: $ECR_REPOSITORY${NC}"

# Setup Node.js dependencies
echo -e "${GREEN}Installing Node.js dependencies...${NC}"
npm ci

# Login to ECR
echo -e "${GREEN}Logging in to ECR...${NC}"
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REGISTRY

# Build Docker image
echo -e "${GREEN}Building Docker image...${NC}"
docker build -t $ECR_REGISTRY/$ECR_REPOSITORY:latest .

# Push to ECR
echo -e "${GREEN}Pushing image to ECR...${NC}"
docker push $ECR_REGISTRY/$ECR_REPOSITORY:latest

# Force new deployment on ECS (matching your GitHub Actions approach)
echo -e "${GREEN}Deploying to ECS...${NC}"
aws ecs update-service --cluster $ECS_CLUSTER_NAME --service $ECS_SERVICE_NAME --force-new-deployment --region $AWS_REGION

echo -e "${GREEN}Deployment initiated successfully!${NC}"
echo -e "${YELLOW}Note: ECS will pull the new image and perform a rolling deployment.${NC}"