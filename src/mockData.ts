import type { AiJobSuggestionViewModel } from "./types";

export const initialSuggestion: AiJobSuggestionViewModel = {
  id: "SUG-2024-000128",
  jobId: null,
  clientId: "client_123",
  rawInput: "Tôi muốn làm chatbot AI cho shop mỹ phẩm.",
  suggestedTitle: "AI Chatbot cho shop mỹ phẩm",
  suggestedDescription: "Phát triển chatbot AI cho shop mỹ phẩm, có khả năng tư vấn sản phẩm, trả lời FAQ và hỗ trợ khách hàng 24/7. Làm bản MVP trước với các tính năng cốt lõi.",
  businessDomain: "E-commerce / Retail",
  expectedOutcome: "Tăng trải nghiệm khách hàng, tư vấn sản phẩm 24/7 và hỗ trợ FAQ.",
  categoryId: "cat_chatbot",
  categoryName: "Chatbot & Conversational AI",
  budgetType: "FIXED",
  suggestedBudgetMin: 500,
  suggestedBudgetMax: 800,
  currency: "USD",
  suggestedTimelineDays: 14,
  deadline: "Không bắt buộc",
  experienceLevel: "Intermediate",
  suggestedSkills: ["AI Chatbot", "NLP", "Node.js / Python", "OpenAI API", "RAG", "React / Next.js"],
  suggestedMilestones: [
    {
      title: "Khảo sát & làm rõ yêu cầu",
      description: "Làm rõ yêu cầu, dữ liệu, phạm vi MVP.",
      amount: 20,
      dueDays: 2,
      acceptanceCriteria: "Scope và luồng hội thoại được xác nhận.",
      orderIndex: 1
    },
    {
      title: "Phát triển MVP Chatbot",
      description: "Xây chatbot MVP trả lời FAQ và tư vấn cơ bản.",
      amount: 50,
      dueDays: 8,
      acceptanceCriteria: "Client test được chatbot qua demo URL.",
      orderIndex: 2
    },
    {
      title: "Kiểm thử & tối ưu",
      description: "Kiểm tra hiệu năng chatbot, chỉnh sửa hội thoại sai lệch.",
      amount: 20,
      dueDays: 3,
      acceptanceCriteria: "Chatbot chạy ổn định và đạt tỷ lệ chính xác > 85%.",
      orderIndex: 3
    },
    {
      title: "Bàn giao & hướng dẫn",
      description: "Bàn giao mã nguồn và tài liệu hướng dẫn vận hành.",
      amount: 10,
      dueDays: 1,
      acceptanceCriteria: "Bàn giao mã nguồn và hướng dẫn chạy cho đội ngũ kỹ thuật.",
      orderIndex: 4
    }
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
  ],
  clarifyingAnswers: ["", "", ""],
  aiModel: "Gemini 1.5 Pro",
  status: "GENERATED",
  createdAt: "10:22 AM"
};

// Simulate refinement responses
export function refineSuggestion(current: AiJobSuggestionViewModel, message: string): {
  suggestion: AiJobSuggestionViewModel;
  aiResponse: string;
  changedSections: ("jobSummary" | "scopeDelivery" | "aiReviewNotes" | "suggestedMilestones")[];
} {
  const msg = message.toLowerCase();
  let updated = { ...current, suggestedMilestones: [...current.suggestedMilestones] };
  let aiResponse = "";
  let changedSections: ("jobSummary" | "scopeDelivery" | "aiReviewNotes" | "suggestedMilestones")[] = [];

  if (msg.includes("giảm budget") || msg.includes("budget tối đa 800") || (msg.includes("budget") && msg.includes("giảm"))) {
    updated.suggestedBudgetMin = 400;
    updated.suggestedBudgetMax = 600;
    aiResponse = "Đã cập nhật ngân sách tối ưu cho MVP từ $500 - $800 xuống còn $400 - $600 USD để phù hợp ngân sách giới hạn.";
    changedSections.push("scopeDelivery");
  } else if (msg.includes("mở rộng scope") || msg.includes("tích hợp crm")) {
    updated.suggestedDescription = "Phát triển chatbot AI cho shop mỹ phẩm tích hợp với hệ thống CRM (Haravan/Sapo) để lấy thông tin đơn hàng và tồn kho tự động, tư vấn sản phẩm và hỗ trợ FAQ.";
    updated.suggestedBudgetMin = 800;
    updated.suggestedBudgetMax = 1200;
    updated.suggestedTimelineDays = 20;
    updated.suggestedSkills = [...updated.suggestedSkills, "CRM Integration", "API Integration"];
    
    // Adjust milestones
    updated.suggestedMilestones = [
      { ...updated.suggestedMilestones[0], dueDays: 3 },
      { ...updated.suggestedMilestones[1], title: "Phát triển MVP & Tích hợp CRM", amount: 60, dueDays: 12, description: "Phát triển Chatbot và kết nối API CRM." },
      { ...updated.suggestedMilestones[2], dueDays: 4 },
      { ...updated.suggestedMilestones[3], dueDays: 1 }
    ];
    
    // Update questions/risks
    updated.clarifyingQuestions = ["Hệ thống CRM hiện tại của shop đang dùng là gì (Sapo, Haravan, KiotViet)?"];
    updated.riskWarnings = ["Việc tích hợp CRM có thể kéo dài nếu API tài liệu của bên thứ ba thiếu ổn định."];
    
    aiResponse = "Đã bổ sung tính năng tích hợp CRM và tự động cập nhật ngân sách ($800 - $1200 USD), thời gian (20 ngày), kỹ năng bổ sung và điều chỉnh lại milestones.";
    changedSections.push("jobSummary", "scopeDelivery", "suggestedMilestones", "aiReviewNotes");
  } else if (msg.includes("thêm website") || msg.includes("website")) {
    updated.suggestedDescription = updated.suggestedDescription + " Tích hợp widget chat trực tiếp lên website chính thức của shop.";
    updated.expectedOutcome = "Chatbot hoạt động trên Website shop mỹ phẩm, tăng tỷ lệ chuyển đổi đơn hàng.";
    updated.suggestedSkills = [...updated.suggestedSkills, "Web Widget", "JavaScript SDK"];
    aiResponse = "Đã thêm yêu cầu tích hợp widget chat lên website và bổ sung kỹ năng lập trình Frontend tương ứng.";
    changedSections.push("jobSummary", "scopeDelivery");
  } else if (msg.includes("thêm ngôn ngữ") || msg.includes("ngôn ngữ") || msg.includes("tiếng anh")) {
    updated.suggestedDescription = "Phát triển chatbot AI đa ngôn ngữ (Tiếng Việt và Tiếng Anh) cho shop mỹ phẩm, hỗ trợ tư vấn sản phẩm và giải đáp thắc mắc.";
    updated.suggestedSkills = [...updated.suggestedSkills, "Multilingual NLP"];
    updated.clarifyingQuestions = updated.clarifyingQuestions.filter(q => {
      const qText = typeof q === "string" ? q : q.question;
      return !qText.includes("ngôn ngữ");
    });
    aiResponse = "Đã cập nhật yêu cầu hỗ trợ đa ngôn ngữ (Việt - Anh) vào mô tả chính thức và kỹ năng cần thiết.";
    changedSections.push("jobSummary", "scopeDelivery", "aiReviewNotes");
  } else if (msg.includes("thay đổi timeline") || msg.includes("đổi timeline") || msg.includes("timeline")) {
    updated.suggestedTimelineDays = 10;
    
    // Shorten milestones
    updated.suggestedMilestones = [
      { ...updated.suggestedMilestones[0], dueDays: 1 },
      { ...updated.suggestedMilestones[1], dueDays: 6 },
      { ...updated.suggestedMilestones[2], dueDays: 2 },
      { ...updated.suggestedMilestones[3], dueDays: 1 }
    ];
    aiResponse = "Đã rút ngắn thời gian hoàn thành xuống còn 10 ngày bằng cách tối ưu hóa các mốc khảo sát và kiểm thử.";
    changedSections.push("scopeDelivery", "suggestedMilestones");
  } else if (msg.includes("chỉ làm mvp") || msg.includes("mvp trước") || msg.includes("mvp")) {
    updated.suggestedBudgetMin = 500;
    updated.suggestedBudgetMax = 800;
    updated.suggestedTimelineDays = 14;
    updated.suggestedDescription = "Phát triển chatbot AI cho shop mỹ phẩm, có khả năng tư vấn sản phẩm, trả lời FAQ và hỗ trợ khách hàng 24/7. Làm bản MVP trước với các tính năng cốt lõi.";
    aiResponse = "Đã cấu hình lại dự án theo chuẩn MVP tối giản: Tập trung trả lời FAQ và tư vấn sản phẩm, ngân sách $500 - $800, thời gian 14 ngày.";
    changedSections.push("jobSummary", "scopeDelivery", "aiReviewNotes");
  } else {
    // Default response
    aiResponse = "Tôi đã ghi nhận yêu cầu và cập nhật thông tin trong Job Draft Preview tương ứng.";
    changedSections.push("jobSummary");
  }

  // Update suggestions timestamp
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  updated.createdAt = timeStr;

  return {
    suggestion: updated,
    aiResponse,
    changedSections
  };
}

// Generate new mock suggestions for a fresh prompt
export function generateNewSuggestion(prompt: string): AiJobSuggestionViewModel {
  const isWeb = prompt.toLowerCase().includes("web") || prompt.toLowerCase().includes("website") || prompt.toLowerCase().includes("trang web");
  const isApp = prompt.toLowerCase().includes("app") || prompt.toLowerCase().includes("mobile") || prompt.toLowerCase().includes("di động");
  
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isWeb) {
    return {
      id: "SUG-2024-000129",
      jobId: null,
      clientId: "client_123",
      rawInput: prompt,
      suggestedTitle: "Thiết kế & Lập trình Website E-commerce",
      suggestedDescription: "Xây dựng website bán hàng trực tuyến tích hợp giỏ hàng, thanh toán qua cổng VNPay/Momo, trang quản trị sản phẩm đơn giản và thiết kế responsive cho mobile.",
      businessDomain: "E-commerce",
      expectedOutcome: "Website chạy mượt mà, hỗ trợ thanh toán online và quản lý đơn hàng hiệu quả.",
      categoryId: "cat_webdev",
      categoryName: "Web Development",
      budgetType: "FIXED",
      suggestedBudgetMin: 1200,
      suggestedBudgetMax: 2000,
      currency: "USD",
      suggestedTimelineDays: 30,
      deadline: "Không bắt buộc",
      experienceLevel: "Intermediate",
      suggestedSkills: ["React", "Node.js", "MongoDB", "Payment Gateway Integration", "Responsive Design", "Tailwind CSS"],
      suggestedMilestones: [
        { title: "Thiết kế UI/UX Figma", amount: 20, dueDays: 7, orderIndex: 1, description: "Hoàn thiện mockups website." },
        { title: "Lập trình Frontend & Backend Core", amount: 40, dueDays: 14, orderIndex: 2, description: "Xây dựng giao diện và APIs." },
        { title: "Tích hợp Thanh toán & Quản trị", amount: 30, dueDays: 6, orderIndex: 3, description: "Tích hợp cổng VNPay/Momo và trang Admin." },
        { title: "Kiểm thử & Deploy", amount: 10, dueDays: 3, orderIndex: 4, description: "Deploy lên Vercel/AWS." }
      ],
      clarifyingQuestions: [
        {
          question: "Có bao nhiêu danh mục sản phẩm chính?",
          options: [
            { value: "Dưới 5 danh mục", label: "Dưới 5 danh mục" },
            { value: "Từ 5 đến 15 danh mục", label: "Từ 5 đến 15 danh mục" },
            { value: "Hơn 15 danh mục", label: "Hơn 15 danh mục" }
          ]
        },
        {
          question: "Bạn đã đăng ký tài khoản doanh nghiệp của VNPay hay Momo chưa?",
          options: [
            { value: "Đã có tài khoản doanh nghiệp hoạt động", label: "Đã có tài khoản doanh nghiệp hoạt động" },
            { value: "Chưa đăng ký (Cần tư vấn hỗ trợ)", label: "Chưa đăng ký (Cần tư vấn hỗ trợ)" },
            { value: "Không tích hợp thanh toán online", label: "Không tích hợp thanh toán online" }
          ]
        }
      ],
      riskWarnings: [
        "Cần chuẩn bị sẵn API tài khoản thanh toán để tránh chậm trễ tiến độ."
      ],
      clarifyingAnswers: ["", ""],
      aiModel: "Gemini 1.5 Pro",
      status: "GENERATED",
      createdAt: timeStr
    };
  } else if (isApp) {
    return {
      id: "SUG-2024-000130",
      jobId: null,
      clientId: "client_123",
      rawInput: prompt,
      suggestedTitle: "Ứng dụng Di động đặt lịch hẹn Spa",
      suggestedDescription: "Phát triển ứng dụng di động đa nền tảng (iOS & Android) để khách hàng đặt lịch spa, nhận thông báo nhắc lịch và tích hợp bản đồ tìm đường.",
      businessDomain: "Beauty & Wellness",
      expectedOutcome: "Ứng dụng chạy ổn định trên App Store và Google Play, người dùng đặt lịch dễ dàng.",
      categoryId: "cat_mobile",
      categoryName: "Mobile App Development",
      budgetType: "FIXED",
      suggestedBudgetMin: 2000,
      suggestedBudgetMax: 3500,
      currency: "USD",
      suggestedTimelineDays: 45,
      deadline: "Không bắt buộc",
      experienceLevel: "Expert",
      suggestedSkills: ["React Native", "Flutter", "Firebase Push Notifications", "Google Maps API", "RESTful API"],
      suggestedMilestones: [
        { title: "Khảo sát và Thiết kế Prototype", amount: 15, dueDays: 10, orderIndex: 1, description: "UI/UX thiết kế app và luồng đặt lịch." },
        { title: "Xây dựng Backend & API đặt lịch", amount: 30, dueDays: 15, orderIndex: 2, description: "Lập trình server và cơ sở dữ liệu." },
        { title: "Phát triển App Frontend (iOS/Android)", amount: 35, dueDays: 12, orderIndex: 3, description: "Xây dựng giao diện app và các màn hình chính." },
        { title: "Tích hợp Map & Notifications, Deploy", amount: 20, dueDays: 8, orderIndex: 4, description: "Tích hợp Google Maps, Firebase push và submit store." }
      ],
      clarifyingQuestions: [
        {
          question: "Bạn muốn phát triển bằng React Native hay Flutter?",
          options: [
            { value: "React Native (Đề xuất)", label: "React Native (Đề xuất)" },
            { value: "Flutter (Độ mượt cao)", label: "Flutter (Độ mượt cao)" },
            { value: "Không quan trọng công nghệ, dev tự chọn", label: "Không quan trọng công nghệ, dev tự chọn" }
          ]
        },
        {
          question: "Hệ thống spa có bao nhiêu chi nhánh cần quản lý trên bản đồ?",
          options: [
            { value: "1 chi nhánh duy nhất", label: "1 chi nhánh duy nhất" },
            { value: "Từ 2 đến 5 chi nhánh", label: "Từ 2 đến 5 chi nhánh" },
            { value: "Hơn 5 chi nhánh", label: "Hơn 5 chi nhánh" }
          ]
        }
      ],
      riskWarnings: [
        "Thời gian duyệt app trên Apple App Store thường lâu hơn (có thể mất 3-7 ngày)."
      ],
      clarifyingAnswers: ["", ""],
      aiModel: "Gemini 1.5 Pro",
      status: "GENERATED",
      createdAt: timeStr
    };
  } else {
    // Default fallback suggestion for other prompts
    return {
      id: "SUG-2024-000131",
      jobId: null,
      clientId: "client_123",
      rawInput: prompt,
      suggestedTitle: `Dự án: ${prompt}`,
      suggestedDescription: `Phát triển giải pháp kỹ thuật dựa trên yêu cầu: "${prompt}". Tập trung vào việc triển khai nhanh chóng các chức năng cốt lõi.`,
      businessDomain: "Software Engineering",
      expectedOutcome: "Sản phẩm hoạt động ổn định, đáp ứng được các nghiệp vụ cơ bản.",
      categoryId: "cat_custom",
      categoryName: "Custom Software Development",
      budgetType: "FIXED",
      suggestedBudgetMin: 800,
      suggestedBudgetMax: 1500,
      currency: "USD",
      suggestedTimelineDays: 21,
      deadline: "Không bắt buộc",
      experienceLevel: "Intermediate",
      suggestedSkills: ["React / Node.js", "RESTful API", "SQL Database"],
      suggestedMilestones: [
        { title: "Giai đoạn 1: Làm rõ yêu cầu & Kiến trúc", amount: 25, dueDays: 5, orderIndex: 1, description: "Hoàn thành tài liệu thiết kế hệ thống." },
        { title: "Giai đoạn 2: Phát triển Core Features", amount: 50, dueDays: 11, orderIndex: 2, description: "Xây dựng lõi chức năng của ứng dụng." },
        { title: "Giai đoạn 3: Kiểm thử & Triển khai", amount: 25, dueDays: 5, orderIndex: 3, description: "Kiểm tra lỗi và bàn giao sản phẩm." }
      ],
      clarifyingQuestions: [
        {
          question: "Bạn có yêu cầu công nghệ cụ thể nào không?",
          options: [
            { value: "React / Node.js / SQL (Phổ biến)", label: "React / Node.js / SQL (Phổ biến)" },
            { value: "Python / Django / NoSQL (AI/Data)", label: "Python / Django / NoSQL (AI/Data)" },
            { value: "PHP / Laravel / WordPress (Tiết kiệm)", label: "PHP / Laravel / WordPress (Tiết kiệm)" },
            { value: "Không yêu cầu (Dev tự quyết định)", label: "Không yêu cầu (Dev tự quyết định)" }
          ]
        },
        {
          question: "Đối tượng người dùng chính là ai?",
          options: [
            { value: "Khách hàng đại chúng (B2C)", label: "Khách hàng đại chúng (B2C)" },
            { value: "Nhân viên nội bộ doanh nghiệp (B2B)", label: "Nhân viên nội bộ doanh nghiệp (B2B)" },
            { value: "Cả hai nhóm đối tượng", label: "Cả hai nhóm đối tượng" }
          ]
        }
      ],
      riskWarnings: [
        "Yêu cầu ban đầu còn chung chung, cần trao đổi thêm để làm rõ các mốc chi tiết."
      ],
      clarifyingAnswers: ["", ""],
      aiModel: "Gemini 1.5 Pro",
      status: "GENERATED",
      createdAt: timeStr
    };
  }
}
