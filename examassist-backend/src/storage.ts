/** @format */

import {
  GetCommand,
  PutCommand,
  UpdateCommand,
  QueryCommand,
  ScanCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import { docClient, TABLE_NAME } from "./db";

import type {
  User,
  UpsertUser,
  InsertReferral,
  Referral,
  InsertContentSubmission,
  ContentSubmission,
  InsertOffer,
  Offer,
  InsertPayment,
  Payment,
  PaymentConfig,
  InsertPaymentConfig,
} from "./schema";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByReferralCode(referralCode: string): Promise<User | undefined>;
  updateUserEarnings(userId: string, amount: string): Promise<void>;
  updateUserBalance(userId: string, amount: string): Promise<void>;
  updateStripeCustomerId(userId: string, customerId: string): Promise<void>;
  getLeaderboard(limit?: number): Promise<User[]>;

  // Referral operations
  createReferral(referral: InsertReferral): Promise<Referral>;
  getReferralsByUser(userId: string): Promise<Referral[]>;
  getReferralByEmail(email: string): Promise<Referral | undefined>;
  updateReferralStatus(
    referralId: number,
    signupCompleted?: boolean,
    subscriptionCompleted?: boolean
  ): Promise<void>;

  // Content operations
  createContentSubmission(content: InsertContentSubmission): Promise<ContentSubmission>;
  getContentSubmissionsByUser(userId: string): Promise<ContentSubmission[]>;
  getPendingContentSubmissions(): Promise<ContentSubmission[]>;
  updateContentSubmissionStatus(
    submissionId: number,
    status: string,
    rejectionReason?: string,
    engagementBonus?: string,
    reachBonus?: string,
    conversionBonus?: string
  ): Promise<ContentSubmission>;
  getContentSubmissionsCountByUserToday(userId: string): Promise<number>;
  checkDuplicateUrl(url: string): Promise<boolean>;

  // Offer operations
  createOffer(offer: InsertOffer): Promise<Offer>;
  getOffers(): Promise<Offer[]>;
  updateOffer(offerId: number, offer: Partial<InsertOffer>): Promise<Offer>;
  deleteOffer(offerId: number): Promise<void>;

  // Payment operations
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPaymentsByUser(userId: string): Promise<Payment[]>;
  updatePaymentStatus(paymentIntentId: string, status: string): Promise<void>;

  // Payment Configuration operations
  getPaymentConfigs(): Promise<PaymentConfig[]>;
  upsertPaymentConfig(config: InsertPaymentConfig): Promise<PaymentConfig>;
  getPaymentConfigByPlatform(platform: string): Promise<PaymentConfig | undefined>;

  // AI Analysis operations
  getAIAnalysisStats(): Promise<any>;
  getRecentAIAnalysis(limit?: number): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  // === USER OPERATIONS ===

  async getUser(id: string): Promise<User | undefined> {
    const command = new GetCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: `USER#${id}`,
        SK: "PROFILE",
      },
    });

    const result = await docClient.send(command);
    if (!result.Item) return undefined;

    return this.mapDynamoItemToUser(result.Item);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const referralCode = `${userData.firstName || "USER"}${Date.now()
      .toString()
      .slice(-6)}REF`.toUpperCase();
    const now = new Date().toISOString();

    // Check if user exists to preserve referralCode
    const existingUser = await this.getUser(userData.id);
    const finalReferralCode = existingUser?.referralCode || referralCode;

    const user = {
      PK: `USER#${userData.id}`,
      SK: "PROFILE",
      GSI1PK: `USER_EMAIL#${userData.email}`,
      GSI1SK: "PROFILE",
      GSI2PK: `REFERRAL_CODE#${finalReferralCode}`,
      GSI2SK: "USER",
      id: userData.id,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      profileImageUrl: userData.profileImageUrl,
      referralCode: finalReferralCode,
      totalEarnings: existingUser?.totalEarnings || "0.00",
      accountBalance: existingUser?.accountBalance || "0.00",
      stripeCustomerId: existingUser?.stripeCustomerId || null,
      createdAt: existingUser?.createdAt?.toISOString() || now,
      updatedAt: now,
    };

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: user,
    });

    await docClient.send(command);
    return this.mapDynamoItemToUser(user);
  }

  async getUserByReferralCode(referralCode: string): Promise<User | undefined> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI2",
      KeyConditionExpression: "GSI2PK = :pk AND GSI2SK = :sk",
      ExpressionAttributeValues: {
        ":pk": `REFERRAL_CODE#${referralCode}`,
        ":sk": "USER",
      },
    });

    const result = await docClient.send(command);
    if (!result.Items?.[0]) return undefined;

    return this.mapDynamoItemToUser(result.Items[0]);
  }

  async updateUserEarnings(userId: string, amount: string): Promise<void> {
    // First get current user data
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    const currentEarnings = parseFloat(user.totalEarnings || "0");
    const newTotal = (currentEarnings + parseFloat(amount)).toFixed(2);

    const command = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: `USER#${userId}`,
        SK: "PROFILE",
      },
      UpdateExpression: "SET totalEarnings = :newTotal, updatedAt = :now",
      ExpressionAttributeValues: {
        ":newTotal": newTotal,
        ":now": new Date().toISOString(),
      },
    });

    await docClient.send(command);
  }

  async updateUserBalance(userId: string, amount: string): Promise<void> {
    // First get current user data
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");

    const currentBalance = parseFloat(user.accountBalance || "0");
    const newBalance = (currentBalance + parseFloat(amount)).toFixed(2);

    const command = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: `USER#${userId}`,
        SK: "PROFILE",
      },
      UpdateExpression: "SET accountBalance = :newBalance, updatedAt = :now",
      ExpressionAttributeValues: {
        ":newBalance": newBalance,
        ":now": new Date().toISOString(),
      },
    });

    await docClient.send(command);
  }

  async updateStripeCustomerId(userId: string, customerId: string): Promise<void> {
    const command = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: `USER#${userId}`,
        SK: "PROFILE",
      },
      UpdateExpression: "SET stripeCustomerId = :customerId, updatedAt = :now",
      ExpressionAttributeValues: {
        ":customerId": customerId,
        ":now": new Date().toISOString(),
      },
    });

    await docClient.send(command);
  }

  async getLeaderboard(limit = 100): Promise<User[]> {
    const command = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "SK = :profile",
      ExpressionAttributeValues: {
        ":profile": "PROFILE",
      },
      Limit: limit,
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToUser(item)).sort(
      (a, b) => parseFloat(b.totalEarnings) - parseFloat(a.totalEarnings)
    );
  }

  // === REFERRAL OPERATIONS ===

  async createReferral(referralData: InsertReferral): Promise<Referral> {
    const referralId = uuidv4();
    const now = new Date().toISOString();

    const referral = {
      PK: `USER#${referralData.referrerUserId}`,
      SK: `REFERRAL#${referralId}`,
      GSI1PK: `REFERRAL_EMAIL#${referralData.referredEmail}`,
      GSI1SK: "REFERRAL",
      id: parseInt(referralId.replace(/-/g, "").substring(0, 8), 16), // Convert to number for compatibility
      referrerUserId: referralData.referrerUserId,
      referredUserId: referralData.referredUserId || null,
      referredEmail: referralData.referredEmail,
      referralCodeUsed: referralData.referralCodeUsed,
      referralDate: now,
      signupCompleted: referralData.signupCompleted || false,
      firstSubscriptionCompleted: referralData.firstSubscriptionCompleted || false,
      referrerRewardAmount: "25.00",
      refereeDiscountAmount: "10.00",
      actualId: referralId, // Store UUID for internal use
    };

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: referral,
    });

    await docClient.send(command);
    return this.mapDynamoItemToReferral(referral);
  }

  async getReferralsByUser(userId: string): Promise<Referral[]> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":pk": `USER#${userId}`,
        ":sk": "REFERRAL#",
      },
      ScanIndexForward: false,
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToReferral(item));
  }

  async getReferralByEmail(email: string): Promise<Referral | undefined> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :pk AND GSI1SK = :sk",
      ExpressionAttributeValues: {
        ":pk": `REFERRAL_EMAIL#${email}`,
        ":sk": "REFERRAL",
      },
    });

    const result = await docClient.send(command);
    if (!result.Items?.[0]) return undefined;

    return this.mapDynamoItemToReferral(result.Items[0]);
  }

  async updateReferralStatus(
    referralId: number,
    signupCompleted?: boolean,
    subscriptionCompleted?: boolean
  ): Promise<void> {
    const scanCommand = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "id = :referralId AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":referralId": referralId,
        ":sk": "REFERRAL#",
      },
    });

    const scanResult = await docClient.send(scanCommand);
    if (!scanResult.Items?.length) {
      throw new Error("Referral not found");
    }

    const item = scanResult.Items[0];
    const updateParts: string[] = [];
    const expressionAttributeValues: any = {};

    if (signupCompleted !== undefined) {
      updateParts.push("signupCompleted = :signupCompleted");
      expressionAttributeValues[":signupCompleted"] = signupCompleted;
    }

    if (subscriptionCompleted !== undefined) {
      updateParts.push("firstSubscriptionCompleted = :firstSubscriptionCompleted");
      expressionAttributeValues[":firstSubscriptionCompleted"] = subscriptionCompleted;
    }

    if (updateParts.length === 0) {
      return;
    }

    const updateCommand = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: item.PK,
        SK: item.SK,
      },
      UpdateExpression: `SET ${updateParts.join(", ")}`,
      ExpressionAttributeValues: expressionAttributeValues,
    });

    await docClient.send(updateCommand);
  }

  // === CONTENT OPERATIONS ===

  async createContentSubmission(contentData: any): Promise<ContentSubmission> {
    const submissionId = uuidv4();
    const now = new Date().toISOString();
    const urlHash = crypto.createHash("md5").update(contentData.postUrl).digest("hex");

    const submission = {
      PK: `USER#${contentData.userId}`,
      SK: `CONTENT#${submissionId}`,
      GSI1PK: "CONTENT_STATUS#PENDING",
      GSI1SK: `CONTENT#${now}`,
      GSI2PK: `CONTENT_URL#${urlHash}`,
      GSI2SK: "CONTENT",
      id: parseInt(submissionId.replace(/-/g, "").substring(0, 8), 16),
      userId: contentData.userId,
      platform: contentData.platform,
      postUrl: contentData.postUrl,
      postDate: contentData.postDate ? contentData.postDate.toISOString() : null,
      daysSincePost: contentData.daysSincePost || 0,
      contentType: contentData.contentType,
      submissionDate: now,
      status: "PENDING",
      rejectionReason: null,
      aiAnalysis: contentData.aiAnalysis || null,
      qualityScore: contentData.qualityScore || null,
      autoApproved: false,
      baseReward: contentData.baseReward,
      engagementBonus: "0.00",
      reachBonus: "0.00",
      conversionBonus: "0.00",
      totalEarned: "0.00",
      reviewDate: null,
      actualId: submissionId,
    };

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: submission,
    });

    await docClient.send(command);
    return this.mapDynamoItemToContentSubmission(submission);
  }

  async getContentSubmissionsByUser(userId: string): Promise<ContentSubmission[]> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":pk": `USER#${userId}`,
        ":sk": "CONTENT#",
      },
      ScanIndexForward: false,
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToContentSubmission(item));
  }

  async getPendingContentSubmissions(): Promise<ContentSubmission[]> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :pk",
      ExpressionAttributeValues: {
        ":pk": "CONTENT_STATUS#PENDING",
      },
      ScanIndexForward: false,
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToContentSubmission(item));
  }

  async updateContentSubmissionStatus(
    submissionId: number,
    status: string,
    rejectionReason?: string,
    engagementBonus = "0.00",
    reachBonus = "0.00",
    conversionBonus = "0.00"
  ): Promise<ContentSubmission> {
    const scanCommand = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "id = :submissionId AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":submissionId": submissionId,
        ":sk": "CONTENT#",
      },
    });

    const scanResult = await docClient.send(scanCommand);
    if (!scanResult.Items?.length) {
      throw new Error("Content submission not found");
    }

    const item = scanResult.Items[0];
    const now = new Date().toISOString();

    let totalEarned = "0.00";
    if (status === "APPROVED") {
      const baseReward = parseFloat(item.baseReward || "0.00");
      const engagement = parseFloat(engagementBonus);
      const reach = parseFloat(reachBonus);
      const conversion = parseFloat(conversionBonus);
      totalEarned = (baseReward + engagement + reach + conversion).toFixed(2);
    }

    let updateExpression = "SET #status = :status, reviewDate = :now";
    const expressionAttributeNames: any = { "#status": "status" };
    const expressionAttributeValues: any = {
      ":status": status,
      ":now": now,
    };

    if (rejectionReason) {
      updateExpression += ", rejectionReason = :rejectionReason";
      expressionAttributeValues[":rejectionReason"] = rejectionReason;
    }

    if (status === "APPROVED") {
      updateExpression +=
        ", engagementBonus = :engagementBonus, reachBonus = :reachBonus, conversionBonus = :conversionBonus, totalEarned = :totalEarned, GSI1PK = :newGSI1PK";
      expressionAttributeValues[":engagementBonus"] = engagementBonus;
      expressionAttributeValues[":reachBonus"] = reachBonus;
      expressionAttributeValues[":conversionBonus"] = conversionBonus;
      expressionAttributeValues[":totalEarned"] = totalEarned;
      expressionAttributeValues[":newGSI1PK"] = `CONTENT_STATUS#${status}`;
    } else if (status === "REJECTED") {
      updateExpression += ", GSI1PK = :newGSI1PK";
      expressionAttributeValues[":newGSI1PK"] = `CONTENT_STATUS#${status}`;
    }

    const updateCommand = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: item.PK,
        SK: item.SK,
      },
      UpdateExpression: updateExpression,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: "ALL_NEW",
    });

    const result = await docClient.send(updateCommand);
    if (!result.Attributes) {
      throw new Error("Failed to update content submission");
    }

    return this.mapDynamoItemToContentSubmission(result.Attributes);
  }

  async getContentSubmissionsCountByUserToday(userId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = today.toISOString();

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = tomorrow.toISOString();

    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      FilterExpression: "submissionDate >= :today AND submissionDate < :tomorrow",
      ExpressionAttributeValues: {
        ":pk": `USER#${userId}`,
        ":sk": "CONTENT#",
        ":today": todayISO,
        ":tomorrow": tomorrowISO,
      },
    });

    const result = await docClient.send(command);
    return result.Items?.length || 0;
  }

  async checkDuplicateUrl(url: string): Promise<boolean> {
    const urlHash = crypto.createHash("md5").update(url).digest("hex");

    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI2",
      KeyConditionExpression: "GSI2PK = :pk AND GSI2SK = :sk",
      ExpressionAttributeValues: {
        ":pk": `CONTENT_URL#${urlHash}`,
        ":sk": "CONTENT",
      },
    });

    const result = await docClient.send(command);
    return result.Items?.length > 0;
  }

  // === OFFER OPERATIONS ===

  async createOffer(offerData: InsertOffer): Promise<Offer> {
    const offerId = uuidv4();
    const now = new Date().toISOString();

    const offer = {
      PK: "ADMIN",
      SK: `OFFER#${offerId}`,
      id: parseInt(offerId.replace(/-/g, "").substring(0, 8), 16),
      name: offerData.name,
      type: offerData.type,
      value: offerData.value,
      isActive: offerData.isActive !== false,
      createdAt: now,
      actualId: offerId,
    };

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: offer,
    });

    await docClient.send(command);
    return this.mapDynamoItemToOffer(offer);
  }

  async getOffers(): Promise<Offer[]> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":pk": "ADMIN",
        ":sk": "OFFER#",
      },
      ScanIndexForward: false,
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToOffer(item));
  }

  async updateOffer(offerId: number, offerData: Partial<InsertOffer>): Promise<Offer> {
    const scanCommand = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "id = :offerId AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":offerId": offerId,
        ":sk": "OFFER#",
      },
    });

    const scanResult = await docClient.send(scanCommand);
    if (!scanResult.Items?.length) {
      throw new Error("Offer not found");
    }

    const item = scanResult.Items[0];
    const updateParts: string[] = [];
    const expressionAttributeValues: any = {};

    if (offerData.name !== undefined) {
      updateParts.push("name = :name");
      expressionAttributeValues[":name"] = offerData.name;
    }

    if (offerData.type !== undefined) {
      updateParts.push("#type = :type");
      expressionAttributeValues[":type"] = offerData.type;
    }

    if (offerData.value !== undefined) {
      updateParts.push("#value = :value");
      expressionAttributeValues[":value"] = offerData.value;
    }

    if (offerData.isActive !== undefined) {
      updateParts.push("isActive = :isActive");
      expressionAttributeValues[":isActive"] = offerData.isActive;
    }

    if (updateParts.length === 0) {
      return this.mapDynamoItemToOffer(item);
    }

    const updateCommand = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: item.PK,
        SK: item.SK,
      },
      UpdateExpression: `SET ${updateParts.join(", ")}`,
      ExpressionAttributeNames: {
        "#type": "type",
        "#value": "value",
      },
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: "ALL_NEW",
    });

    const result = await docClient.send(updateCommand);
    if (!result.Attributes) {
      throw new Error("Failed to update offer");
    }

    return this.mapDynamoItemToOffer(result.Attributes);
  }

  async deleteOffer(offerId: number): Promise<void> {
    const scanCommand = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "id = :offerId AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":offerId": offerId,
        ":sk": "OFFER#",
      },
    });

    const scanResult = await docClient.send(scanCommand);
    if (!scanResult.Items?.length) {
      throw new Error("Offer not found");
    }

    const item = scanResult.Items[0];
    const deleteCommand = new DeleteCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: item.PK,
        SK: item.SK,
      },
    });

    await docClient.send(deleteCommand);
  }

  // === PAYMENT OPERATIONS ===

  async createPayment(paymentData: InsertPayment): Promise<Payment> {
    const paymentId = uuidv4();
    const now = new Date().toISOString();

    const payment = {
      PK: `USER#${paymentData.userId}`,
      SK: `PAYMENT#${paymentId}`,
      GSI1PK: `STRIPE_INTENT#${paymentData.stripePaymentIntentId}`,
      GSI1SK: "PAYMENT",
      id: parseInt(paymentId.replace(/-/g, "").substring(0, 8), 16),
      userId: paymentData.userId,
      stripePaymentIntentId: paymentData.stripePaymentIntentId,
      amount: paymentData.amount,
      currency: paymentData.currency || "gbp",
      status: paymentData.status,
      paymentMethod: paymentData.paymentMethod,
      description: paymentData.description,
      createdAt: now,
      actualId: paymentId,
    };

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: payment,
    });

    await docClient.send(command);
    return this.mapDynamoItemToPayment(payment);
  }

  async getPaymentsByUser(userId: string): Promise<Payment[]> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":pk": `USER#${userId}`,
        ":sk": "PAYMENT#",
      },
      ScanIndexForward: false,
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToPayment(item));
  }

  async updatePaymentStatus(paymentIntentId: string, status: string): Promise<void> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "GSI1",
      KeyConditionExpression: "GSI1PK = :pk AND GSI1SK = :sk",
      ExpressionAttributeValues: {
        ":pk": `STRIPE_INTENT#${paymentIntentId}`,
        ":sk": "PAYMENT",
      },
    });

    const result = await docClient.send(command);
    if (result.Items?.[0]) {
      const item = result.Items[0];
      const updateCommand = new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: item.PK,
          SK: item.SK,
        },
        UpdateExpression: "SET #status = :status",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":status": status,
        },
      });

      await docClient.send(updateCommand);
    }
  }

  // === PAYMENT CONFIG OPERATIONS ===

  async getPaymentConfigs(): Promise<PaymentConfig[]> {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":pk": "ADMIN",
        ":sk": "PAYMENT_CONFIG#",
      },
    });

    const result = await docClient.send(command);
    if (!result.Items) return [];

    return result.Items.map((item) => this.mapDynamoItemToPaymentConfig(item));
  }

  async upsertPaymentConfig(configData: InsertPaymentConfig): Promise<PaymentConfig> {
    const now = new Date().toISOString();

    const config = {
      PK: "ADMIN",
      SK: `PAYMENT_CONFIG#${configData.platform}`,
      id: uuidv4(),
      platform: configData.platform,
      baseReward: configData.baseReward,
      maxReward: configData.maxReward,
      referralReward: configData.referralReward || "25.00",
      createdAt: now,
      updatedAt: now,
    };

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: config,
    });

    await docClient.send(command);
    return this.mapDynamoItemToPaymentConfig(config);
  }

  async getPaymentConfigByPlatform(platform: string): Promise<PaymentConfig | undefined> {
    const command = new GetCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: "ADMIN",
        SK: `PAYMENT_CONFIG#${platform}`,
      },
    });

    const result = await docClient.send(command);
    if (!result.Item) return undefined;

    return this.mapDynamoItemToPaymentConfig(result.Item);
  }

  // === AI ANALYSIS OPERATIONS ===

  async getAIAnalysisStats(): Promise<any> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoISO = thirtyDaysAgo.toISOString();

    const scanCommand = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "begins_with(SK, :sk)",
      ExpressionAttributeValues: {
        ":sk": "CONTENT#",
      },
    });

    const result = await docClient.send(scanCommand);
    if (!result.Items?.length) {
      return {
        totalAnalyzed: 0,
        autoApprovalRate: 0,
        avgQualityScore: 0,
        manualReviewsSaved: 0,
      };
    }

    const allSubmissions = result.Items;

    const totalAnalyzed = allSubmissions.filter((item) => item.aiAnalysis).length;
    const autoApproved = allSubmissions.filter((item) => item.autoApproved === true).length;

    const qualityScores = allSubmissions
      .filter((item) => item.qualityScore != null)
      .map((item) => parseFloat(item.qualityScore));
    const avgQualityScore =
      qualityScores.length > 0
        ? qualityScores.reduce((sum, score) => sum + score, 0) / qualityScores.length
        : 0;

    const recentSubmissions = allSubmissions.filter(
      (item) => item.submissionDate >= thirtyDaysAgoISO
    );
    const recentAutoApproved = recentSubmissions.filter(
      (item) => item.autoApproved === true
    ).length;
    const recentTotal = recentSubmissions.length;

    const autoApprovalRate =
      recentTotal > 0 ? Math.round((recentAutoApproved / recentTotal) * 100) : 0;

    return {
      totalAnalyzed,
      autoApprovalRate,
      avgQualityScore: Math.round(avgQualityScore * 100) / 100,
      manualReviewsSaved: autoApproved,
    };
  }

  async getRecentAIAnalysis(limit = 20): Promise<any[]> {
    const scanCommand = new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: "begins_with(SK, :sk) AND attribute_exists(aiAnalysis)",
      ExpressionAttributeValues: {
        ":sk": "CONTENT#",
      },
      Limit: limit * 3,
    });

    const result = await docClient.send(scanCommand);
    if (!result.Items?.length) return [];

    const contentItems = result.Items.filter((item) => item.aiAnalysis)
      .sort((a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime())
      .slice(0, limit);

    const userIds = [...new Set(contentItems.map((item) => item.userId))];
    const userMap = new Map();

    for (const userId of userIds) {
      const user = await this.getUser(userId);
      if (user) {
        userMap.set(userId, {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        });
      }
    }

    return contentItems.map((item) => ({
      id: item.id,
      platform: item.platform,
      contentType: item.contentType,
      postUrl: item.postUrl,
      status: item.status,
      aiAnalysis: item.aiAnalysis,
      qualityScore: item.qualityScore,
      autoApproved: item.autoApproved,
      submissionDate: item.submissionDate,
      user: userMap.get(item.userId) || null,
    }));
  }

  // === HELPER METHODS FOR MAPPING ===

  private mapDynamoItemToUser(item: any): User {
    return {
      id: item.id,
      email: item.email,
      firstName: item.firstName,
      lastName: item.lastName,
      profileImageUrl: item.profileImageUrl,
      referralCode: item.referralCode,
      totalEarnings: item.totalEarnings,
      accountBalance: item.accountBalance,
      stripeCustomerId: item.stripeCustomerId,
      createdAt: new Date(item.createdAt),
      updatedAt: new Date(item.updatedAt),
    };
  }

  private mapDynamoItemToReferral(item: any): Referral {
    return {
      id: item.id,
      referrerUserId: item.referrerUserId,
      referredUserId: item.referredUserId,
      referredEmail: item.referredEmail,
      referralCodeUsed: item.referralCodeUsed,
      referralDate: new Date(item.referralDate),
      signupCompleted: item.signupCompleted,
      firstSubscriptionCompleted: item.firstSubscriptionCompleted,
      referrerRewardAmount: item.referrerRewardAmount,
      refereeDiscountAmount: item.refereeDiscountAmount,
    };
  }

  private mapDynamoItemToContentSubmission(item: any): ContentSubmission {
    return {
      id: item.id,
      userId: item.userId,
      platform: item.platform,
      postUrl: item.postUrl,
      postDate: item.postDate ? new Date(item.postDate) : null,
      daysSincePost: item.daysSincePost,
      contentType: item.contentType,
      submissionDate: new Date(item.submissionDate),
      status: item.status,
      rejectionReason: item.rejectionReason,
      aiAnalysis: item.aiAnalysis,
      qualityScore: item.qualityScore,
      autoApproved: item.autoApproved,
      baseReward: item.baseReward,
      engagementBonus: item.engagementBonus,
      reachBonus: item.reachBonus,
      conversionBonus: item.conversionBonus,
      totalEarned: item.totalEarned,
      reviewDate: item.reviewDate ? new Date(item.reviewDate) : null,
    };
  }

  private mapDynamoItemToOffer(item: any): Offer {
    return {
      id: item.id,
      name: item.name,
      type: item.type,
      value: item.value,
      isActive: item.isActive,
      createdAt: new Date(item.createdAt),
    };
  }

  private mapDynamoItemToPayment(item: any): Payment {
    return {
      id: item.id,
      userId: item.userId,
      stripePaymentIntentId: item.stripePaymentIntentId,
      amount: item.amount,
      currency: item.currency,
      status: item.status,
      paymentMethod: item.paymentMethod,
      description: item.description,
      createdAt: new Date(item.createdAt),
    };
  }

  private mapDynamoItemToPaymentConfig(item: any): PaymentConfig {
    return {
      id: item.id,
      platform: item.platform,
      baseReward: item.baseReward,
      maxReward: item.maxReward,
      referralReward: item.referralReward,
      createdAt: new Date(item.createdAt),
      updatedAt: new Date(item.updatedAt),
    };
  }
}

export const storage = new DatabaseStorage();
