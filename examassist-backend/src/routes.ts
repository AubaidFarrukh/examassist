/** @format */

import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { analyzeContent } from "./ai-analysis";
import { insertReferralSchema, insertContentSubmissionSchema, insertOfferSchema } from "./schema";
import { z } from "zod";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("Missing required Stripe secret: STRIPE_SECRET_KEY");
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-06-30.basil",
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.get("/api/user", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const claims = user.claims;
      const _user = await storage.getUser(claims.sub);

      res.json(_user);
    } catch (error) {
      console.error("Error getting user data:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // User routes
  app.get("/api/users/leaderboard", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const leaderboard = await storage.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Referral routes
  app.post("/api/referrals/create", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertReferralSchema.parse({
        ...req.body,
        referrerUserId: userId,
      });

      // Check if referral code exists
      const referrer = await storage.getUserByReferralCode(validatedData.referralCodeUsed);
      if (!referrer) {
        return res.status(400).json({ message: "Invalid referral code" });
      }

      const referral = await storage.createReferral(validatedData);
      res.json(referral);
    } catch (error) {
      console.error("Error creating referral:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create referral" });
    }
  });

  app.get("/api/referrals/user/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const currentUserId = req.user.claims.sub;

      // Users can only view their own referrals
      if (userId !== currentUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const referrals = await storage.getReferralsByUser(userId);
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching referrals:", error);
      res.status(500).json({ message: "Failed to fetch referrals" });
    }
  });

  // Track sent referral invitation
  app.post("/api/referrals/send-invite", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { email } = req.body;

      console.log("Sending referral invite:", { userId, email });

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: "Invalid email format" });
      }

      // Get user's referral code
      const user = await storage.getUser(userId);
      console.log("Found user:", user ? "yes" : "no", user?.referralCode);

      if (!user || !user.referralCode) {
        return res.status(400).json({ message: "User referral code not found" });
      }

      // Check if referral already exists for this email
      const existingReferral = await storage.getReferralByEmail(email);
      console.log("Existing referral check:", existingReferral ? "found" : "none");

      if (existingReferral) {
        return res.status(400).json({ message: "Invitation already sent to this email address" });
      }

      // Create referral record
      console.log("Creating referral record...");
      const referralData = {
        referrerUserId: userId,
        referredEmail: email,
        referralCodeUsed: user.referralCode,
        signupCompleted: false,
        firstSubscriptionCompleted: false,
      };

      const referral = await storage.createReferral(referralData);
      console.log("Referral created successfully:", referral.id);

      res.json({ success: true, referral });
    } catch (error) {
      console.error("Error tracking referral invitation:", error);
      console.error("Error stack:", error instanceof Error ? error.stack : "Unknown error");
      res.status(500).json({
        message: "Failed to track referral",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.post("/api/referrals/update-status", isAuthenticated, async (req, res) => {
    try {
      const { referralId, signupCompleted, subscriptionCompleted } = req.body;

      await storage.updateReferralStatus(referralId, signupCompleted, subscriptionCompleted);

      // If subscription completed, award the referrer
      if (subscriptionCompleted) {
        const [referral] = await storage.getReferralsByUser(""); // This needs to be updated to get by ID
        if (referral) {
          await storage.updateUserEarnings(
            referral.referrerUserId,
            referral.referrerRewardAmount || "25.00"
          );
        }
      }

      res.json({ message: "Referral status updated successfully" });
    } catch (error) {
      console.error("Error updating referral status:", error);
      res.status(500).json({ message: "Failed to update referral status" });
    }
  });

  // AI Content Generation
  app.post("/api/content/generate", isAuthenticated, async (req, res) => {
    try {
      const { platform, contentType, customTopic } = req.body;

      if (!platform || !contentType) {
        return res.status(400).json({ message: "Platform and content type are required" });
      }

      if (contentType === "custom" && !customTopic) {
        return res.status(400).json({ message: "Custom topic is required for custom content" });
      }

      const { generateSocialMediaContent } = await import("./ai-content-generator");

      const content = await generateSocialMediaContent({
        platform,
        contentType,
        customTopic,
        websiteUrl: `https://${req.hostname}`,
      });

      console.log("Backend generated content:", content); // Debug log
      console.log("Backend response object:", { content }); // Debug log
      res.json({ content });
    } catch (error) {
      console.error("Error generating content:", error);
      res.status(500).json({ message: "Failed to generate content" });
    }
  });

  // Function to extract date from social media URLs
  function extractPostDateFromUrl(url: string): { postDate: Date; daysSincePost: number } {
    const now = new Date();
    let estimatedDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Default to 1 day ago

    try {
      // Twitter/X URL date extraction (status ID contains timestamp)
      if (url.includes("twitter.com") || url.includes("x.com")) {
        const statusMatch = url.match(/status\/(\d+)/);
        if (statusMatch) {
          // Twitter snowflake ID to timestamp conversion (approximate)
          const statusId = statusMatch[1];
          // For Twitter snowflake IDs, we can estimate based on the ID length and pattern
          // Newer IDs (longer) are more recent. This is a rough estimation.
          const idLength = statusId.length;
          if (idLength >= 19) {
            // Recent tweet (likely within last few days)
            estimatedDate = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
          } else if (idLength >= 18) {
            // Older tweet (likely within last week)
            estimatedDate = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
          } else {
            // Much older tweet
            estimatedDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          }
        }
      }

      // Instagram URL date extraction (limited without API)
      else if (url.includes("instagram.com")) {
        // Instagram doesn't embed date in URL, estimate based on current patterns
        estimatedDate = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000); // Default to 2 days ago
      }

      // YouTube URL date extraction (limited without API)
      else if (url.includes("youtube.com") || url.includes("youtu.be")) {
        // YouTube doesn't embed date in URL, estimate conservatively
        estimatedDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // Default to 1 week ago
      }

      // TikTok URL date extraction (limited)
      else if (url.includes("tiktok.com")) {
        estimatedDate = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000); // Default to 1 day ago
      }

      // Ensure date is not in the future
      if (estimatedDate > now) {
        estimatedDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      }
    } catch (error) {
      console.log("Error extracting date from URL:", error);
      // Fall back to 1 day ago
      estimatedDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const daysSincePost = Math.floor(
      (now.getTime() - estimatedDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      postDate: estimatedDate,
      daysSincePost: Math.max(0, daysSincePost),
    };
  }

  // Content routes
  app.post("/api/content/submit", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      // Check daily submission limit
      const todayCount = await storage.getContentSubmissionsCountByUserToday(userId);
      if (todayCount >= 5) {
        return res
          .status(400)
          .json({ message: "Daily submission limit reached (5 submissions per day)" });
      }

      // Validate URL matches selected platform
      const postUrl = req.body.postUrl;
      const platform = req.body.platform;

      if (
        platform === "Twitter" &&
        !postUrl.includes("twitter.com") &&
        !postUrl.includes("x.com")
      ) {
        return res.status(400).json({ message: "Twitter platform requires a Twitter/X.com URL" });
      }
      if (platform === "Instagram" && !postUrl.includes("instagram.com")) {
        return res
          .status(400)
          .json({ message: "Instagram platform requires an Instagram.com URL" });
      }
      if (
        platform === "YouTube" &&
        !postUrl.includes("youtube.com") &&
        !postUrl.includes("youtu.be")
      ) {
        return res
          .status(400)
          .json({ message: "YouTube platform requires a YouTube.com or youtu.be URL" });
      }
      if (platform === "TikTok" && !postUrl.includes("tiktok.com")) {
        return res.status(400).json({ message: "TikTok platform requires a TikTok.com URL" });
      }
      if (platform === "Facebook" && !postUrl.includes("facebook.com")) {
        return res.status(400).json({ message: "Facebook platform requires a Facebook.com URL" });
      }

      // Check for duplicate URL
      const isDuplicate = await storage.checkDuplicateUrl(postUrl);
      if (isDuplicate) {
        return res.status(400).json({ message: "This URL has already been submitted" });
      }

      // Extract post date from URL
      const { postDate, daysSincePost } = extractPostDateFromUrl(req.body.postUrl);

      // Calculate base reward based on content type
      let baseReward = "5.00"; // Default to Short-Form
      const contentType = req.body.contentType;

      if (contentType === "Short-Form") baseReward = "5.00";
      else if (contentType === "Long-Form") baseReward = "10.00";
      else if (contentType === "Educational-Video") baseReward = "50.00";
      else {
        // For backwards compatibility with existing content types
        if (
          contentType === "Story" ||
          contentType === "Short Video" ||
          contentType === "Short" ||
          contentType === "Post" ||
          contentType === "Single Tweet"
        )
          baseReward = "5.00";
        else if (contentType === "Tweet Thread" || contentType === "Long-Form Video")
          baseReward = "10.00";
        else if (contentType === "Educational Video") baseReward = "50.00";
      }

      // Apply payment adjustment based on days since posting
      // Full payment only after 7+ days, graduated scale for newer posts
      let paymentMultiplier = 1.0;
      if (daysSincePost < 1) paymentMultiplier = 0.2; // 20% for same day
      else if (daysSincePost < 3) paymentMultiplier = 0.4; // 40% for 1-2 days
      else if (daysSincePost < 7) paymentMultiplier = 0.7; // 70% for 3-6 days
      // else 100% for 7+ days

      const adjustedReward = (parseFloat(baseReward) * paymentMultiplier).toFixed(2);

      const validatedData = insertContentSubmissionSchema.parse({
        ...req.body,
        userId,
        baseReward: adjustedReward,
        postDate: postDate,
        daysSincePost: daysSincePost,
      });

      // Perform AI analysis
      console.log("Starting AI analysis for content submission...");
      const aiAnalysis = await analyzeContent(
        validatedData.platform,
        validatedData.contentType,
        validatedData.postUrl
      );

      // Create submission with AI analysis - always set initial status to PENDING
      const submissionData = {
        ...validatedData,
        aiAnalysis: aiAnalysis,
        qualityScore: aiAnalysis.qualityScore.toString(),
        autoApproved: false, // Always false initially
        status: "PENDING", // Always PENDING initially as requested
        reviewDate: null, // Always null initially
        rejectionReason: null, // No rejection reason initially
      };

      const submission = await storage.createContentSubmission(submissionData);

      // No auto-approval - all content goes through review process
      console.log(`Content submitted for review by user ${userId}, baseReward: ${adjustedReward}`);

      const paymentExplanation =
        daysSincePost >= 7
          ? "Full payment available (7+ days since posting)"
          : daysSincePost >= 3
          ? `Partial payment (${Math.round(
              paymentMultiplier * 100
            )}% - post is ${daysSincePost} days old)`
          : daysSincePost >= 1
          ? `Limited payment (${Math.round(
              paymentMultiplier * 100
            )}% - post is ${daysSincePost} days old)`
          : `Minimal payment (${Math.round(paymentMultiplier * 100)}% - posted today)`;

      res.json({
        ...submission,
        aiAnalysis: aiAnalysis,
        message: `Content submitted for review! Adjusted reward: £${adjustedReward}. ${paymentExplanation}. Our AI analysis will help with the review process.`,
      });
    } catch (error) {
      console.error("Error submitting content:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to submit content" });
    }
  });

  app.get("/api/content/user/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const currentUserId = req.user.claims.sub;

      // Users can only view their own content
      if (userId !== currentUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const submissions = await storage.getContentSubmissionsByUser(userId);
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching content submissions:", error);
      res.status(500).json({ message: "Failed to fetch content submissions" });
    }
  });

  app.get("/api/content/pending", isAuthenticated, async (req, res) => {
    try {
      const submissions = await storage.getPendingContentSubmissions();
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching pending content:", error);
      res.status(500).json({ message: "Failed to fetch pending content" });
    }
  });

  app.put("/api/content/review/:submissionId", isAuthenticated, async (req, res) => {
    try {
      const { submissionId } = req.params;
      const { status, rejectionReason, engagementBonus, reachBonus, conversionBonus } = req.body;
      console.log(submissionId, "submission id");
      console.log(req.body, "req.body");

      const updatedSubmission = await storage.updateContentSubmissionStatus(
        parseInt(submissionId),
        status,
        rejectionReason,
        engagementBonus,
        reachBonus,
        conversionBonus
      );

      // If approved, update user earnings
      if (status === "APPROVED") {
        await storage.updateUserEarnings(
          updatedSubmission.userId,
          updatedSubmission.totalEarned || "0.00"
        );
      }

      res.json(updatedSubmission);
    } catch (error) {
      console.error("Error reviewing content:", error);
      res.status(500).json({ message: "Failed to review content" });
    }
  });

  // Admin routes
  app.post("/api/admin/offers", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertOfferSchema.parse(req.body);
      const offer = await storage.createOffer(validatedData);
      res.json(offer);
    } catch (error) {
      console.error("Error creating offer:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create offer" });
    }
  });

  app.get("/api/admin/offers", isAuthenticated, async (req, res) => {
    try {
      const offers = await storage.getOffers();
      res.json(offers);
    } catch (error) {
      console.error("Error fetching offers:", error);
      res.status(500).json({ message: "Failed to fetch offers" });
    }
  });

  app.put("/api/admin/offers/:offerId", isAuthenticated, async (req, res) => {
    try {
      const { offerId } = req.params;
      const offer = await storage.updateOffer(parseInt(offerId), req.body);
      res.json(offer);
    } catch (error) {
      console.error("Error updating offer:", error);
      res.status(500).json({ message: "Failed to update offer" });
    }
  });

  app.delete("/api/admin/offers/:offerId", isAuthenticated, async (req, res) => {
    try {
      const { offerId } = req.params;
      await storage.deleteOffer(parseInt(offerId));
      res.json({ message: "Offer deleted successfully" });
    } catch (error) {
      console.error("Error deleting offer:", error);
      res.status(500).json({ message: "Failed to delete offer" });
    }
  });

  // Payment routes
  app.post("/api/payments/create-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount } = req.body;

      if (!amount || amount < 5) {
        return res.status(400).json({ message: "Minimum payment amount is £5" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Create or get Stripe customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email || "",
          name: `${user.firstName} ${user.lastName}`,
        });
        customerId = customer.id;
        await storage.updateStripeCustomerId(userId, customerId);
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to pence
        currency: "gbp",
        customer: customerId,
        description: "Account funding for ExamAssist AI referral system",
        metadata: {
          userId: userId,
        },
      });

      // Record payment in database
      await storage.createPayment({
        userId,
        stripePaymentIntentId: paymentIntent.id,
        amount: amount.toString(),
        currency: "gbp",
        status: "pending",
        description: "Account funding",
      });

      res.json({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  app.post("/api/payments/confirm", isAuthenticated, async (req: any, res) => {
    try {
      const { paymentIntentId } = req.body;
      const userId = req.user.claims.sub;

      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

      if (paymentIntent.status === "succeeded") {
        // Update payment status
        await storage.updatePaymentStatus(paymentIntentId, "succeeded");

        // Add to user balance
        const amount = (paymentIntent.amount / 100).toString(); // Convert from pence
        await storage.updateUserBalance(userId, amount);

        res.json({ success: true, message: "Payment confirmed and balance updated" });
      } else {
        res.json({ success: false, message: "Payment not completed" });
      }
    } catch (error: any) {
      console.error("Error confirming payment:", error);
      res.status(500).json({ message: "Error confirming payment: " + error.message });
    }
  });

  app.get("/api/payments/user/:userId", isAuthenticated, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const currentUserId = req.user.claims.sub;

      // Users can only view their own payments
      if (userId !== currentUserId) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const payments = await storage.getPaymentsByUser(userId);
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  // AI Analysis Dashboard Routes
  app.get("/api/admin/ai-stats", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getAIAnalysisStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching AI stats:", error);
      res.status(500).json({ message: "Failed to fetch AI statistics" });
    }
  });

  app.get("/api/admin/recent-analysis", isAuthenticated, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const recentAnalysis = await storage.getRecentAIAnalysis(limit);
      res.json(recentAnalysis);
    } catch (error) {
      console.error("Error fetching recent analysis:", error);
      res.status(500).json({ message: "Failed to fetch recent analysis" });
    }
  });

  // Payment Configuration endpoints
  app.get("/api/admin/payment-configs", isAuthenticated, async (req, res) => {
    try {
      const configs = await storage.getPaymentConfigs();
      res.json(configs);
    } catch (error) {
      console.error("Error fetching payment configs:", error);
      res.status(500).json({ message: "Failed to fetch payment configs" });
    }
  });

  app.post("/api/admin/payment-configs", isAuthenticated, async (req, res) => {
    try {
      const config = await storage.upsertPaymentConfig(req.body);
      res.json(config);
    } catch (error) {
      console.error("Error updating payment config:", error);
      res.status(500).json({ message: "Failed to update payment config" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
