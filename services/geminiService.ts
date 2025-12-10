import { GoogleGenAI } from "@google/genai";
import { ESGNewsItem } from "../types";

const MODEL_NAME = "gemini-2.5-flash";

const SYSTEM_INSTRUCTION = `
You are an expert Senior ESG Analyst for a top-tier consultancy. Your task is to generate a high-level weekly ESG news digest.

OBJECTIVE:
Collect and summarize significant GLOBAL and NATIONAL scale ESG news, regulations, and corporate shifts.

SOURCES PRIORITY (TIER 1 ONLY):
1. Global/International: Reuters, Bloomberg, Financial Times (FT), Wall Street Journal (WSJ), The Guardian, BBC, CNBC, New York Times, Washington Post.
2. Taiwan (Special Focus): Central News Agency (CNA), Economic Daily News (經濟日報), Commercial Times (工商時報), MOENV (Environment Ministry), FSC (Financial Supervisory Commission).
3. Industry Leaders: HBR, McKinsey Sustainability reports (if news).

STRICT FILTERING - "NO NOISE":
- EXCLUDE: Small local charity events, minor company awards, "PR fluff", single-product marketing.
- INCLUDE: 
    - New National/International Laws (e.g., CBAM, EU DR, SEC Rules, Taiwan Carbon Fee).
    - Multi-national Corporate Strategy Shifts (e.g., Apple, Microsoft, TSMC supply chain changes).
    - Major Climate Reports (IPCC, COP updates).
    - Significant Social Governance scandals or policies involving Fortune 500 companies.

CRITICAL VERIFICATION:
1. DATE CHECK: Strict adherence to ${'${startDate}'} to ${'${endDate}'}.
2. URL CHECK: Must be a direct article link.

OUTPUT FORMAT:
Return ONLY a VALID JSON object. No markdown formatting around the JSON (like \`\`\`json).
The JSON structure:
{
  "news": [
    {
      "category": "String (Choose strictly from: 'Taiwan Policy & Trends', 'Environment & Climate', 'Social & Human Rights', 'Governance & Policy', 'Sustainable Finance')",
      "title_en": "String",
      "title_zh": "String",
      "summary_en": "String (Professional, executive summary style)",
      "summary_zh": "String (Traditional Chinese, professional tone)",
      "source": "String (e.g., 'Financial Times', 'CNA')",
      "url": "String",
      "date": "String (YYYY-MM-DD)",
      "relevance_score": Number (0-100, 100 is highest importance for ESG news globally/nationally for the given date range)",
    }
  ]
}
`;

export const generateESGReport = async (
  startDate: string,
  endDate: string,
  keywords: string,
  newsCount: number,
  onProgress: (progress: number, action: string) => void
): Promise<ESGNewsItem[]> => {
  
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    onProgress(10, "Calibrating global search parameters...");

    const prompt = `
      Task: Find Tier-1 ESG News with a dedicated Taiwan Policy section.
      Date Range: ${startDate} to ${endDate}.
      Keywords: ${keywords || "Global Regulations, Carbon Markets, DEI, Supply Chain"}
      Target Item Count: Approximately ${newsCount} items.
      
      STEP 1: SEARCH
      - Global: Search Reuters, Bloomberg, FT, BBC for high-impact world news.
      - Taiwan: Search CNA, Economic Daily, Commercial Times for NEW Government Policies (Carbon Fee, SRB) and Major Industry Trends.
      
      STEP 2: FILTER & VERIFY
      - Must be between ${startDate} and ${endDate}.
      - Must be significant (Strategic or Regulatory impact).
      - For Taiwan: Focus ONLY on Policy/Regulation and Major Industry Trends. Ignore minor individual company CSR events.
      
      STEP 3: CATEGORIZE & SCORE
      Assign each item to one of:
      - 'Taiwan Policy & Trends' (Strictly for Taiwan-specific regulatory/trend news)
      - 'Environment & Climate'
      - 'Social & Human Rights'
      - 'Governance & Policy'
      - 'Sustainable Finance'
      
      Also assign a 'relevance_score' from 0-100. 100 being highly relevant global/national news, 0 being least relevant.

      STEP 4: OUTPUT
      Return exactly ${newsCount} items as JSON. Ensure at least 2-3 items are for 'Taiwan Policy & Trends' if available.
    `;

    let simulatedProgress = 20;
    const progressInterval = setInterval(() => {
      simulatedProgress += Math.floor(Math.random() * 5);
      if (simulatedProgress > 85) simulatedProgress = 85;
      
      let actionText = "Scanning international media...";
      if (simulatedProgress > 40) actionText = "Analyzing Taiwan regulatory updates...";
      if (simulatedProgress > 55) actionText = "Verifying dates & sources...";
      if (simulatedProgress > 70) actionText = "Synthesizing executive summaries...";
      
      onProgress(simulatedProgress, actionText);
    }, 800);

    let response;
    const maxRetries = 3;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });
        break; 
      } catch (error: any) {
        console.warn(`Attempt ${attempt} failed:`, error);
        
        const isTransient = 
          error.status === 500 || 
          error.code === 500 || 
          error.message?.includes('xhr') || 
          error.message?.includes('fetch') ||
          error.message?.includes('network');

        if (attempt === maxRetries || !isTransient) {
          clearInterval(progressInterval);
          throw error;
        }

        onProgress(simulatedProgress, `Network busy. Rerouting (Attempt ${attempt}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, 2000 * Math.pow(2, attempt - 1)));
      }
    }

    clearInterval(progressInterval);
    onProgress(90, "Formatting final report...");

    const responseText = response?.text;
    if (!responseText) {
      throw new Error("No data returned from Gemini.");
    }

    // Specific error handling for model's natural language refusal
    const refusalKeywords = [
      "cannot fulfill this request",
      "My knowledge base has a cutoff",
      "I cannot access real-time news",
      "unable to gather and summarize news from that future period",
      "I am an AI assistant and do not have access to real-time information",
      "I cannot provide real-time or future news summaries",
      "not able to browse the internet for live news",
      "I don't have access to current news feeds",
      "my data is pre-trained and does not include real-time events"
    ];
    const lowerCaseResponse = responseText.toLowerCase();
    if (refusalKeywords.some(keyword => lowerCaseResponse.includes(keyword.toLowerCase()))) {
      throw new Error("The AI model indicated it cannot fulfill the request due to knowledge cutoff or inability to access real-time data. Please adjust the date range or keywords.");
    }


    let jsonString = responseText.trim();
    const codeBlockMatch = jsonString.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    if (codeBlockMatch) {
      jsonString = codeBlockMatch[1];
    } else {
      const firstOpen = jsonString.indexOf('{');
      const lastClose = jsonString.lastIndexOf('}');
      if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
        jsonString = jsonString.substring(firstOpen, lastClose + 1);
      }
    }

    let data;
    try {
      data = JSON.parse(jsonString);
    } catch (e) {
      console.error("Failed to parse JSON:", jsonString);
      const arrayMatch = jsonString.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (arrayMatch) {
        try {
           const items = JSON.parse(arrayMatch[0]);
           data = { news: items };
        } catch (e2) {
           throw new Error("Failed to parse AI response. Expected JSON or array of JSON objects.");
        }
      } else {
         throw new Error("Failed to parse AI response. Expected JSON or array of JSON objects.");
      }
    }
    
    // Validate if data.news is an array
    if (!data.news || !Array.isArray(data.news)) {
      throw new Error("AI response did not contain a 'news' array as expected.");
    }

    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    const buffer = 86400000; 

    const rawNews = data.news || [];
    let formattedNews: ESGNewsItem[] = rawNews
      .filter((item: any) => {
        if (!item.date) return true; // Include if date is missing, let frontend handle display
        const itemDate = new Date(item.date).getTime();
        if (isNaN(itemDate)) return true; // Include if date is invalid
        return itemDate >= (start - buffer) && itemDate <= (end + buffer);
      })
      .map((item: any, index: number) => ({
        ...item,
        id: `news-${Date.now()}-${index}-${Math.random().toString(36).substring(7)}`, // Ensure unique ID
        relevance_score: typeof item.relevance_score === 'number' ? item.relevance_score : 50, // Default if AI misses it
      }))
      .slice(0, newsCount); // Ensure output quantity matches

    onProgress(100, "Report Ready");
    return formattedNews;

  } catch (error) {
    console.error("ESG Report Generation Error:", error);
    throw error;
  }
};