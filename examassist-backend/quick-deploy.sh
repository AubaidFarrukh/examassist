#!/bin/bash

set -e

echo "🚀 Quick deployment - updating Lambda code only..."

if [ -f .env ]; then
    echo "📝 Loading environment variables from .env..."
    export $(grep -v '^#' .env | grep -v '^$' | xargs)
fi

if [ -z "$AWS_REGION" ]; then
    export AWS_REGION="eu-west-2"
    echo "💡 Using default region: eu-west-2"
fi

if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS CLI not configured or not installed"
    echo "💡 Run: aws configure"
    exit 1
fi

echo "✅ Checking if stack exists..."
if ! aws cloudformation describe-stacks --stack-name examassist-backend --region $AWS_REGION &> /dev/null; then
    echo "❌ Stack examassist-backend not found. Run full deployment first."
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

echo "🔨 Building Lambda function..."

if [ ! -f "lambda.js" ]; then
    echo "⚠️  lambda.js not found in root, copying from src/"
    cp src/lambda.js ./lambda.js 2>/dev/null || echo "No lambda.js found in src either"
fi

npm run package:lambda

if ! unzip -l function.zip | grep -q "lambda.js"; then
    echo "❌ lambda.js not found in zip, adding it manually..."
    zip -u function.zip lambda.js
fi

if [ ! -f "function.zip" ]; then
    echo "❌ function.zip not found"
    echo "💡 The build process may have failed"
    exit 1
fi

FILE_SIZE=$(stat -f%z function.zip 2>/dev/null || stat -c%s function.zip 2>/dev/null)
MAX_DIRECT_SIZE=52428800

if [ "$FILE_SIZE" -gt "$MAX_DIRECT_SIZE" ]; then
    echo "📦 Large function.zip detected ($(( FILE_SIZE / 1024 / 1024 ))MB), uploading via S3..."
    
    ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    BUCKET_NAME="examassist-lambda-deployments-${ACCOUNT_ID}"
    
    aws s3 mb s3://$BUCKET_NAME --region $AWS_REGION 2>/dev/null || echo "Bucket already exists"
    
    aws s3 cp function.zip s3://$BUCKET_NAME/function.zip --region $AWS_REGION
    
    echo "🔄 Updating Lambda function code from S3..."
    aws lambda update-function-code \
      --function-name examassist-api \
      --s3-bucket $BUCKET_NAME \
      --s3-key function.zip \
      --region $AWS_REGION
else
    echo "🔄 Updating Lambda function code (direct upload)..."
    aws lambda update-function-code \
      --function-name examassist-api \
      --zip-file fileb://function.zip \
      --region $AWS_REGION
fi

echo "⏳ Waiting for function update..."
aws lambda wait function-updated --function-name examassist-api --region $AWS_REGION

echo "🌐 Getting existing API URL..."
API_URL=$(aws cloudformation describe-stacks \
  --stack-name examassist-backend \
  --region $AWS_REGION \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' \
  --output text)

echo ""
echo "🎉 Quick deployment completed successfully!"
echo ""
echo "📋 Your API is updated and running:"
echo "   🔌 API URL: $API_URL"
echo ""
echo "🧪 Test your updated API:"
echo "   curl $API_URL"
echo ""