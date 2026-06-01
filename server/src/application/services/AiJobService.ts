import { GoogleGenerativeAI } from "@google/generative-ai";
import { AiJobSuggestionViewModel, SuggestedMilestone } from "../../types.js";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
let ai: any = null;

if (apiKey) {
  console.log("✓ Gemini API key detected. Real LLM services enabled.");
  ai = new GoogleGenerativeAI(apiKey);
} else {
  console.log("⚠ GEMINI_API_KEY env var not found. Defaulting to local AI mockup service.");
}

// Fallback suggestion database
const mockSuggestions: Record<string, any> = {
  cosmetic: {
    suggestedTitle: "AI Chatbot cho shop mỹ phẩm",
    suggestedDescription: "Phát triển chatbot AI cho shop mỹ phẩm, có khả năng tư vấn sản phẩm, trả lời FAQ và hỗ trợ khách hàng 24/7. Làm bản MVP trước với các tính năng cốt lõi.",
    businessDomain: "E-commerce / Retail",
    expectedOutcome: "Tăng trải nghiệm khách hàng, tư vấn sản phẩm 24/7 và hỗ trợ FAQ.",
    categoryName: "Chatbot & Conversational AI",
    budgetType: "FIXED",
    suggestedBudgetMin: 500,
    suggestedBudgetMax: 800,
    currency: "USD",
    suggestedTimelineDays: 14,
    experienceLevel: "Intermediate",
    suggestedSkills: ["AI Chatbot", "NLP", "Node.js / Python", "OpenAI API", "RAG", "React / Next.js"],
    suggestedMilestones: [
      { title: "Khảo sát & làm rõ yêu cầu", description: "Làm rõ yêu cầu, dữ liệu, phạm vi MVP.", amount: 20, dueDays: 2, acceptanceCriteria: "Scope và luồng hội thoại được xác nhận.", orderIndex: 1 },
      { title: "Phát triển MVP Chatbot", description: "Xây chatbot MVP trả lời FAQ và tư vấn cơ bản.", amount: 50, dueDays: 8, acceptanceCriteria: "Client test được chatbot qua demo URL.", orderIndex: 2 },
      { title: "Kiểm thử & tối ưu", description: "Kiểm tra hiệu năng chatbot, chỉnh sửa hội thoại sai lệch.", amount: 20, dueDays: 3, acceptanceCriteria: "Chatbot chạy ổn định và đạt tỷ lệ chính xác > 85%.", orderIndex: 3 },
      { title: "Bàn giao & hướng dẫn", description: "Bàn giao mã nguồn và tài liệu hướng dẫn vận hành.", amount: 10, dueDays: 1, acceptanceCriteria: "Bàn giao mã nguồn và hướng dẫn chạy cho đội ngũ kỹ thuật.", orderIndex: 4 }
    ],
    clarifyingQuestions: [
      {
        question: "Shop có website hoặc nền tảng hiện tại chưa?",
        options: [
          { value: "Chưa có website (Muốn làm độc lập)", label: "Chưa có website (Muốn làm độc lập)" },
          { value: "Có website Shopify", label: "Có website Shopify" },
          { value: "Có website WooCommerce", label: "Có website WooCommerce" },
          { value: "Có website WordPress / Custom", label: "Có website WordPress / Custom" }
        ]
      },
      {
        question: "Chatbot cần hỗ trợ những ngôn ngữ nào?",
        options: [
          { value: "Chỉ Tiếng Việt", label: "Chỉ Tiếng Việt" },
          { value: "Cả Tiếng Việt và Tiếng Anh", label: "Cả Tiếng Việt và Tiếng Anh" },
          { value: "Đa ngôn ngữ (Nhiều hơn 2 thứ tiếng)", label: "Đa ngôn ngữ (Nhiều hơn 2 thứ tiếng)" }
        ]
      },
      {
        question: "Có cần tích hợp CRM hoặc công cụ khác không?",
        options: [
          { value: "Không cần tích hợp, chỉ chat tư vấn", label: "Không cần tích hợp, chỉ chat tư vấn" },
          { value: "Tích hợp CRM Haravan/Sapo để lấy đơn hàng", label: "Tích hợp CRM Haravan/Sapo để lấy đơn hàng" },
          { value: "Tích hợp Google Sheets để lưu thông tin khách hàng", label: "Tích hợp Google Sheets để lưu thông tin khách hàng" },
          { value: "Tích hợp hệ thống quản lý kho riêng", label: "Tích hợp hệ thống quản lý kho riêng" }
        ]
      }
    ],
    riskWarnings: [
      "Budget phù hợp cho MVP, hạn chế thêm tính năng mở rộng.",
      "Thời gian có thể thay đổi nếu scope phát sinh."
    ]
  }
};

function parseClarifyingAnswer(message: string): { index: number; answer: string } | null {
  const match = message.match(/trả lời câu hỏi (\d+)\s*[:=-]?\s*(.*)/i)
    || message.match(/câu hỏi (\d+)\s*[:=-]\s*(.*)/i)
    || message.match(/câu trả lời (\d+)\s*[:=-]\s*(.*)/i);
  if (match) {
    const index = parseInt(match[1], 10) - 1;
    const answer = match[2].trim();
    return { index, answer };
  }
  return null;
}

export class AiJobService {
  /**
   * Generates a job suggestion based on raw user prompt
   */
  async generateSuggestion(prompt: string, clientId: string): Promise<AiJobSuggestionViewModel> {
    const suggestionId = crypto.randomUUID();
    let responseJson: any = null;

    if (ai) {
      try {
        console.log(`Querying Gemini model to parse requirement: "${prompt}"`);
        const model = ai.getGenerativeModel({ model: "gemini-2.5-flash" });
        const promptInstruction = `
          You are an AI Job Assistant. The user wants to write a freelance job post with this description: "${prompt}".
          Parse this into a structured JSON job post recommendation. Provide fields in Vietnamese.
          Return ONLY a JSON object that satisfies this schema:
          {
            "suggestedTitle": "A concise title",
            "suggestedDescription": "An official detailed job description",
            "businessDomain": "Vertical (e.g. E-commerce)",
            "expectedOutcome": "What this project will solve",
            "categoryName": "Specific sub-category",
            "budgetType": "FIXED" or "HOURLY",
            "suggestedBudgetMin": integer,
            "suggestedBudgetMax": integer,
            "currency": "USD" or "VND",
            "suggestedTimelineDays": integer,
            "experienceLevel": "Intermediate" or "Expert" or "Entry",
            "suggestedSkills": ["skill1", "skill2"],
            "suggestedMilestones": [
              {
                "title": "Milestone title",
                "description": "Milestone description",
                "amount": percentage (e.g. 20),
                "dueDays": integer,
                "acceptanceCriteria": "Criteria to accept this milestone"
              }
            ],
            "clarifyingQuestions": [
              {
                "question": "Question to ask client to clarify requirements in Vietnamese",
                "options": [
                  { "value": "Option 1 value/text in Vietnamese", "label": "Option 1 label in Vietnamese" },
                  { "value": "Option 2 value/text in Vietnamese", "label": "Option 2 label in Vietnamese" },
                  { "value": "Option 3 value/text in Vietnamese", "label": "Option 3 label in Vietnamese" }
                ]
              }
            ],
            "riskWarnings": ["Risks related to scope, timeline, or budget"]
          }
        `;

        const result = await model.generateContent({
          contents: [{ role: "user", parts: [{ text: promptInstruction }] }],
          generationConfig: { responseMimeType: "application/json" }
        });

        const response = await result.response;
        const text = response.text();
        responseJson = JSON.parse(text);
      } catch (err: any) {
        console.error("Gemini suggestion generation failed, falling back to mock:", err.message || err);
      }
    }

    if (!responseJson) {
      // Mock implementation
      const isCosmetic = prompt.toLowerCase().includes("chatbot") || prompt.toLowerCase().includes("mỹ phẩm");
      if (isCosmetic) {
        responseJson = mockSuggestions.cosmetic;
      } else {
        // Build custom generic mockup
        const isWeb = prompt.toLowerCase().includes("web") || prompt.toLowerCase().includes("website");
        responseJson = {
          suggestedTitle: isWeb ? "Thiết kế & Lập trình Website E-commerce" : `Phát triển dự án: ${prompt}`,
          suggestedDescription: `Xây dựng giải pháp phần mềm hoàn chỉnh cho yêu cầu: "${prompt}". Tập trung phát triển bản MVP trước.`,
          businessDomain: "Software Development",
          expectedOutcome: "Ứng dụng vận hành trơn tru và đáp ứng nghiệp vụ cơ bản.",
          categoryName: "Web Development",
          budgetType: "FIXED",
          suggestedBudgetMin: isWeb ? 1000 : 800,
          suggestedBudgetMax: isWeb ? 1800 : 1500,
          currency: "USD",
          suggestedTimelineDays: 21,
          experienceLevel: "Intermediate",
          suggestedSkills: isWeb ? ["React", "Node.js", "SQL"] : ["Software Engineering"],
          suggestedMilestones: [
            { title: "Khảo sát và Lập kế hoạch", description: "Làm rõ yêu cầu và thiết kế.", amount: 20, dueDays: 4, acceptanceCriteria: "Scope được thống nhất." },
            { title: "Lập trình Core Features", description: "Phát triển chức năng cốt lõi.", amount: 60, dueDays: 12, acceptanceCriteria: "Hoàn thành code phần lõi." },
            { title: "Kiểm thử và Bàn giao", description: "Kiểm tra lỗi và hướng dẫn sử dụng.", amount: 20, dueDays: 5, acceptanceCriteria: "Sản phẩm chạy thử ổn định." }
          ],
          clarifyingQuestions: [
            {
              question: "Bạn muốn sử dụng stack công nghệ cụ thể nào không?",
              options: [
                { value: "React / Node.js / TypeScript (Phổ biến)", label: "React / Node.js / TypeScript (Phổ biến)" },
                { value: "Python / Django / FastAPI (Cho AI/Data)", label: "Python / Django / FastAPI (Cho AI/Data)" },
                { value: "PHP / Laravel / WordPress (Tiết kiệm)", label: "PHP / Laravel / WordPress (Tiết kiệm)" },
                { value: "Không yêu cầu công nghệ (Tùy chọn của dev)", label: "Không yêu cầu công nghệ (Tùy chọn của dev)" }
              ]
            }
          ],
          riskWarnings: ["Thời gian thực hiện có thể trễ nếu yêu cầu phát sinh thêm."]
        };
      }
    }

    // Map order indices and inject unique IDs to milestones
    const milestones = responseJson.suggestedMilestones.map((m: any, idx: number) => ({
      id: m.id || crypto.randomUUID(),
      ...m,
      orderIndex: idx + 1
    }));

    const clarifyingQuestions = responseJson.clarifyingQuestions || [];

    return {
      id: suggestionId,
      jobId: null,
      clientId,
      rawInput: prompt,
      suggestedTitle: responseJson.suggestedTitle,
      suggestedDescription: responseJson.suggestedDescription,
      businessDomain: responseJson.businessDomain,
      expectedOutcome: responseJson.expectedOutcome,
      categoryId: "cat_default",
      categoryName: responseJson.categoryName,
      budgetType: responseJson.budgetType || "FIXED",
      suggestedBudgetMin: responseJson.suggestedBudgetMin,
      suggestedBudgetMax: responseJson.suggestedBudgetMax,
      currency: responseJson.currency || "USD",
      suggestedTimelineDays: responseJson.suggestedTimelineDays,
      deadline: "Không bắt buộc",
      experienceLevel: responseJson.experienceLevel || "Intermediate",
      suggestedSkills: responseJson.suggestedSkills || [],
      suggestedMilestones: milestones,
      clarifyingQuestions,
      clarifyingAnswers: new Array(clarifyingQuestions.length).fill(""),
      riskWarnings: responseJson.riskWarnings || [],
      aiModel: ai ? "Gemini 2.5 Flash" : "Mock Engine V4",
      status: "GENERATED",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
  }

  /**
   * Refines a suggestion using chat history context
   */
  async refineSuggestion(current: AiJobSuggestionViewModel, message: string): Promise<{ suggestion: AiJobSuggestionViewModel; aiResponse: string; changedFields: string[] }> {
    let responseJson: any = null;
    let aiResponse = "";
    let changedFields: string[] = [];

    // Check if this is an advisory question (no form modification needed) - ONLY in mock mode
    if (!ai) {
      const advisoryPatterns = [
        /nên (tuyển|thuê|chọn)/i,
        /kinh nghiệm (gì|nào|thế nào)/i,
        /có nên/i,
        /tư vấn/i,
        /so sánh/i,
        /khác (nhau|gì|biệt)/i,
        /giải thích/i,
        /nghĩa (là|gì)/i,
        /tại sao/i,
        /why/i,
        /what (is|are|should)/i,
        /should I/i,
        /recommend/i,
        /explain/i,
        /how (to|do|does|should)/i,
      ];

      const isAdvisory = advisoryPatterns.some((p) => p.test(message));

      if (isAdvisory) {
        aiResponse = this.getAdvisoryResponse(current, message);
        return { suggestion: current, aiResponse, changedFields: [] };
      }
    }

    // Check for clarifying question answer first
    const qAnswer = parseClarifyingAnswer(message);

    if (ai) {
      try {
        console.log(`Querying Gemini model to refine suggestion ${current.id} with message: "${message}"`);
        const model = ai.getGenerativeModel({ model: "gemini-2.5-flash" });
        const promptInstruction = `
          You are an AI Job Assistant. The client wants to refine or ask about this current Job Suggestion:
          ${JSON.stringify(current, null, 2)}
          
          User Request: "${message}"
          
          Perform the changes and return a JSON containing three fields:
          1. "updatedSuggestion": The complete updated job suggestion JSON matching the same schema.
          2. "aiResponse": A friendly, detailed and helpful response in Vietnamese.
          3. "changedFields": An array of camelCase field names that were changed (e.g. ["suggestedBudgetMin", "suggestedBudgetMax"]).
          
          CRITICAL INSTRUCTIONS:
          - If the User Request is a question, a request to clarify or explain something (e.g. "giải thích câu này", "làm rõ câu hỏi 2", "không hiểu câu hỏi", "tư vấn giúp tôi"), do NOT modify the job suggestion fields. In this case, "updatedSuggestion" must be identical to the input current suggestion, "changedFields" must be an empty array [], and "aiResponse" should contain a helpful, professional, and detailed explanation in Vietnamese that clarifies their doubts based on the current job context.
          - If the User Request is a direct command to edit form fields or an answer to one of the clarifying questions, modify the fields in "updatedSuggestion", list the modified field names in "changedFields", and describe what was modified in "aiResponse".
          - In "updatedSuggestion", the "clarifyingQuestions" array must contain structured objects of this format:
            {
              "question": "Question text in Vietnamese...",
              "options": [
                { "value": "Option 1 value in Vietnamese...", "label": "Option 1 label in Vietnamese..." },
                { "value": "Option 2 value in Vietnamese...", "label": "Option 2 label in Vietnamese..." },
                { "value": "Option 3 value in Vietnamese...", "label": "Option 3 label in Vietnamese..." },
                { "value": "Option 4 value in Vietnamese...", "label": "Option 4 label in Vietnamese..." }
              ]
            }
            Do NOT return questions as plain strings. Provide 4 to 5 options for each clarifying question.
          
          Ensure all response texts are in Vietnamese.
        `;

        const result = await model.generateContent({
          contents: [{ role: "user", parts: [{ text: promptInstruction }] }],
          generationConfig: { responseMimeType: "application/json" }
        });

        const response = await result.response;
        const text = response.text();
        const res = JSON.parse(text);
        responseJson = res.updatedSuggestion;
        aiResponse = res.aiResponse;
        changedFields = res.changedFields || [];

        // Post-process to ensure clarifyingAnswers is correctly synced in real LLM mode
        if (qAnswer && responseJson) {
          if (!responseJson.clarifyingAnswers) {
            responseJson.clarifyingAnswers = new Array((responseJson.clarifyingQuestions || []).length).fill("");
          }
          while (responseJson.clarifyingAnswers.length < (responseJson.clarifyingQuestions || []).length) {
            responseJson.clarifyingAnswers.push("");
          }
          if (qAnswer.index >= 0 && qAnswer.index < responseJson.clarifyingAnswers.length) {
            responseJson.clarifyingAnswers[qAnswer.index] = qAnswer.answer;
            if (!changedFields.includes("clarifyingAnswers")) {
              changedFields.push("clarifyingAnswers");
            }
          }
        }
      } catch (err: any) {
        console.error("Gemini suggestion refinement failed, falling back to mock:", err.message || err);
      }
    }

    if (!responseJson) {
      // Local Mock refinement engine — expanded keyword coverage
      const msg = message.toLowerCase();
      let updated = {
        ...current,
        suggestedMilestones: [...current.suggestedMilestones],
        suggestedSkills: [...current.suggestedSkills],
        clarifyingAnswers: [...(current.clarifyingAnswers || [])]
      };

      // Pad clarifying answers to match clarifyingQuestions length
      while (updated.clarifyingAnswers.length < updated.clarifyingQuestions.length) {
        updated.clarifyingAnswers.push("");
      }

      // Handle clarifying question answer specifically in mock mode
      if (qAnswer && qAnswer.index >= 0 && qAnswer.index < updated.clarifyingQuestions.length) {
        updated.clarifyingAnswers[qAnswer.index] = qAnswer.answer;
        changedFields.push("clarifyingAnswers");

        // Also refine other fields based on the specific answer for premium UX
        const isCosmetic = current.suggestedTitle.toLowerCase().includes("chatbot") || current.suggestedTitle.toLowerCase().includes("mỹ phẩm");
        if (isCosmetic) {
          if (qAnswer.index === 0) { // Shop có website hoặc nền tảng hiện tại chưa?
            updated.suggestedDescription += " Tích hợp widget chat trực tiếp lên website chính thức của shop.";
            updated.expectedOutcome = "Chatbot hoạt động trên Website shop mỹ phẩm, tăng tỷ lệ chuyển đổi đơn hàng.";
            updated.suggestedSkills = [...new Set([...updated.suggestedSkills, "Web Widget", "JavaScript SDK"])];
            changedFields.push("suggestedDescription", "expectedOutcome", "suggestedSkills");
            aiResponse = `Đã ghi nhận câu trả lời: "${qAnswer.answer}". Đồng thời cập nhật yêu cầu tích hợp widget chat lên website và bổ sung kỹ năng Frontend tương ứng.`;
          } else if (qAnswer.index === 1) { // Chatbot cần hỗ trợ những ngôn ngữ nào?
            updated.suggestedDescription = "Phát triển chatbot AI đa ngôn ngữ (Tiếng Việt và Tiếng Anh) cho shop mỹ phẩm, hỗ trợ tư vấn sản phẩm và giải đáp thắc mắc.";
            updated.suggestedSkills = [...new Set([...updated.suggestedSkills, "Multilingual NLP"])];
            changedFields.push("suggestedDescription", "suggestedSkills");
            aiResponse = `Đã ghi nhận câu trả lời: "${qAnswer.answer}". Đồng thời cập nhật yêu cầu hỗ trợ đa ngôn ngữ (Việt - Anh) vào mô tả chính thức.`;
          } else if (qAnswer.index === 2) { // Có cần tích hợp CRM hoặc công cụ khác không?
            updated.suggestedDescription = "Phát triển chatbot AI cho shop mỹ phẩm tích hợp với hệ thống CRM (Haravan/Sapo) để lấy thông tin đơn hàng và tồn kho tự động, tư vấn sản phẩm và hỗ trợ FAQ.";
            updated.suggestedBudgetMin = 800;
            updated.suggestedBudgetMax = 1200;
            updated.suggestedTimelineDays = 20;
            updated.suggestedSkills = [...new Set([...updated.suggestedSkills, "CRM Integration", "API Integration"])];
            changedFields.push("suggestedDescription", "suggestedBudgetMin", "suggestedBudgetMax", "suggestedTimelineDays", "suggestedSkills");
            aiResponse = `Đã ghi nhận câu trả lời: "${qAnswer.answer}". Đồng thời bổ sung tính năng tích hợp CRM và cập nhật ngân sách ($800 - $1200 USD), thời gian (20 ngày), kỹ năng bổ sung.`;
          } else {
            aiResponse = `Đã ghi nhận câu trả lời của bạn: "${qAnswer.answer}" cho câu hỏi số ${qAnswer.index + 1}.`;
          }
        } else {
          aiResponse = `Đã ghi nhận câu trả lời của bạn cho câu hỏi ${qAnswer.index + 1}: "${qAnswer.answer}".`;
        }
      }
      // ── Budget number extraction ──
      else if (
        msg.match(/budget\s*(?:thành|là|=|:)?\s*(\d[\d,\.]*)/i) ||
        msg.match(/(\d[\d,\.]*)\s*(?:usd|đô|dollar)/i) ||
        msg.match(/ngân sách\s*(?:thành|là)?\s*(\d[\d,\.]*)/i)
      ) {
        const budgetMatch =
          msg.match(/budget\s*(?:thành|là|=|:)?\s*(\d[\d,\.]*)/i) ||
          msg.match(/(\d[\d,\.]*)\s*(?:usd|đô|dollar)/i) ||
          msg.match(/ngân sách\s*(?:thành|là)?\s*(\d[\d,\.]*)/i);
        const num = parseInt(budgetMatch![1].replace(/[,\.]/g, ""), 10);
        if (num > 0) {
          const oldMin = updated.suggestedBudgetMin;
          const oldMax = updated.suggestedBudgetMax;
          updated.suggestedBudgetMax = num;
          updated.suggestedBudgetMin = Math.round(num * 0.7);
          changedFields.push("suggestedBudgetMin", "suggestedBudgetMax");
          aiResponse = `Đã cập nhật ngân sách từ $${oldMin} - $${oldMax} thành $${updated.suggestedBudgetMin} - $${updated.suggestedBudgetMax} USD.`;
        }
      }
      // ── Budget reduce/increase keywords ──
      else if (msg.includes("giảm budget") || msg.includes("budget giảm") || (msg.includes("budget") && msg.includes("giảm"))) {
        updated.suggestedBudgetMin = Math.round((updated.suggestedBudgetMin || 500) * 0.7);
        updated.suggestedBudgetMax = Math.round((updated.suggestedBudgetMax || 800) * 0.7);
        changedFields.push("suggestedBudgetMin", "suggestedBudgetMax");
        aiResponse = `Đã giảm ngân sách 30% xuống còn $${updated.suggestedBudgetMin} - $${updated.suggestedBudgetMax} USD.`;
      }
      else if (msg.includes("tăng budget") || msg.includes("budget tăng") || (msg.includes("budget") && msg.includes("tăng"))) {
        updated.suggestedBudgetMin = Math.round((updated.suggestedBudgetMin || 500) * 1.5);
        updated.suggestedBudgetMax = Math.round((updated.suggestedBudgetMax || 800) * 1.5);
        changedFields.push("suggestedBudgetMin", "suggestedBudgetMax");
        aiResponse = `Đã tăng ngân sách 50% lên $${updated.suggestedBudgetMin} - $${updated.suggestedBudgetMax} USD.`;
      }
      // ── Timeline number extraction ──
      else if (msg.match(/(\d+)\s*(ngày|days?)/i) || msg.includes("timeline")) {
        const timeMatch = msg.match(/(\d+)\s*(ngày|days?)/i);
        if (timeMatch) {
          const days = parseInt(timeMatch[1], 10);
          updated.suggestedTimelineDays = days;
          changedFields.push("suggestedTimelineDays");
          aiResponse = `Đã cập nhật thời gian hoàn thành thành ${days} ngày.`;
        } else {
          updated.suggestedTimelineDays = 10;
          changedFields.push("suggestedTimelineDays");
          aiResponse = "Đã rút ngắn thời gian hoàn thành xuống còn 10 ngày.";
        }
      }
      // ── Experience level ──
      else if (msg.includes("expert") || msg.includes("chuyên gia") || msg.includes("senior")) {
        updated.experienceLevel = "Expert";
        changedFields.push("experienceLevel");
        aiResponse = "Đã thay đổi yêu cầu kinh nghiệm thành Expert (chuyên gia).";
      }
      else if (msg.includes("entry") || msg.includes("junior") || msg.includes("mới vào nghề")) {
        updated.experienceLevel = "Entry";
        changedFields.push("experienceLevel");
        aiResponse = "Đã thay đổi yêu cầu kinh nghiệm thành Entry Level (mới vào nghề).";
      }
      // ── Title change ──
      else if (msg.includes("đổi title") || msg.includes("sửa title") || msg.includes("tiêu đề")) {
        const titleMatch = msg.match(/(?:thành|là|:)\s*[""]?(.+?)[""]?\s*$/i);
        if (titleMatch) {
          updated.suggestedTitle = titleMatch[1].trim();
          changedFields.push("suggestedTitle");
          aiResponse = `Đã cập nhật tiêu đề thành "${updated.suggestedTitle}".`;
        } else {
          aiResponse = "Vui lòng cung cấp tiêu đề mới. Ví dụ: \"sửa title thành AI Chatbot MVP\"";
        }
      }
      // ── Add skill ──
      else if (msg.includes("thêm skill") || msg.includes("thêm kỹ năng") || msg.includes("add skill")) {
        const skillMatch = msg.match(/(?:thêm skill|thêm kỹ năng|add skill)\s*:?\s*(.+)/i);
        if (skillMatch) {
          const newSkills = skillMatch[1].split(/[,，]/).map(s => s.trim()).filter(s => s);
          updated.suggestedSkills = [...new Set([...updated.suggestedSkills, ...newSkills])];
          changedFields.push("suggestedSkills");
          aiResponse = `Đã thêm kỹ năng: ${newSkills.join(", ")}.`;
        } else {
          aiResponse = "Vui lòng chỉ định kỹ năng cần thêm. Ví dụ: \"thêm skill: Docker, Kubernetes\"";
        }
      }
      // ── Remove skill ──
      else if (msg.includes("xóa skill") || msg.includes("bỏ skill") || msg.includes("remove skill")) {
        const skillMatch = msg.match(/(?:xóa skill|bỏ skill|remove skill)\s*:?\s*(.+)/i);
        if (skillMatch) {
          const removeSkills = skillMatch[1].split(/[,，]/).map(s => s.trim().toLowerCase());
          updated.suggestedSkills = updated.suggestedSkills.filter(s => !removeSkills.includes(s.toLowerCase()));
          changedFields.push("suggestedSkills");
          aiResponse = `Đã xóa kỹ năng: ${skillMatch[1]}.`;
        }
      }
      // ── CRM integration ──
      else if (msg.includes("mở rộng scope") || msg.includes("tích hợp crm")) {
        updated.suggestedDescription = "Phát triển chatbot AI cho shop mỹ phẩm tích hợp với hệ thống CRM (Haravan/Sapo) để lấy thông tin đơn hàng và tồn kho tự động, tư vấn sản phẩm và hỗ trợ FAQ.";
        updated.suggestedBudgetMin = 800;
        updated.suggestedBudgetMax = 1200;
        updated.suggestedTimelineDays = 20;
        updated.suggestedSkills = [...new Set([...updated.suggestedSkills, "CRM Integration", "API Integration"])];
        changedFields.push("suggestedDescription", "suggestedBudgetMin", "suggestedBudgetMax", "suggestedTimelineDays", "suggestedSkills");
        aiResponse = "Đã bổ sung tính năng tích hợp CRM và cập nhật ngân sách ($800 - $1200 USD), thời gian (20 ngày), kỹ năng bổ sung.";
      }
      // ── Website integration ──
      else if (msg.includes("thêm website") || msg.includes("website")) {
        updated.suggestedDescription = updated.suggestedDescription + " Tích hợp widget chat trực tiếp lên website chính thức của shop.";
        updated.expectedOutcome = "Chatbot hoạt động trên Website shop mỹ phẩm, tăng tỷ lệ chuyển đổi đơn hàng.";
        updated.suggestedSkills = [...new Set([...updated.suggestedSkills, "Web Widget", "JavaScript SDK"])];
        changedFields.push("suggestedDescription", "expectedOutcome", "suggestedSkills");
        aiResponse = "Đã thêm yêu cầu tích hợp widget chat lên website và bổ sung kỹ năng Frontend tương ứng.";
      }
      // ── Language ──
      else if (msg.includes("thêm ngôn ngữ") || msg.includes("ngôn ngữ") || msg.includes("tiếng anh")) {
        updated.suggestedDescription = "Phát triển chatbot AI đa ngôn ngữ (Tiếng Việt và Tiếng Anh) cho shop mỹ phẩm, hỗ trợ tư vấn sản phẩm và giải đáp thắc mắc.";
        updated.suggestedSkills = [...new Set([...updated.suggestedSkills, "Multilingual NLP"])];
        changedFields.push("suggestedDescription", "suggestedSkills");
        aiResponse = "Đã cập nhật yêu cầu hỗ trợ đa ngôn ngữ (Việt - Anh) vào mô tả chính thức.";
      }
      // ── Budget type switch ──
      else if (msg.includes("hourly") || msg.includes("theo giờ")) {
        updated.budgetType = "HOURLY";
        updated.suggestedBudgetMin = 25;
        updated.suggestedBudgetMax = 45;
        changedFields.push("budgetType", "suggestedBudgetMin", "suggestedBudgetMax");
        aiResponse = "Đã chuyển sang mô hình thanh toán theo giờ ($25 - $45/giờ).";
      }
      else if (msg.includes("fixed") || msg.includes("trọn gói")) {
        updated.budgetType = "FIXED";
        changedFields.push("budgetType");
        aiResponse = "Đã chuyển sang mô hình thanh toán trọn gói (Fixed Price).";
      }
      // ── Currency change ──
      else if (msg.includes("vnd") || msg.includes("việt nam đồng")) {
        updated.currency = "VND";
        updated.suggestedBudgetMin = (updated.suggestedBudgetMin || 500) * 25000;
        updated.suggestedBudgetMax = (updated.suggestedBudgetMax || 800) * 25000;
        changedFields.push("currency", "suggestedBudgetMin", "suggestedBudgetMax");
        aiResponse = `Đã chuyển sang đơn vị VND: ${updated.suggestedBudgetMin.toLocaleString()} - ${updated.suggestedBudgetMax.toLocaleString()} VND.`;
      }
      // ── Default fallback ──
      else {
        aiResponse = "Tôi đã ghi nhận yêu cầu và cập nhật thông tin trong Job Draft. Bạn có thể chỉnh sửa trực tiếp trên form bên phải hoặc cho tôi biết thêm chi tiết.";
      }

      responseJson = updated;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    responseJson.createdAt = timeStr;

    return {
      suggestion: responseJson,
      aiResponse,
      changedFields
    };
  }

  /**
   * Advisory mode — returns conversational advice without modifying the suggestion
   */
  private getAdvisoryResponse(current: AiJobSuggestionViewModel, question: string): string {
    const q = question.toLowerCase();

    if (q.includes("kinh nghiệm") || q.includes("experience") || q.includes("tuyển")) {
      const budget = current.suggestedBudgetMax || 800;
      if (budget > 2000) {
        return `Với ngân sách $${budget} USD, bạn nên tuyển developer **Expert** với 5+ năm kinh nghiệm trong ${current.suggestedSkills.slice(0, 3).join(", ")}. Ở mức này, bạn có thể kỳ vọng code quality cao, kiến trúc tốt và ít bug hơn.\n\n**Gợi ý thêm:**\n• Yêu cầu portfolio có dự án tương tự\n• Phỏng vấn kỹ thuật trước khi hire\n• Ưu tiên người có kinh nghiệm trong domain ${current.businessDomain || "liên quan"}`;
      } else {
        return `Với ngân sách $${budget} USD cho dự án này, **Intermediate** (2-4 năm kinh nghiệm) là lựa chọn hợp lý nhất. Expert sẽ đắt hơn nhưng phù hợp nếu dự án phức tạp.\n\n**Gợi ý:**\n• Kiểm tra review và rating trên platform\n• Yêu cầu demo hoặc trial task nhỏ\n• Xem portfolio dự án ${current.businessDomain || "tương tự"}`;
      }
    }

    if (q.includes("so sánh") || q.includes("khác")) {
      return `**Fixed vs Hourly:**\n• **Fixed Price**: Phù hợp khi scope rõ ràng, budget cố định. Rủi ro: scope creep.\n• **Hourly**: Phù hợp khi scope linh hoạt, cần flexibility. Rủi ro: chi phí phát sinh.\n\nVới dự án "${current.suggestedTitle}", tôi khuyên **${current.budgetType === "FIXED" ? "Fixed Price" : "Hourly"}** vì ${current.budgetType === "FIXED" ? "scope đã khá rõ ràng từ milestones" : "scope có thể thay đổi"}.`;
    }

    if (q.includes("rủi ro") || q.includes("risk") || q.includes("cần lưu ý")) {
      return `**Rủi ro chính cho dự án "${current.suggestedTitle}":**\n\n1. 📋 **Scope creep**: Yêu cầu phát sinh ngoài scope ban đầu → Giải pháp: Ghi rõ deliverables trong hợp đồng\n2. ⏰ **Timeline trượt**: ${current.suggestedTimelineDays} ngày có thể không đủ nếu có dependency bên ngoài → Buffer thêm 20-30%\n3. 💰 **Budget không đủ**: $${current.suggestedBudgetMin} - $${current.suggestedBudgetMax} phù hợp MVP nhưng mở rộng cần thêm ngân sách\n4. 🔧 **Technical debt**: MVP nhanh có thể tạo nợ kỹ thuật → Lên kế hoạch refactor sau MVP`;
    }

    if (q.includes("tại sao") || q.includes("why")) {
      return `Đây là phân tích cho dự án "${current.suggestedTitle}":\n\n• **Budget $${current.suggestedBudgetMin} - $${current.suggestedBudgetMax}**: Mức trung bình thị trường cho MVP trong domain ${current.businessDomain || "này"}\n• **Timeline ${current.suggestedTimelineDays} ngày**: Đủ cho core features, bao gồm khảo sát + phát triển + kiểm thử\n• **Skills**: ${current.suggestedSkills.slice(0, 4).join(", ")} là stack phổ biến nhất cho loại dự án này\n\nBạn muốn thay đổi phần nào không?`;
    }

    // Generic advisory fallback
    return `Cảm ơn câu hỏi! Dựa trên dự án "${current.suggestedTitle}" hiện tại:\n\n• **Domain**: ${current.businessDomain || "N/A"}\n• **Budget**: $${current.suggestedBudgetMin} - $${current.suggestedBudgetMax} ${current.currency}\n• **Timeline**: ${current.suggestedTimelineDays} ngày\n• **Level**: ${current.experienceLevel}\n\nBạn có thể hỏi tôi thêm về:\n• Kinh nghiệm cần tuyển\n• So sánh Fixed vs Hourly\n• Rủi ro cần lưu ý\n• Hoặc chat lệnh chỉnh sửa cụ thể (ví dụ: "sửa budget thành 2000")`;
  }

  /**
   * Generates expert service description using rawInput, skills, priceFrom, and deliveryDays
   */
  async generateServiceDescription(input: {
    rawInput: string;
    skills: string[];
    priceFrom: number;
    deliveryDays: number;
    tone?: "professional" | "friendly" | "premium" | "technical";
    targetClient?: "startup" | "sme" | "enterprise" | "individual";
    language?: "vi" | "en";
  }): Promise<any> {
    let responseJson: any = null;
    const tone = input.tone || "professional";
    const targetClient = input.targetClient || "startup";
    const lang = input.language || "vi";

    if (ai) {
      try {
        console.log(`Querying Gemini model for Expert Service Generation: "${input.rawInput}"`);
        const model = ai.getGenerativeModel({ model: "gemini-2.5-flash" });
        const promptInstruction = `
          You are an AI Expert Service Profile Writer. The expert wants to create a service page based on this description of their skills/experience: "${input.rawInput}".
          They have these specified skills: ${JSON.stringify(input.skills)}.
          Starting Price: $${input.priceFrom} USD.
          Estimated Delivery: ${input.deliveryDays} days.

          Tone of voice to use: ${tone}.
          Target audience/client: ${targetClient}.
          Output Language: ${lang === "en" ? "English" : "Vietnamese"}.

          Generate a high-converting, professional service profile in the requested language.
          Return ONLY a JSON object that satisfies this schema:
          {
            "suggestedTitle": "A catchy, conversion-focused service title (e.g. 'I will build a custom AI Chatbot')",
            "suggestedDescription": "A professional and detailed service description highlighting benefits, skills, tailored for the target client in the requested tone.",
            "packages": [
              {
                "name": "Basic",
                "title": "Basic Package Title",
                "description": "What is included in the basic tier",
                "price": number (based on priceFrom),
                "deliveryDays": number (usually 0.5 * deliveryDays),
                "features": ["Feature 1", "Feature 2"]
              },
              {
                "name": "Standard",
                "title": "Standard Package Title",
                "description": "What is included in the standard tier",
                "price": number (usually 2 * priceFrom),
                "deliveryDays": number (equal to deliveryDays),
                "features": ["Feature 1", "Feature 2", "Feature 3"]
              },
              {
                "name": "Premium",
                "title": "Premium Package Title",
                "description": "What is included in the premium tier",
                "price": number (usually 4 * priceFrom),
                "deliveryDays": number (usually 1.5 * deliveryDays),
                "features": ["Feature 1", "Feature 2", "Feature 3", "Feature 4"]
              }
            ],
            "faqs": [
              {
                "question": "Common customer question about this service?",
                "answer": "Detailed answer explaining details to reassure the customer"
              }
            ]
          }
        `;

        const result = await model.generateContent({
          contents: [{ role: "user", parts: [{ text: promptInstruction }] }],
          generationConfig: { responseMimeType: "application/json" }
        });

        const response = await result.response;
        const text = response.text();
        responseJson = JSON.parse(text);
      } catch (err: any) {
        console.error("Gemini service generation failed, falling back to mock:", err.message || err);
      }
    }

    if (!responseJson) {
      // Fallback mock service description
      if (lang === "en") {
        const title = `Professional Service: Build & Integrate ${input.skills.slice(0, 2).join(" & ") || "AI"} Solutions`;
        responseJson = {
          suggestedTitle: title,
          suggestedDescription: `I deliver high-quality development services for: ${input.skills.join(", ") || "AI engineering"}. Experience summary: ${input.rawInput}. Guaranteed high performance, security, and continuous support after launch.`,
          packages: [
            {
              name: "Basic",
              title: "Basic MVP Package",
              description: "Ideal for testing initial core features of your idea.",
              price: input.priceFrom,
              deliveryDays: Math.max(1, Math.round(input.deliveryDays * 0.5)),
              features: [`Basic setup for ${input.skills[0] || "requirements"}`, "Setup documentation", "3 days technical support"]
            },
            {
              name: "Standard",
              title: "Standard Full-Stack Solution",
              description: "Complete solution meeting most popular customer requirements.",
              price: input.priceFrom * 2,
              deliveryDays: input.deliveryDays,
              features: [`Integration of skills: ${input.skills.join(", ") || "AI"}`, "Detailed bug testing on staging", "Database & API integration", "7 days technical support"]
            },
            {
              name: "Premium",
              title: "Premium Enterprise Solution",
              description: "Comprehensive enterprise solution with high performance optimization and long-term support.",
              price: input.priceFrom * 4,
              deliveryDays: Math.max(2, Math.round(input.deliveryDays * 1.5)),
              features: ["All Standard tier features", "Scalable system architecture", "30 days warranty support", "1-on-1 video call walkthrough session"]
            }
          ],
          faqs: [
            {
              question: "What do I need to prepare to get started?",
              answer: "Please prepare a brief description of your requirements, sample mock data (if available), and specify any preferred technology stack."
            },
            {
              question: "Is technical support provided after delivery?",
              answer: "Yes, depending on the selected package (Basic, Standard, or Premium), I provide free technical support from 3 to 30 days."
            }
          ]
        };
      } else {
        const title = `Dịch vụ chuyên nghiệp: Thiết kế & Lập trình ${input.skills.slice(0, 2).join(" & ") || "AI"} cho doanh nghiệp`;
        responseJson = {
          suggestedTitle: title,
          suggestedDescription: `Tôi cung cấp dịch vụ chất lượng cao về: ${input.skills.join(", ") || "lập trình AI"}. Mô tả kinh nghiệm: ${input.rawInput}. Cam kết chất lượng, bảo mật cao và bảo trì chu đáo sau bàn giao.`,
          packages: [
            {
              name: "Basic",
              title: "Gói Cơ Bản (Basic MVP)",
              description: "Phù hợp để thử nghiệm tính năng cốt lõi ban đầu của dịch vụ.",
              price: input.priceFrom,
              deliveryDays: Math.max(1, Math.round(input.deliveryDays * 0.5)),
              features: [`Thiết lập tính năng cơ bản liên quan đến ${input.skills[0] || "yêu cầu"}`, "Tài liệu hướng dẫn triển khai cơ bản", "Hỗ trợ kỹ thuật 3 ngày sau bàn giao"]
            },
            {
              name: "Standard",
              title: "Gói Tiêu Chuẩn (Standard Solution)",
              description: "Giải pháp hoàn chỉnh đáp ứng hầu hết nhu cầu phổ biến của khách hàng.",
              price: input.priceFrom * 2,
              deliveryDays: input.deliveryDays,
              features: [`Tích hợp đầy đủ các kỹ năng: ${input.skills.join(", ") || "AI"}`, "Kiểm thử lỗi chi tiết trên môi trường staging", "Tích hợp DB và API đi kèm", "Hỗ trợ kỹ thuật 7 ngày"]
            },
            {
              name: "Premium",
              title: "Gói Cao Cấp (Enterprise Solution)",
              description: "Giải pháp toàn diện nhất, tối ưu hiệu năng và đi kèm hỗ trợ kỹ thuật lâu dài.",
              price: input.priceFrom * 4,
              deliveryDays: Math.max(2, Math.round(input.deliveryDays * 1.5)),
              features: ["Bao gồm tất cả tính năng của gói Standard", "Kiến trúc hệ thống mở rộng, tối ưu bảo mật", "Bảo hành sửa lỗi 30 ngày", "Tặng kèm 1 buổi hướng dẫn trực tiếp qua video call"]
            }
          ],
          faqs: [
            {
              question: "Tôi cần chuẩn bị thông tin gì để bắt đầu?",
              answer: "Bạn cần cung cấp tài liệu mô tả chi tiết nghiệp vụ mong muốn, dữ liệu mẫu đầu vào (nếu có) và chỉ định nền tảng/công nghệ bạn muốn sử dụng để tôi triển khai."
            },
            {
              question: "Dịch vụ của bạn có được hỗ trợ kỹ thuật sau bàn giao không?",
              answer: "Có, tùy thuộc vào gói dịch vụ bạn chọn (Cơ bản, Tiêu chuẩn, hay Cao cấp), tôi sẽ hỗ trợ sửa lỗi kỹ thuật miễn phí từ 3 đến 30 ngày."
            }
          ]
        };
      }
    }

    // Task D5: Validate AI output structure before returning
    if (!responseJson.suggestedTitle || !responseJson.suggestedDescription) {
      throw new Error("Invalid generated service structure");
    }

    if (!Array.isArray(responseJson.packages) || responseJson.packages.length < 3) {
      throw new Error("Missing package tiers in generated response");
    }

    return responseJson;
  }
}

