import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface ContentGenerationParams {
  platform: string;
  contentType: "default" | "custom";
  customTopic?: string;
  websiteUrl: string;
}

const examAssistFeatures = {
  aiPastPapers: "Access thousands of past papers with AI-powered analysis and solutions",
  aiPredictedPapers: "Get AI-generated papers that predict upcoming exam questions", 
  aiMarking: "Instant, accurate marking with detailed explanations for every answer",
  personalizedFeedback: "Get tailored feedback and improvement suggestions for every question",
  targetedRevision: "Smart revision plans that focus on your weakest areas",
  subjects: "Religious Studies (available), Mathematics, English, Sciences, History, Geography, Computer Science, Languages, and more coming soon",
  examBoards: "AQA, OCR, Edexcel, WJEC, CCEA support",
  earnWhileLearn: "Join affiliate program - £5 per referral, £10-50 per social post, £100+ per video"
};

function getDefaultContent(platform: string, websiteUrl: string): string {
  const defaultMessages: Record<string, string> = {
    Instagram: `Just discovered this amazing AI study app! 🎓✨ 

ExamAssist AI is revolutionizing how I prepare for my exams with:
• AI-generated past papers that predict exam questions 📝
• Instant marking with detailed feedback 🤖
• Personalized revision plans targeting my weak areas 🎯
• Support for all major exam boards (AQA, OCR, Edexcel) 

The best part? I can earn money while studying through their affiliate program! 💰

Game-changer for GCSE & A-Level students! 

Try it here: ${websiteUrl}

#ExamPrep #StudyTips #AIStudy #GCSE #ALevel #StudentLife #ExamSuccess #StudyMotivation #EducationTech`,

    TikTok: `POV: You found the perfect study app 📚✨

This AI study tool is INSANE for exam prep:
✅ AI predicts your exam questions 
✅ Marks your work instantly with feedback
✅ Creates personalized revision plans
✅ You can literally EARN MONEY while studying 💰

Already helped me improve my grades AND my bank account 📈

Who else needs this for their exams? 

Link in my bio: ${websiteUrl}

#studytok #examprep #studentlife #studytips #aistudybuddy #gcse #alevel #studymotivation #examtips #smartstudy`,

    Twitter: `Thread: Found the ultimate AI study companion 🧵

1/ Just started using ExamAssist AI and it's genuinely changed my exam prep game 🎓

2/ Features that blew my mind:
• AI generates predicted exam papers
• Instant marking with detailed explanations  
• Personalized revision plans for weak areas
• Support for all major UK exam boards

3/ The crazy part? Their affiliate program lets you EARN while studying 💰
£5 per friend referral + up to £50 per social post

4/ Perfect for GCSE/A-Level students who want smarter, not harder studying

Anyone else struggling with traditional revision methods? This might be your answer 👇

Check it out: ${websiteUrl}

#ExamPrep #StudyTips #EdTech #StudentLife`,

    YouTube: `🎓 GAME-CHANGING AI Study App That PAYS You While You Learn!

I just discovered ExamAssist AI and I'm honestly mind-blown. This isn't just another study app - it's like having a personal AI tutor that actually predicts your exam questions!

🤖 What makes it incredible:
• AI-powered past papers with instant solutions
• Predicted exam papers (scary accurate!)
• Instant marking with detailed feedback on every answer
• Smart revision plans that target YOUR weak spots
• Full support for AQA, OCR, Edexcel, WJEC, CCEA

💰 PLUS their affiliate program is insane:
- £5 for every friend who joins
- £10-50 per social media post  
- £100+ for study videos

Perfect for GCSE, A-Level, and beyond. If you're still doing traditional revision, you're making it way harder than it needs to be.

Get started here: ${websiteUrl}

#ExamPrep #StudyTips #AIStudy #StudentLife #ExamSuccess #GCSE #ALevel #StudyMotivation #EducationTech #StudyHacks`
  };

  return defaultMessages[platform] || defaultMessages["Instagram"];
}

export async function generateSocialMediaContent(params: ContentGenerationParams): Promise<string> {
  const { platform, contentType, customTopic, websiteUrl } = params;

  // If default content is requested, return pre-written content
  if (contentType === "default") {
    return getDefaultContent(platform, websiteUrl);
  }

  // Generate custom content based on specific topic
  const platformPrompts: Record<string, string> = {
    Instagram: "Create an engaging Instagram post with emojis, hashtags, and a compelling hook that encourages engagement.",
    TikTok: "Create a TikTok caption that's trendy, uses popular hashtags, and includes a call-to-action that drives engagement.",
    Twitter: "Create a Twitter thread (up to 3 tweets) that's informative, includes relevant hashtags, and encourages retweets.",
    YouTube: "Create a YouTube video description with an attention-grabbing title, detailed description, and relevant tags.",
  };

  const prompt = `You are a social media expert creating content for friends and family about ExamAssist AI.

Platform: ${platform}
Custom Topic: ${customTopic}
Website: ${websiteUrl}

ExamAssist AI Features:
${Object.entries(examAssistFeatures).map(([key, value]) => `• ${value}`).join('\n')}

${platformPrompts[platform] || "Create engaging social media content"}

Requirements:
- MUST include the website URL: ${websiteUrl}
- Make the URL placement natural and encourage clicks
1. Write as if sharing with friends/family (casual, personal tone)
2. Focus on the specific topic: ${customTopic}
3. Naturally weave in ExamAssist AI features
4. Include compelling hook and call-to-action
5. Add relevant hashtags for maximum reach
6. Make it authentic and shareable
7. Mention the earning potential if relevant

Create content that feels personal and genuine, like you're genuinely excited to share this discovery with people you care about.

Generate the complete content ready to post:`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "You are creating authentic social media content for friends and family about an AI study app you genuinely love and recommend."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 800,
      temperature: 0.7,
    });

    return response.choices[0].message.content || "Failed to generate content";
  } catch (error) {
    console.error("Error generating content:", error);
    throw new Error("Failed to generate content with AI");
  }
}