/** @format */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomBytes } from "crypto";

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "eu-west-2",
});

const docClient = DynamoDBDocumentClient.from(client);

const TABLES = {
  USERS: process.env.DYNAMODB_USERS_TABLE || "examassist-users",
  EXAMS: process.env.DYNAMODB_EXAMS_TABLE || "examassist-exams",
  QUESTIONS: process.env.DYNAMODB_QUESTIONS_TABLE || "examassist-questions",
  SESSIONS: process.env.DYNAMODB_SESSIONS_TABLE || "examassist-sessions",
};

export interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  referralCode: string;
  totalEarnings: number;
  accountBalance: number;
  stripeCustomerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertUser {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
}

function generateReferralCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}

export class DynamoDBStorage {
  async upsertUser(userData: UpsertUser): Promise<User> {
    const now = new Date().toISOString();

    try {
      const existingUser = await this.getUserById(userData.id);

      if (existingUser) {
        const updateParams = {
          TableName: TABLES.USERS,
          Key: { id: userData.id },
          UpdateExpression:
            "SET #email = :email, #firstName = :firstName, #lastName = :lastName, #profileImageUrl = :profileImageUrl, #updatedAt = :updatedAt",
          ExpressionAttributeNames: {
            "#email": "email",
            "#firstName": "firstName",
            "#lastName": "lastName",
            "#profileImageUrl": "profileImageUrl",
            "#updatedAt": "updatedAt",
          },
          ExpressionAttributeValues: {
            ":email": userData.email,
            ":firstName": userData.firstName,
            ":lastName": userData.lastName,
            ":profileImageUrl": userData.profileImageUrl,
            ":updatedAt": now,
          },
          ReturnValues: "ALL_NEW",
        };

        const result = await docClient.send(new UpdateCommand(updateParams));
        return result.Attributes as User;
      } else {
        const newUser: User = {
          id: userData.id,
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          referralCode: generateReferralCode(),
          totalEarnings: 0,
          accountBalance: 0,
          createdAt: now,
          updatedAt: now,
        };

        await docClient.send(
          new PutCommand({
            TableName: TABLES.USERS,
            Item: newUser,
          })
        );

        return newUser;
      }
    } catch (error) {
      console.error("Error upserting user:", error);
      throw error;
    }
  }

  async getUserById(id: string): Promise<User | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: TABLES.USERS,
          Key: { id },
        })
      );

      return (result.Item as User) || null;
    } catch (error) {
      console.error("Error getting user by ID:", error);
      throw error;
    }
  }

  async getUserByEmail(email: string): Promise<User | null> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLES.USERS,
          IndexName: "email-index",
          KeyConditionExpression: "email = :email",
          ExpressionAttributeValues: {
            ":email": email,
          },
        })
      );

      return (result.Items?.[0] as User) || null;
    } catch (error) {
      console.error("Error getting user by email:", error);
      throw error;
    }
  }

  async updateUser(id: string, updates: Partial<Omit<User, "id" | "createdAt">>): Promise<User> {
    try {
      const updateExpression: string[] = [];
      const expressionAttributeNames: Record<string, string> = {};
      const expressionAttributeValues: Record<string, any> = {};

      Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
          updateExpression.push(`#${key} = :${key}`);
          expressionAttributeNames[`#${key}`] = key;
          expressionAttributeValues[`:${key}`] = value;
        }
      });

      updateExpression.push("#updatedAt = :updatedAt");
      expressionAttributeNames["#updatedAt"] = "updatedAt";
      expressionAttributeValues[":updatedAt"] = new Date().toISOString();

      const result = await docClient.send(
        new UpdateCommand({
          TableName: TABLES.USERS,
          Key: { id },
          UpdateExpression: `SET ${updateExpression.join(", ")}`,
          ExpressionAttributeNames: expressionAttributeNames,
          ExpressionAttributeValues: expressionAttributeValues,
          ReturnValues: "ALL_NEW",
        })
      );

      return result.Attributes as User;
    } catch (error) {
      console.error("Error updating user:", error);
      throw error;
    }
  }

  async deleteUser(id: string): Promise<void> {
    try {
      await docClient.send(
        new DeleteCommand({
          TableName: TABLES.USERS,
          Key: { id },
        })
      );
    } catch (error) {
      console.error("Error deleting user:", error);
      throw error;
    }
  }

  async getAllUsers(): Promise<User[]> {
    try {
      const result = await docClient.send(
        new ScanCommand({
          TableName: TABLES.USERS,
        })
      );

      return (result.Items as User[]) || [];
    } catch (error) {
      console.error("Error getting all users:", error);
      throw error;
    }
  }

  async createExam(examData: any): Promise<any> {
    try {
      const examId = randomBytes(16).toString("hex");
      const now = new Date().toISOString();

      const exam = {
        id: examId,
        ...examData,
        createdAt: now,
        updatedAt: now,
      };

      await docClient.send(
        new PutCommand({
          TableName: TABLES.EXAMS,
          Item: exam,
        })
      );

      return exam;
    } catch (error) {
      console.error("Error creating exam:", error);
      throw error;
    }
  }

  async getExamsByUserId(userId: string): Promise<any[]> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLES.EXAMS,
          IndexName: "userId-createdAt-index",
          KeyConditionExpression: "userId = :userId",
          ExpressionAttributeValues: {
            ":userId": userId,
          },
          ScanIndexForward: false,
        })
      );

      return result.Items || [];
    } catch (error) {
      console.error("Error getting exams by user ID:", error);
      throw error;
    }
  }

  async getExamById(id: string): Promise<any | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: TABLES.EXAMS,
          Key: { id },
        })
      );

      return result.Item || null;
    } catch (error) {
      console.error("Error getting exam by ID:", error);
      throw error;
    }
  }

  async createQuestion(questionData: any): Promise<any> {
    try {
      const questionId = randomBytes(16).toString("hex");

      const question = {
        id: questionId,
        ...questionData,
      };

      await docClient.send(
        new PutCommand({
          TableName: TABLES.QUESTIONS,
          Item: question,
        })
      );

      return question;
    } catch (error) {
      console.error("Error creating question:", error);
      throw error;
    }
  }

  async getQuestionsByExamId(examId: string): Promise<any[]> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLES.QUESTIONS,
          IndexName: "examId-order-index",
          KeyConditionExpression: "examId = :examId",
          ExpressionAttributeValues: {
            ":examId": examId,
          },
          ScanIndexForward: true,
        })
      );

      return result.Items || [];
    } catch (error) {
      console.error("Error getting questions by exam ID:", error);
      throw error;
    }
  }
}

export const storage = new DynamoDBStorage();
