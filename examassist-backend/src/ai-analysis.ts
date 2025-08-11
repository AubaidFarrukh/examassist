/** @format */

import OpenAI from "openai";
import fetch from "node-fetch";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ContentAnalysis {
  qualityScore: number; // 0.0 - 1.0
  autoApprove: boolean;
  analysis: {
    relevance: number; // 0-10 - Educational/study content relevance
    quality: number; // 0-10 - Overall content quality
    engagement: number; // 0-10 - Potential for engagement
    compliance: number; // 0-10 - Platform guideline compliance
    professionalism: number; // 0-10 - Professional presentation
  };
  feedback: string;
  concerns: string[];
  strengths: string[];
}

// Function to extract content from social media URLs
async function fetchSocialMediaContent(url: string): Promise<string> {
  try {
    console.log(`Attempting to fetch content from: ${url}`);

    // Try to fetch the page content
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();

    // Extract text content from common social media meta tags
    let extractedText = "";

    // Try to extract from meta tags
    const titleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)/i);
    const descMatch = html.match(
      /<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)/i
    );
    const twitterTitleMatch = html.match(
      /<meta[^>]*name=["']twitter:title["'][^>]*content=["']([^"']*)/i
    );
    const twitterDescMatch = html.match(
      /<meta[^>]*name=["']twitter:description["'][^>]*content=["']([^"']*)/i
    );

    if (titleMatch) extractedText += titleMatch[1] + " ";
    if (descMatch) extractedText += descMatch[1] + " ";
    if (twitterTitleMatch) extractedText += twitterTitleMatch[1] + " ";
    if (twitterDescMatch) extractedText += twitterDescMatch[1] + " ";

    // If no meta content found, try to extract some text from the page
    if (!extractedText.trim()) {
      const textMatch = html.match(/<title>([^<]*)<\/title>/i);
      if (textMatch) extractedText = textMatch[1];
    }

    console.log(`Extracted content: ${extractedText.substring(0, 200)}...`);
    return extractedText.trim() || "Unable to extract readable content from this URL";
  } catch (error) {
    console.log(`Failed to fetch content from ${url}:`, error);
    return "Unable to access content from this URL for analysis";
  }
}

export async function analyzeContent(
  platform: string,
  contentType: string,
  postUrl: string
): Promise<ContentAnalysis> {
  try {
    // Fetch the actual content from the URL
    const actualContent = await fetchSocialMediaContent(postUrl);

    console.log(`Analyzing content: ${actualContent.substring(0, 200)}...`);

    // Check if content contains ExamAssist AI website link
    const hasWebsiteLink =
      actualContent.toLowerCase().includes("replit.dev") ||
      actualContent.toLowerCase().includes("examassist") ||
      postUrl.includes("examassist");

    const prompt = `
You are an AI content analyst for ExamAssist AI, an educational platform. Analyze this ACTUAL social media content:

Platform: ${platform}
Content Type: ${contentType}
Post URL: ${postUrl}
ACTUAL CONTENT: "${actualContent}"

CRITICAL REQUIREMENTS for approval:
1. Content MUST be about ExamAssist AI, education, studying, exam preparation, or academic success
2. Content MUST contain a working link back to the ExamAssist AI website (replit.dev domain)
3. Content MUST be genuinely educational or promotional for ExamAssist AI

Website Link Check: ${
      hasWebsiteLink
        ? "FOUND - Contains ExamAssist/replit.dev link"
        : "MISSING - No ExamAssist website link detected"
    }

STRICT EVALUATION CRITERIA (score 0-10 each):
1. RELEVANCE: Is this content about ExamAssist AI, education, studying, or exams? (Score 0 if completely off-topic)
2. QUALITY: Overall content quality, accuracy, and usefulness
3. ENGAGEMENT: Potential to engage and help students/educators  
4. COMPLIANCE: Adherence to platform guidelines and professional standards
5. PROFESSIONALISM: Professional presentation and brand alignment

AUTOMATIC FAILURE CONDITIONS:
- If content is NOT about ExamAssist AI or education: relevance = 0
- If content does NOT contain ExamAssist website link: relevance = maximum 3
- If content is spam, inappropriate, or completely irrelevant: all scores = 0-2

Based on the ACTUAL CONTENT above, analyze and score strictly. If the content is off-topic or missing website links, give very low scores.

Respond ONLY in this JSON format:
{
  "relevance": 1,
  "quality": 2,
  "engagement": 2,
  "compliance": 3,
  "professionalism": 2,
  "autoApprove": false,
  "feedback": "Detailed analysis of why this content fails or succeeds based on actual content review",
  "concerns": ["List specific issues found in the content"],
  "strengths": ["List any positive aspects found"]
}
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a content quality analyst. Respond only with valid JSON matching the exact format requested.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const analysisData = JSON.parse(content);

    // Calculate overall quality score (weighted average)
    const qualityScore =
      (analysisData.relevance * 0.25 +
        analysisData.quality * 0.25 +
        analysisData.engagement * 0.2 +
        analysisData.compliance * 0.15 +
        analysisData.professionalism * 0.15) /
      10;

    // STRICT auto-approve requirements: only approve if all criteria are excellent
    // AND relevance is specifically high (indicating ExamAssist AI content)
    const autoApprove =
      qualityScore >= 0.8 &&
      analysisData.relevance >= 8 &&
      analysisData.quality >= 7 &&
      analysisData.autoApprove;

    return {
      qualityScore: Math.round(qualityScore * 100) / 100,
      autoApprove,
      analysis: {
        relevance: analysisData.relevance,
        quality: analysisData.quality,
        engagement: analysisData.engagement,
        compliance: analysisData.compliance,
        professionalism: analysisData.professionalism,
      },
      feedback: analysisData.feedback,
      concerns: analysisData.concerns || [],
      strengths: analysisData.strengths || [],
    };
  } catch (error) {
    console.error("AI Analysis Error:", error);

    // Fallback analysis - assume content is problematic and needs manual review
    return {
      qualityScore: 0.2,
      autoApprove: false,
      analysis: {
        relevance: 1,
        quality: 2,
        engagement: 2,
        compliance: 3,
        professionalism: 2,
      },
      feedback:
        "AI analysis failed - Content likely off-topic or missing required elements. Manual review required.",
      concerns: [
        "Analysis system error",
        "Cannot verify ExamAssist AI relevance",
        "Cannot verify website link",
      ],
      strengths: [],
    };
  }
}

export async function getAIInsights(analysisData: any): Promise<string> {
  try {
    const prompt = `
Based on this content analysis, provide a brief insight for the admin dashboard:

Analysis Scores:
- Relevance: ${analysisData.relevance}/10
- Quality: ${analysisData.quality}/10  
- Engagement: ${analysisData.engagement}/10
- Compliance: ${analysisData.compliance}/10
- Professionalism: ${analysisData.professionalism}/10

Auto-approved: ${analysisData.autoApprove ? "Yes" : "No"}
Feedback: ${analysisData.feedback}

Provide a 1-2 sentence insight about what this analysis suggests about content quality trends.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
      max_tokens: 150,
    });

    return response.choices[0]?.message?.content || "Analysis completed";
  } catch (error) {
    console.error("AI Insights Error:", error);
    return "AI insights unavailable";
  }
}
