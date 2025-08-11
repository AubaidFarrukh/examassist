/** @format */

import { DynamoDBClient, CreateTableCommand, ListTablesCommand } from "@aws-sdk/client-dynamodb";

const client = new DynamoDBClient({
  region: "us-east-1",
  endpoint: "http://localhost:8000",
  credentials: {
    accessKeyId: "local",
    secretAccessKey: "local",
  },
});

const TABLE_NAME = "ExamAssist-App";

async function createTable() {
  try {
    // Check if table already exists
    const listCommand = new ListTablesCommand({});
    const existingTables = await client.send(listCommand);

    if (existingTables.TableNames?.includes(TABLE_NAME)) {
      console.log(`✅ Table '${TABLE_NAME}' already exists`);
      return;
    }

    console.log(`🔄 Creating table '${TABLE_NAME}'...`);

    const params = {
      TableName: TABLE_NAME,
      KeySchema: [
        { AttributeName: "PK", KeyType: "HASH" },
        { AttributeName: "SK", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "PK", AttributeType: "S" },
        { AttributeName: "SK", AttributeType: "S" },
        { AttributeName: "GSI1PK", AttributeType: "S" },
        { AttributeName: "GSI1SK", AttributeType: "S" },
        { AttributeName: "GSI2PK", AttributeType: "S" },
        { AttributeName: "GSI2SK", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "GSI1",
          KeySchema: [
            { AttributeName: "GSI1PK", KeyType: "HASH" },
            { AttributeName: "GSI1SK", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
          BillingMode: "PAY_PER_REQUEST",
        },
        {
          IndexName: "GSI2",
          KeySchema: [
            { AttributeName: "GSI2PK", KeyType: "HASH" },
            { AttributeName: "GSI2SK", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
          BillingMode: "PAY_PER_REQUEST",
        },
      ],
      BillingMode: "PAY_PER_REQUEST",
    };

    const command = new CreateTableCommand(params);
    const result = await client.send(command);

    console.log("✅ Table created successfully!");
    console.log("📊 You can view the table at: http://localhost:8001");
  } catch (error) {
    console.error("❌ Error creating table:", error);
    process.exit(1);
  }
}

// Run the function
createTable();
