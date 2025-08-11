/** @format */

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  referralCode: string;
  accountBalance: string;
  totalEarnings: string;
}

export interface ContentSubmission {
  id: string;
  title: string;
  description: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  platform: string;
  submittedAt: string;
  reviewedAt?: string;
  earnings?: string;
  userId: string;
}

export interface Referral {
  id: string;
  referredUserId: string;
  referredUser: {
    firstName: string;
    lastName: string;
    email: string;
  };
  firstSubscriptionCompleted: boolean;
  createdAt: string;
  earnings?: string;
}

export interface LeaderboardUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl?: string;
  totalEarnings: string;
  rank: number;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  platform: string;
  reward: string;
  isActive: boolean;
  createdAt: string;
}

export interface AIStats {
  autoApprovalRate: number;
  avgQualityScore: string;
  totalAnalyzed: number;
  manualReviewsSaved: number;
}

export interface AIAnalysis {
  id: string;
  contentId: string;
  qualityScore: number;
  decision: string;
  reasoning: string;
  createdAt: string;
}

export interface ApiError {
  message: string;
  status?: number;
}
