#!/bin/bash

set -e

echo "🚀 Starting ExamAssist Backend deployment to AWS with DynamoDB..."

if [ -f .env ]; then
    echo "📝 Loading environment variables from .env..."
    export $(grep -v '^#' .env | grep -v '^$' | xargs)
fi

if [ -z "$STRIPE_SECRET_KEY" ]; then
    echo "❌ STRIPE_SECRET_KEY is required in .env file"
    echo "💡 Get it from: https://dashboard.stripe.com/apikeys"
    exit 1
fi

if [ -z "$OPENAI_API_KEY" ]; then
    echo "❌ OPENAI_API_KEY is required in .env file"
    echo "💡 Get it from: https://platform.openai.com/api-keys"
    exit 1
fi

if [ -z "$JWT_SECRET" ]; then
    echo "❌ JWT_SECRET is required in .env file"
    echo "💡 Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
    exit 1
fi

if [ -z "$SESSION_SECRET" ]; then
    echo "❌ SESSION_SECRET is required in .env file"
    echo "💡 Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
    exit 1
fi

if [ -z "$FRONTEND_URL" ]; then
    echo "❌ FRONTEND_URL is required in .env file"
    exit 1
fi

if [ -z "$AWS_REGION" ]; then
    echo "❌ AWS_REGION is required in .env file"
    export AWS_REGION="eu-west-2"
    echo "💡 Using default region: eu-west-2"
fi

if [ -z "$OAUTH_CLIENT_ID" ]; then
    echo "⚠️  OAUTH_CLIENT_ID not found in .env file"
    export OAUTH_CLIENT_ID=""
fi

if [ -z "$OAUTH_CLIENT_SECRET" ]; then
    echo "⚠️  OAUTH_CLIENT_SECRET not found in .env file"
    export OAUTH_CLIENT_SECRET=""
fi

echo "✅ All required environment variables found"

if ! aws sts get-caller-identity &> /dev/null; then
    echo "❌ AWS CLI not configured or not installed"
    echo "💡 Run: aws configure"
    exit 1
fi

echo "🗑️  Checking for existing stack..."
if aws cloudformation describe-stacks --stack-name examassist-backend --region $AWS_REGION &> /dev/null; then
    echo "🔥 Deleting existing stack for fresh deployment..."
    aws cloudformation delete-stack --stack-name examassist-backend --region $AWS_REGION
    echo "⏳ Waiting for stack deletion..."
    aws cloudformation wait stack-delete-complete --stack-name examassist-backend --region $AWS_REGION
    echo "✅ Stack deleted successfully"
fi

echo "📦 Installing dependencies..."
npm install

echo "🔨 Building Lambda function..."

# Ensure lambda.js exists in root
if [ ! -f "lambda.js" ]; then
    echo "⚠️  lambda.js not found in root, copying from src/"
    cp src/lambda.js ./lambda.js 2>/dev/null || echo "No lambda.js found in src either"
fi

# Build the package
npm run package:lambda

# Double-check lambda.js is in the zip
if ! unzip -l function.zip | grep -q "lambda.js"; then
    echo "❌ lambda.js not found in zip, adding it manually..."
    zip -u function.zip lambda.js
fi

if [ ! -f "infrastructure.yaml" ]; then
    echo "❌ infrastructure.yaml not found"
    echo "💡 Make sure you created the infrastructure.yaml file for DynamoDB"
    exit 1
fi

echo "☁️  Deploying fresh infrastructure with DynamoDB..."
aws cloudformation deploy \
  --template-file infrastructure.yaml \
  --stack-name examassist-backend \
  --parameter-overrides \
    StripeSecretKey="$STRIPE_SECRET_KEY" \
    OpenAIApiKey="$OPENAI_API_KEY" \
    JWTSecret="$JWT_SECRET" \
    SessionSecret="$SESSION_SECRET" \
    FrontendUrl="$FRONTEND_URL" \
    AwsRegion="$AWS_REGION" \
    OAuthClientId="$OAUTH_CLIENT_ID" \
    OAuthClientSecret="$OAUTH_CLIENT_SECRET" \
  --capabilities CAPABILITY_IAM CAPABILITY_NAMED_IAM \
  --region $AWS_REGION

echo "⏳ Waiting for stack to be ready..."
aws cloudformation wait stack-create-complete --stack-name examassist-backend --region $AWS_REGION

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

echo "🌐 Getting API URL..."
API_URL=$(aws cloudformation describe-stacks \
  --stack-name examassist-backend \
  --region $AWS_REGION \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' \
  --output text)

echo ""
echo "🎉 Backend deployment completed successfully!"
echo ""
echo "📋 Your DynamoDB backend is now live:"
echo "   🔌 API URL: $API_URL"
echo "   🗄️  Database: DynamoDB tables created automatically"
echo ""
echo "🧪 Test your API:"
echo "   curl $API_URL"
echo ""
echo "📝 Next steps:"
echo "   1. Update your frontend VITE_API_URL to: $API_URL"
echo "   2. Test your endpoints"
echo "   3. Deploy your frontend"
echo ""
echo "🔑 Save these for your frontend .env:"
echo "   VITE_API_URL=$API_URL"
echo ""