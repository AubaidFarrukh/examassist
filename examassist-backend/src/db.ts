/** @format */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

console.log("db.ts: Setting up DynamoDB connection...");
console.log("AWS_REGION:", process.env.AWS_REGION || "us-east-1");
console.log("DYNAMODB_TABLE_NAME:", process.env.DYNAMODB_TABLE_NAME || "ExamAssist-App");

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
    },
  }),
});

export const docClient = DynamoDBDocumentClient.from(client);
export const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || "ExamAssist-App";

console.log("✅ DynamoDB client configured");
