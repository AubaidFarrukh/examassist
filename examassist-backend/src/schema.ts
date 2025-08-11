/** @format */

import { z } from "zod";

// Keep only TypeScript types - remove all Drizzle table definitions

// User types
export type UpsertUser = {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
};

export type User = {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  referralCode: string;
  totalEarnings: string;
  accountBalance: string;
  stripeCustomerId?: string;
  createdAt: Date;
  updatedAt: Date;
};

// Referral types
export type InsertReferral = {
  referrerUserId: string;
  referredUserId?: string;
  referredEmail: string;
  referralCodeUsed: string;
  signupCompleted?: boolean;
  firstSubscriptionCompleted?: boolean;
};

export type Referral = {
  id: number;
  referrerUserId: string;
  referredUserId?: string;
  referredEmail: string;
  referralCodeUsed: string;
  referralDate: Date;
  signupCompleted: boolean;
  firstSubscriptionCompleted: boolean;
  referrerRewardAmount: string;
  refereeDiscountAmount: string;
};

// Content submission types
export type InsertContentSubmission = {
  userId: string;
  platform: string;
  postUrl: string;
  postDate?: Date;
  daysSincePost?: number;
  contentType: string;
  baseReward: string;
};

export type ContentSubmission = {
  id: number;
  userId: string;
  platform: string;
  postUrl: string;
  postDate?: Date | null;
  daysSincePost?: number;
  contentType: string;
  submissionDate: Date;
  status: string;
  rejectionReason?: string;
  aiAnalysis?: any;
  qualityScore?: string;
  autoApproved: boolean;
  baseReward: string;
  engagementBonus: string;
  reachBonus: string;
  conversionBonus: string;
  totalEarned: string;
  reviewDate?: Date | null;
};

// Offer types
export type InsertOffer = {
  name: string;
  type: string;
  value: string;
  isActive?: boolean;
};

export type Offer = {
  id: number;
  name: string;
  type: string;
  value: string;
  isActive: boolean;
  createdAt: Date;
};

// Payment types
export type InsertPayment = {
  userId: string;
  stripePaymentIntentId: string;
  amount: string;
  currency?: string;
  status: string;
  paymentMethod?: string;
  description?: string;
};

export type Payment = {
  id: number;
  userId: string;
  stripePaymentIntentId: string;
  amount: string;
  currency: string;
  status: string;
  paymentMethod?: string;
  description?: string;
  createdAt: Date;
};

// Payment Config types
export type InsertPaymentConfig = {
  platform: string;
  baseReward: string;
  maxReward: string;
  referralReward?: string;
};

export type PaymentConfig = {
  id: string;
  platform: string;
  baseReward: string;
  maxReward: string;
  referralReward: string;
  createdAt: Date;
  updatedAt: Date;
};

// Zod validation schemas (keep these for validation)
export const insertUserSchema = z.object({
  id: z.string(),
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  profileImageUrl: z.string().url().optional(),
});

export const insertReferralSchema = z.object({
  referrerUserId: z.string(),
  referredUserId: z.string().optional(),
  referredEmail: z.string().email(),
  referralCodeUsed: z.string(),
  signupCompleted: z.boolean().optional(),
  firstSubscriptionCompleted: z.boolean().optional(),
});

export const insertContentSubmissionSchema = z.object({
  userId: z.string(),
  platform: z.string(),
  postUrl: z.string().url(),
  postDate: z.date().optional(),
  daysSincePost: z.number().optional(),
  contentType: z.string(),
  baseReward: z.string(),
});

export const insertOfferSchema = z.object({
  name: z.string(),
  type: z.string(),
  value: z.string(),
  isActive: z.boolean().optional(),
});

export const insertPaymentSchema = z.object({
  userId: z.string(),
  stripePaymentIntentId: z.string(),
  amount: z.string(),
  currency: z.string().optional(),
  status: z.string(),
  paymentMethod: z.string().optional(),
  description: z.string().optional(),
});

export const insertPaymentConfigSchema = z.object({
  platform: z.string(),
  baseReward: z.string(),
  maxReward: z.string(),
  referralReward: z.string().optional(),
});

// Type inference from Zod schemas
export type InsertPaymentConfigType = z.infer<typeof insertPaymentConfigSchema>;
