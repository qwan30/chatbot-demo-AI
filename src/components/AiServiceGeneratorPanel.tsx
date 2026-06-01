import React, { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Copy,
  Check,
  Plus,
  X,
  Wand2,
  Package,
  HelpCircle,
  DollarSign,
  Clock,
  ChevronRight,
  RotateCcw,
  Trash2,
  Eye,
  Edit,
  Award,
  Globe,
  Sliders,
  CheckCircle2,
  Star,
  Zap
} from "lucide-react";

interface GeneratedPackage {
  name: string;
  title: string;
  description: string;
  price: number;
  deliveryDays: number;
  features: string[];
}

interface GeneratedFaq {
  question: string;
  answer: string;
}

interface GeneratedServiceResult {
  suggestedTitle: string;
  suggestedDescription: string;
  packages: GeneratedPackage[];
  faqs: GeneratedFaq[];
}

export const AiServiceGeneratorPanel: React.FC = React.memo(() => {
  // Form input state
  const [rawInput, setRawInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [priceFrom, setPriceFrom] = useState<number>(100);
  const [deliveryDays, setDeliveryDays] = useState<number>(7);

  // Advanced context parameters
  const [tone, setTone] = useState<"professional" | "friendly" | "premium" | "technical">("professional");
  const [targetClient, setTargetClient] = useState<"startup" | "sme" | "enterprise" | "individual">("startup");
  const [language, setLanguage] = useState<"vi" | "en">("vi");
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  // Generation & Interactive Draft Editor states
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedServiceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");

  // Save & Publish states
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);

  // Accordion active FAQ index in preview
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  // Load saved expert profile draft on mount
  React.useEffect(() => {
    const fetchProfile = async () => {
      try {
        const apiBase = import.meta.env.VITE_API_URL || "";
        const response = await fetch(`${apiBase}/api/v1/expert/profile`);
        if (response.ok) {
          const resData = await response.json();
          if (resData.data && resData.data.suggestedTitle && resData.data.suggestedDescription) {
            setResult({
              suggestedTitle: resData.data.suggestedTitle,
              suggestedDescription: resData.data.suggestedDescription,
              packages: resData.data.packages || [],
              faqs: resData.data.faqs || []
            });
            setRawInput(resData.data.suggestedDescription);
            if (resData.data.packages && resData.data.packages.length > 0) {
              setPriceFrom(resData.data.packages[0].price || 100);
              setDeliveryDays(resData.data.packages[1]?.deliveryDays || resData.data.packages[0].deliveryDays || 7);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load expert profile:", err);
      }
    };
    fetchProfile();
  }, []);

  const handleAddSkill = useCallback(() => {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed) && skills.length < 20) {
      setSkills((prev) => [...prev, trimmed]);
      setSkillInput("");
    }
  }, [skillInput, skills]);

  const handleRemoveSkill = useCallback((skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  }, []);

  const handleSkillKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        handleAddSkill();
      }
    },
    [handleAddSkill]
  );

  const handleGenerate = useCallback(async () => {
    if (rawInput.trim().length < 20 || skills.length < 1 || priceFrom <= 0 || deliveryDays <= 0) {
      return;
    }

    setIsGenerating(true);
    setError(null);
    setSaveSuccess(false);

    try {
      const apiBase = import.meta.env.VITE_API_URL || "";
      const response = await fetch(`${apiBase}/api/v1/ai/service-generator`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawInput: rawInput.trim(),
          skills,
          priceFrom,
          deliveryDays,
          tone,
          targetClient,
          language
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || "Failed to generate service description");
      }

      const resData = await response.json();
      setResult(resData.data);
      setActiveTab("edit");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setIsGenerating(false);
    }
  }, [rawInput, skills, priceFrom, deliveryDays, tone, targetClient, language]);

  // Handle edit changes in the local draft
  const handleUpdateField = useCallback((field: keyof GeneratedServiceResult, value: any) => {
    setResult((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        [field]: value
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleUpdatePackage = useCallback((index: number, field: keyof GeneratedPackage, value: any) => {
    setResult((prev) => {
      if (!prev) return null;
      const updatedPackages = [...prev.packages];
      updatedPackages[index] = {
        ...updatedPackages[index],
        [field]: value
      };
      return {
        ...prev,
        packages: updatedPackages
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleUpdatePackageFeature = useCallback((pkgIndex: number, featureIndex: number, value: string) => {
    setResult((prev) => {
      if (!prev) return null;
      const updatedPackages = [...prev.packages];
      const updatedFeatures = [...updatedPackages[pkgIndex].features];
      updatedFeatures[featureIndex] = value;
      updatedPackages[pkgIndex] = {
        ...updatedPackages[pkgIndex],
        features: updatedFeatures
      };
      return {
        ...prev,
        packages: updatedPackages
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleAddPackageFeature = useCallback((pkgIndex: number) => {
    setResult((prev) => {
      if (!prev) return null;
      const updatedPackages = [...prev.packages];
      updatedPackages[pkgIndex] = {
        ...updatedPackages[pkgIndex],
        features: [...updatedPackages[pkgIndex].features, "New feature detail"]
      };
      return {
        ...prev,
        packages: updatedPackages
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleRemovePackageFeature = useCallback((pkgIndex: number, featureIndex: number) => {
    setResult((prev) => {
      if (!prev) return null;
      const updatedPackages = [...prev.packages];
      updatedPackages[pkgIndex] = {
        ...updatedPackages[pkgIndex],
        features: updatedPackages[pkgIndex].features.filter((_, idx) => idx !== featureIndex)
      };
      return {
        ...prev,
        packages: updatedPackages
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleUpdateFaq = useCallback((index: number, field: keyof GeneratedFaq, value: string) => {
    setResult((prev) => {
      if (!prev) return null;
      const updatedFaqs = [...prev.faqs];
      updatedFaqs[index] = {
        ...updatedFaqs[index],
        [field]: value
      };
      return {
        ...prev,
        faqs: updatedFaqs
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleAddFaq = useCallback(() => {
    setResult((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        faqs: [...prev.faqs, { question: "Câu hỏi mới?", answer: "Câu trả lời chi tiết..." }]
      };
    });
    setSaveSuccess(false);
  }, []);

  const handleRemoveFaq = useCallback((index: number) => {
    setResult((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        faqs: prev.faqs.filter((_, idx) => idx !== index)
      };
    });
    setSaveSuccess(false);
  }, []);

  // Save to public Expert Profile
  const handleSaveToProfile = useCallback(async () => {
    if (!result) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const apiBase = import.meta.env.VITE_API_URL || "";
      const response = await fetch(`${apiBase}/api/v1/expert/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: result.suggestedTitle,
          bio: result.suggestedDescription,
          packages: result.packages,
          faqs: result.faqs
        })
      });
      if (!response.ok) {
        throw new Error("Không thể lưu thông tin vào Profile");
      }
      setSaveSuccess(true);
    } catch (err: any) {
      setError(err.message || "Không thể lưu thay đổi.");
    } finally {
      setIsSaving(false);
    }
  }, [result]);

  const handleCopy = useCallback(async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback
    }
  }, []);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setSaveSuccess(false);
  }, []);

  const isFormValid = useMemo(() => {
    return rawInput.trim().length >= 20 && skills.length >= 1 && priceFrom > 0 && deliveryDays > 0;
  }, [rawInput, skills, priceFrom, deliveryDays]);

  // Quality score & advice calculator
  const qualityMetrics = useMemo(() => {
    if (!result) return { score: 0, advice: [] };
    let score = 50;
    const advice: string[] = [];

    // Description length
    if (result.suggestedDescription.length > 300) score += 15;
    else if (result.suggestedDescription.length > 150) score += 10;
    else advice.push(language === "en" ? "+ Write a more detailed description (over 300 chars)." : "+ Viết mô tả chi tiết hơn (trên 300 ký tự) để giải thích thế mạnh.");

    // FAQ count
    if (result.faqs.length >= 3) score += 15;
    else if (result.faqs.length > 0) score += 10;
    else advice.push(language === "en" ? "+ Add at least 3 FAQs to handle common buyer inquiries." : "+ Thêm ít nhất 3 câu hỏi FAQ để giải đáp trước thắc mắc phổ biến.");

    // Title strength
    if (result.suggestedTitle.length > 30) score += 10;
    else advice.push(language === "en" ? "+ Expand service title to make it more appealing and descriptive." : "+ Mở rộng tiêu đề dịch vụ để thu hút sự chú ý tốt hơn.");

    // Features detail
    const hasDetailedFeatures = result.packages.every((p) => p.features.length >= 3);
    if (hasDetailedFeatures) score += 10;
    else advice.push(language === "en" ? "+ Add at least 3 detail features/milestones in each package tier." : "+ Bổ sung thêm ít nhất 3 tính năng/quyền lợi cụ thể trong từng gói dịch vụ.");

    // Warranty/Support reference
    const descLower = result.suggestedDescription.toLowerCase();
    if (!descLower.includes("bảo hành") && !descLower.includes("bảo trì") && !descLower.includes("warranty") && !descLower.includes("support")) {
      advice.push(language === "en" ? "+ Mention post-delivery warranty or technical support duration." : "+ Đề cập thêm thời gian bảo hành/hỗ trợ kỹ thuật sau bàn giao để tạo uy tín.");
    } else {
      score += 10;
    }

    return { score: Math.min(100, score), advice };
  }, [result, language]);

  const packageColors: Record<string, { bg: string; border: string; accent: string; badge: string; shadow: string }> = {
    Basic: { bg: "bg-slate-50", border: "border-slate-200", accent: "text-slate-700", badge: "bg-slate-100 text-slate-700 border-slate-200", shadow: "shadow-sm" },
    Standard: { bg: "bg-indigo-50/40", border: "border-indigo-200", accent: "text-brand-primary", badge: "bg-indigo-100 text-brand-primary border-indigo-200", shadow: "shadow-indigo-100/50 shadow-md" },
    Premium: { bg: "bg-amber-50/30", border: "border-amber-200", accent: "text-amber-700", badge: "bg-amber-100 text-amber-800 border-amber-200", shadow: "shadow-amber-100/50 shadow-md" },
  };

  return (
    <div className="flex-1 flex flex-col bg-brand-bg-app h-[calc(100vh-4rem)] overflow-hidden">
      {/* Header */}
      <div className="p-5 bg-white border-b border-brand-border shadow-sm select-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-primary to-brand-accent-purple flex items-center justify-center shadow-md">
              <Wand2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-brand-text-primary">AI Service Listing Generator</h2>
              <p className="text-[11px] text-brand-text-muted">
                Create a polished service offer that clients can buy.
              </p>
            </div>
          </div>

          {result && (
            <div className="flex items-center space-x-2">
              <button
                onClick={handleReset}
                className="flex items-center space-x-1.5 px-3 py-1.5 border border-brand-border hover:bg-slate-50 rounded-xl text-xs font-semibold text-brand-text-muted transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nhập lại từ đầu</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-6 space-y-6">
          
          {/* Input Section */}
          <div className="bg-white border border-brand-border rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-brand-border bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="w-6 h-6 rounded-full bg-brand-primary text-white text-xs font-bold flex items-center justify-center shadow-inner">
                  1
                </span>
                <span className="font-bold text-sm text-brand-text-primary">Mô tả kinh nghiệm & dịch vụ</span>
              </div>
              <button
                onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                className="flex items-center space-x-1 text-xs text-brand-primary font-bold hover:underline focus:outline-none"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{isAdvancedOpen ? "Ẩn tùy chọn nâng cao" : "Hiện tùy chọn nâng cao"}</span>
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Raw Input */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-brand-text-primary block">
                  Mô tả dịch vụ / kinh nghiệm
                </label>
                <textarea
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Ví dụ: Tôi chuyên xây dựng AI chatbot bằng Python, Gemini, và các workflow tự động hóa cho doanh nghiệp..."
                  rows={3}
                  maxLength={4000}
                  className="w-full bg-white border border-brand-border rounded-xl px-4 py-3 text-xs text-brand-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary resize-none transition-all"
                />
                <div className="flex justify-between text-[10px] text-brand-text-light">
                  <span>{rawInput.length < 20 ? `Tối thiểu 20 ký tự (còn thiếu ${20 - rawInput.length})` : "✓ Đủ độ dài"}</span>
                  <span>{rawInput.length}/4000</span>
                </div>
              </div>

              {/* Advanced Parameters Collapsible */}
              <AnimatePresence>
                {isAdvancedOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-4 grid grid-cols-3 gap-4"
                  >
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-brand-text-primary flex items-center space-x-1">
                        <Globe className="w-3 h-3 text-brand-primary" />
                        <span>Ngôn ngữ output</span>
                      </label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as any)}
                        className="w-full bg-white border border-brand-border rounded-lg p-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                      >
                        <option value="vi">Tiếng Việt</option>
                        <option value="en">English (Tiếng Anh)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-brand-text-primary flex items-center space-x-1">
                        <Zap className="w-3 h-3 text-brand-primary" />
                        <span>Tone giọng</span>
                      </label>
                      <select
                        value={tone}
                        onChange={(e) => setTone(e.target.value as any)}
                        className="w-full bg-white border border-brand-border rounded-lg p-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                      >
                        <option value="professional">Professional (Chuyên nghiệp)</option>
                        <option value="friendly">Friendly (Thân thiện)</option>
                        <option value="premium">Premium (Cao cấp/Sang trọng)</option>
                        <option value="technical">Technical (Kỹ thuật/Chi tiết)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-brand-text-primary flex items-center space-x-1">
                        <Star className="w-3 h-3 text-brand-primary" />
                        <span>Khách hàng mục tiêu</span>
                      </label>
                      <select
                        value={targetClient}
                        onChange={(e) => setTargetClient(e.target.value as any)}
                        className="w-full bg-white border border-brand-border rounded-lg p-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                      >
                        <option value="startup">Startup (Khởi nghiệp)</option>
                        <option value="sme">SMEs (Doanh nghiệp vừa & nhỏ)</option>
                        <option value="enterprise">Enterprise (Tập đoàn lớn)</option>
                        <option value="individual">Individual (Khách hàng cá nhân)</option>
                      </select>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Skills Tag Manager */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-brand-text-primary block">
                  Kỹ năng chính ({skills.length}/20)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center space-x-1 bg-indigo-50 text-brand-primary text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-indigo-200 shadow-sm"
                    >
                      <span>{skill}</span>
                      <button
                        onClick={() => handleRemoveSkill(skill)}
                        className="hover:text-red-500 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    placeholder="Nhập kỹ năng và nhấn Enter..."
                    className="flex-1 bg-white border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 transition-all"
                    disabled={skills.length >= 20}
                  />
                  <button
                    onClick={handleAddSkill}
                    disabled={!skillInput.trim() || skills.length >= 20}
                    className={`p-2 rounded-lg border transition-all ${
                      !skillInput.trim() || skills.length >= 20
                        ? "border-slate-200 text-slate-300 cursor-not-allowed"
                        : "border-brand-primary text-brand-primary hover:bg-indigo-50 active:scale-95 shadow-sm"
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Price & Delivery */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-brand-text-primary flex items-center space-x-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-brand-primary" />
                    <span>Giá khởi điểm (USD)</span>
                  </label>
                  <input
                    type="number"
                    value={priceFrom}
                    onChange={(e) => setPriceFrom(Math.max(0, Number(e.target.value)))}
                    min={1}
                    max={100000}
                    className="w-full bg-white border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-brand-text-primary flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand-primary" />
                    <span>Thời gian giao hàng (ngày)</span>
                  </label>
                  <input
                    type="number"
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(Math.max(0, Number(e.target.value)))}
                    min={1}
                    max={365}
                    className="w-full bg-white border border-brand-border rounded-lg px-3 py-2 text-xs text-brand-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 transition-all"
                  />
                </div>
              </div>

              {/* Generate Button */}
              <div className="pt-2">
                <button
                  onClick={handleGenerate}
                  disabled={!isFormValid || isGenerating}
                  className={`w-full flex items-center justify-center space-x-2 py-3 rounded-xl text-sm font-bold transition-all active:scale-[0.98] shadow-sm ${
                    isGenerating
                      ? "bg-brand-primary/70 text-white cursor-wait"
                      : isFormValid
                      ? "bg-gradient-to-r from-brand-primary to-brand-accent-purple hover:from-indigo-600 hover:to-indigo-500 text-white"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      >
                        <Sparkles className="w-4 h-4" />
                      </motion.div>
                      <span>Đang tạo...</span>
                    </>
                  ) : result ? (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>Tạo lại</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Tạo dịch vụ bằng AI</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-600 font-semibold"
            >
              ⚠️ {error}
            </motion.div>
          )}

          {/* Generated Result & Service Draft Area */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                {/* Score & Save/Publish Controls Toolbar */}
                <div className="bg-white border border-brand-border rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                  {/* Quality Score Indicator */}
                  <div className="flex items-center space-x-3.5">
                    <div className="relative w-12 h-12 flex items-center justify-center rounded-full bg-slate-50 border-2 border-brand-primary/20">
                      <Award className="w-6 h-6 text-brand-primary" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-brand-text-muted">Độ mạnh dịch vụ:</span>
                        <span className={`text-sm font-extrabold ${qualityMetrics.score >= 80 ? "text-emerald-600" : "text-amber-500"}`}>
                          {qualityMetrics.score}/100
                        </span>
                      </div>
                      <p className="text-[10px] text-brand-text-light">
                        {qualityMetrics.advice.length === 0 ? "✨ Tuyệt vời! Profile của bạn đã chuẩn hóa." : `${qualityMetrics.advice.length} gợi ý cải thiện bên dưới.`}
                      </p>
                    </div>
                  </div>

                  {/* Tabs Toggle: Edit Draft vs Client Preview */}
                  <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      onClick={() => setActiveTab("edit")}
                      className={`flex items-center space-x-1 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activeTab === "edit"
                          ? "bg-white text-brand-primary shadow-sm"
                          : "text-brand-text-muted hover:text-brand-text-primary"
                      }`}
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Draft chỉnh sửa</span>
                    </button>
                    <button
                      onClick={() => setActiveTab("preview")}
                      className={`flex items-center space-x-1 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activeTab === "preview"
                          ? "bg-white text-brand-primary shadow-sm"
                          : "text-brand-text-muted hover:text-brand-text-primary"
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Client Preview</span>
                    </button>
                  </div>

                  {/* Save and Publish Action Buttons */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleSaveToProfile}
                      disabled={isSaving}
                      className={`flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                        saveSuccess
                          ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                          : "bg-white border-brand-border text-brand-text-primary hover:bg-slate-50"
                      }`}
                    >
                      {isSaving ? (
                        <span>Đang lưu...</span>
                      ) : saveSuccess ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Đã lưu vào Profile</span>
                        </>
                      ) : (
                        <span>Lưu vào Profile</span>
                      )}
                    </button>
                    <button
                      onClick={() => setShowPublishModal(true)}
                      className="bg-brand-primary hover:bg-brand-accent-purple text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all active:scale-95 shadow-sm"
                    >
                      Publish Service
                    </button>
                  </div>
                </div>

                {/* Score Advice Notification */}
                {activeTab === "edit" && qualityMetrics.advice.length > 0 && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 space-y-2">
                    <span className="font-bold flex items-center space-x-1.5">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span>Gợi ý tăng thêm điểm chất lượng:</span>
                    </span>
                    <ul className="list-disc pl-5 space-y-1 text-[11px] font-medium text-amber-700">
                      {qualityMetrics.advice.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Main Tab Renderings */}
                {activeTab === "edit" ? (
                  /* TAB 1: EDIT GENERATED SERVICE DRAFT */
                  <div className="space-y-6">
                    {/* Title & Description Edit Card */}
                    <div className="bg-white border border-brand-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="p-5 border-b border-brand-border bg-slate-50/50 flex items-center justify-between">
                        <span className="font-bold text-sm text-brand-text-primary">Tiêu đề & mô tả dịch vụ</span>
                        <button
                          onClick={() => handleCopy(`${result.suggestedTitle}\n\n${result.suggestedDescription}`, "all")}
                          className="flex items-center space-x-1.5 text-[11px] font-semibold text-brand-text-muted hover:text-brand-primary transition-all"
                        >
                          {copiedField === "all" ? (
                            <Check className="w-3.5 h-3.5 text-brand-cta" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedField === "all" ? "Đã copy!" : "Copy tất cả"}</span>
                        </button>
                      </div>

                      <div className="p-5 space-y-4 text-left">
                        {/* Title Input */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold text-brand-text-light uppercase tracking-wider">
                              Tiêu đề dịch vụ
                            </label>
                            <button
                              onClick={() => handleCopy(result.suggestedTitle, "title")}
                              className="text-[10px] text-brand-text-light hover:text-brand-primary transition-all"
                            >
                              {copiedField === "title" ? "✓ Copied" : "Copy"}
                            </button>
                          </div>
                          <input
                            type="text"
                            value={result.suggestedTitle}
                            onChange={(e) => handleUpdateField("suggestedTitle", e.target.value)}
                            className="w-full bg-white border border-brand-border rounded-xl px-4 py-2.5 text-xs font-bold text-brand-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                          />
                        </div>

                        {/* Description Textarea */}
                        <div className="space-y-1.5 border-t border-brand-border pt-4">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold text-brand-text-light uppercase tracking-wider">
                              Mô tả dịch vụ
                            </label>
                            <button
                              onClick={() => handleCopy(result.suggestedDescription, "desc")}
                              className="text-[10px] text-brand-text-light hover:text-brand-primary transition-all"
                            >
                              {copiedField === "desc" ? "✓ Copied" : "Copy"}
                            </button>
                          </div>
                          <textarea
                            value={result.suggestedDescription}
                            onChange={(e) => handleUpdateField("suggestedDescription", e.target.value)}
                            rows={8}
                            className="w-full bg-white border border-brand-border rounded-xl px-4 py-3 text-xs leading-relaxed text-brand-text-muted focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Packages Edit Card */}
                    <div className="bg-white border border-brand-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="p-5 border-b border-brand-border bg-slate-50/50">
                        <div className="flex items-center space-x-2">
                          <Package className="w-5 h-5 text-brand-primary" />
                          <span className="font-bold text-sm text-brand-text-primary">Bảng giá dịch vụ</span>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                          {result.packages.map((pkg, pIdx) => {
                            const colors = packageColors[pkg.name] || packageColors.Basic;
                            return (
                              <div
                                key={pkg.name}
                                className={`${colors.bg} border ${colors.border} ${colors.shadow} rounded-xl p-5 space-y-4 relative flex flex-col justify-between`}
                              >
                                <div className="space-y-3">
                                  {/* Badge & Name */}
                                  <div className="flex justify-between items-center">
                                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${colors.badge}`}>
                                      {pkg.name}
                                    </span>
                                  </div>

                                  {/* Package Title */}
                                  <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-brand-text-light uppercase">
                                      Tiêu đề gói
                                    </label>
                                    <input
                                      type="text"
                                      value={pkg.title}
                                      onChange={(e) => handleUpdatePackage(pIdx, "title", e.target.value)}
                                      className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-xs font-bold text-brand-text-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/30"
                                    />
                                  </div>

                                  {/* Package Description */}
                                  <div className="space-y-1">
                                    <label className="text-[9px] font-bold text-brand-text-light uppercase">
                                      Mô tả ngắn
                                    </label>
                                    <textarea
                                      value={pkg.description}
                                      onChange={(e) => handleUpdatePackage(pIdx, "description", e.target.value)}
                                      rows={2}
                                      className="w-full bg-white border border-brand-border rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed text-brand-text-muted focus:outline-none focus:ring-1 focus:ring-brand-primary/30 resize-none"
                                    />
                                  </div>

                                  {/* Price and Delivery */}
                                  <div className="grid grid-cols-2 gap-2 border-t border-brand-border/60 pt-3">
                                    <div className="space-y-1">
                                      <label className="text-[9px] font-bold text-brand-text-light uppercase">
                                        Giá (USD)
                                      </label>
                                      <input
                                        type="number"
                                        value={pkg.price}
                                        onChange={(e) => handleUpdatePackage(pIdx, "price", Math.max(0, Number(e.target.value)))}
                                        className="w-full bg-white border border-brand-border rounded-lg p-1.5 text-xs font-extrabold text-brand-text-primary focus:outline-none"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="text-[9px] font-bold text-brand-text-light uppercase">
                                        Giao hàng (ngày)
                                      </label>
                                      <input
                                        type="number"
                                        value={pkg.deliveryDays}
                                        onChange={(e) => handleUpdatePackage(pIdx, "deliveryDays", Math.max(0, Number(e.target.value)))}
                                        className="w-full bg-white border border-brand-border rounded-lg p-1.5 text-xs font-extrabold text-brand-text-primary focus:outline-none"
                                      />
                                    </div>
                                  </div>

                                  {/* Features list */}
                                  <div className="space-y-2 border-t border-brand-border/60 pt-3">
                                    <div className="flex justify-between items-center">
                                      <label className="text-[9px] font-bold text-brand-text-light uppercase">
                                        Tính năng đi kèm
                                      </label>
                                      <button
                                        onClick={() => handleAddPackageFeature(pIdx)}
                                        className="text-[9px] text-brand-primary font-bold hover:underline"
                                      >
                                        + Thêm
                                      </button>
                                    </div>
                                    <div className="space-y-1.5">
                                      {pkg.features.map((feature, fIdx) => (
                                        <div key={fIdx} className="flex items-center space-x-1">
                                          <input
                                            type="text"
                                            value={feature}
                                            onChange={(e) => handleUpdatePackageFeature(pIdx, fIdx, e.target.value)}
                                            className="flex-1 bg-white border border-brand-border rounded px-2 py-1 text-[10px] text-brand-text-muted focus:outline-none"
                                          />
                                          <button
                                            onClick={() => handleRemovePackageFeature(pIdx, fIdx)}
                                            className="text-slate-300 hover:text-red-500 transition-colors p-1"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* FAQs Edit Card */}
                    <div className="bg-white border border-brand-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="p-5 border-b border-brand-border bg-slate-50/50 flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <HelpCircle className="w-5 h-5 text-brand-primary" />
                          <span className="font-bold text-sm text-brand-text-primary">Câu hỏi thường gặp (FAQ)</span>
                        </div>
                        <button
                          onClick={handleAddFaq}
                          className="bg-brand-primary/10 text-brand-primary px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-brand-primary/20 transition-all flex items-center space-x-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thêm FAQ</span>
                        </button>
                      </div>

                      <div className="p-5 space-y-3 text-left">
                        {result.faqs.map((faq, fIdx) => (
                          <div key={fIdx} className="bg-slate-50 border border-brand-border rounded-xl p-4 space-y-2 relative">
                            <button
                              onClick={() => handleRemoveFaq(fIdx)}
                              className="absolute top-3 right-3 text-slate-300 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="space-y-1">
                              <label className="text-[9px] font-bold text-brand-text-light uppercase tracking-wider block">
                                Câu hỏi
                              </label>
                              <input
                                type="text"
                                value={faq.question}
                                onChange={(e) => handleUpdateFaq(fIdx, "question", e.target.value)}
                                className="w-11/12 bg-white border border-brand-border rounded-lg px-3 py-1.5 text-xs font-bold text-brand-text-primary focus:outline-none"
                              />
                            </div>

                            <div className="space-y-1 pt-1">
                              <label className="text-[9px] font-bold text-brand-text-light uppercase tracking-wider block">
                                Câu trả lời
                              </label>
                              <textarea
                                value={faq.answer}
                                onChange={(e) => handleUpdateFaq(fIdx, "answer", e.target.value)}
                                rows={2}
                                className="w-full bg-white border border-brand-border rounded-lg px-3 py-1.5 text-xs text-brand-text-muted focus:outline-none"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* TAB 2: CLIENT PREVIEW SIMULATOR (HIGH-FIDELITY VIEW) */
                  <div className="space-y-6 text-left">
                    {/* Simulated Expert Profile Card */}
                    <div className="bg-gradient-to-r from-indigo-50/50 via-white to-purple-50/30 border border-brand-border rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="flex items-center space-x-4">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center font-bold text-indigo-700 text-lg shadow-inner select-none uppercase">
                          EA
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-extrabold text-base text-brand-text-primary">Demo Expert</h4>
                            <span className="flex items-center text-[9px] font-bold text-amber-500 bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5">
                              <Star className="w-2.5 h-2.5 fill-current mr-0.5" />
                              4.8
                            </span>
                            <span className="text-[9px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 font-bold">
                              AVAILABLE
                            </span>
                          </div>
                          <h3 className="font-bold text-xs text-brand-primary mt-0.5">
                            {result.suggestedTitle}
                          </h3>
                          <div className="flex items-center space-x-3 text-[10px] text-brand-text-muted mt-2">
                            <span>⭐ Success Rate: <strong className="font-bold text-brand-primary">95%</strong></span>
                            <span>💼 <strong className="font-bold text-brand-primary">12</strong> Completed Projects</span>
                            <span>💵 Min Price: <strong className="font-bold text-brand-primary">${priceFrom} USD</strong></span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-brand-text-light uppercase tracking-wider block font-semibold">
                          Mức giá tối thiểu
                        </span>
                        <div className="flex items-baseline space-x-1.5 justify-end">
                          <span className="text-2xl font-extrabold text-brand-primary">${priceFrom}</span>
                          <span className="text-xs font-semibold text-brand-text-muted">USD</span>
                        </div>
                      </div>
                    </div>

                    {/* Service Description in Detail */}
                    <div className="bg-white border border-brand-border rounded-2xl p-6 shadow-sm space-y-3">
                      <h4 className="text-xs font-extrabold text-brand-text-primary uppercase tracking-wider">
                        Chi tiết dịch vụ
                      </h4>
                      <p className="text-xs leading-relaxed text-brand-text-muted whitespace-pre-wrap">
                        {result.suggestedDescription}
                      </p>
                    </div>

                    {/* Responsive Packages Comparison View */}
                    <div className="bg-white border border-brand-border rounded-2xl shadow-sm overflow-hidden">
                      <div className="p-5 border-b border-brand-border bg-slate-50/50">
                        <span className="font-bold text-sm text-brand-text-primary">Bảng so sánh gói dịch vụ</span>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {result.packages.map((pkg) => {
                          const colors = packageColors[pkg.name] || packageColors.Basic;
                          return (
                            <div
                              key={pkg.name}
                              className={`border ${colors.border} rounded-2xl p-5 space-y-4 relative flex flex-col justify-between shadow-sm bg-white hover:shadow-md transition-all`}
                            >
                              {pkg.name === "Standard" && (
                                <div className="absolute top-0 right-0 bg-brand-primary text-white text-[8px] font-bold px-2.5 py-1 rounded-bl-xl shadow-sm">
                                  POPULAR
                                </div>
                              )}
                              <div className="space-y-3">
                                <div>
                                  <span className={`text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${colors.badge}`}>
                                    {pkg.name}
                                  </span>
                                  <h4 className={`text-sm font-extrabold ${colors.accent} mt-2`}>
                                    {pkg.title}
                                  </h4>
                                </div>
                                <p className="text-[11px] text-brand-text-muted leading-relaxed">
                                  {pkg.description}
                                </p>
                              </div>

                              <div className="space-y-4 border-t border-slate-100 pt-4 mt-auto">
                                <div className="flex items-baseline space-x-1">
                                  <span className="text-2xl font-black text-brand-text-primary">
                                    ${pkg.price}
                                  </span>
                                  <span className="text-[10px] text-brand-text-light font-bold">USD</span>
                                </div>
                                <div className="flex items-center space-x-1.5 text-[11px] text-brand-text-muted">
                                  <Clock className="w-3.5 h-3.5 text-brand-primary" />
                                  <span>{pkg.deliveryDays} ngày bàn giao</span>
                                </div>

                                <ul className="space-y-2 border-t border-slate-100 pt-3">
                                  {pkg.features.map((feature, idx) => (
                                    <li key={idx} className="flex items-start space-x-2 text-[10px] text-brand-text-muted">
                                      <ChevronRight className="w-3.5 h-3.5 text-brand-cta flex-shrink-0 mt-0.5" />
                                      <span className="leading-tight">{feature}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* FAQs Accordion View */}
                    {result.faqs && result.faqs.length > 0 && (
                      <div className="bg-white border border-brand-border rounded-2xl shadow-sm overflow-hidden">
                        <div className="p-5 border-b border-brand-border bg-slate-50/50">
                          <span className="font-bold text-sm text-brand-text-primary">Câu hỏi thường gặp (FAQ)</span>
                        </div>
                        <div className="p-5 space-y-2.5">
                          {result.faqs.map((faq, index) => {
                            const isOpen = activeFaqIndex === index;
                            return (
                              <div
                                key={index}
                                className="bg-slate-50 border border-brand-border rounded-xl overflow-hidden transition-all"
                              >
                                <button
                                  onClick={() => setActiveFaqIndex(isOpen ? null : index)}
                                  className="w-full p-4 flex items-center justify-between text-left focus:outline-none hover:bg-slate-100/50 transition-colors"
                                >
                                  <span className="text-xs font-bold text-brand-text-primary flex items-start space-x-2">
                                    <span className="w-5 h-5 rounded-full bg-brand-primary/10 text-brand-primary text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">
                                      Q
                                    </span>
                                    <span>{faq.question}</span>
                                  </span>
                                  <ChevronRight
                                    className={`w-4 h-4 text-brand-text-light flex-shrink-0 transition-transform duration-200 ${
                                      isOpen ? "rotate-90" : ""
                                    }`}
                                  />
                                </button>
                                <AnimatePresence>
                                  {isOpen && (
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: "auto", opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.2 }}
                                    >
                                      <div className="p-4 border-t border-brand-border/60 text-[11px] leading-relaxed text-brand-text-muted pl-11 bg-white">
                                        {faq.answer}
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Fullscreen Celebration Modal for Publish Service */}
      <AnimatePresence>
        {showPublishModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md select-none overflow-y-auto">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-brand-border flex flex-col items-center text-center space-y-6 relative overflow-hidden"
            >
              {/* Confetti simulation elements */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: ["#4f46e5", "#818cf8", "#f59e0b", "#10b981", "#ec4899"][i % 5],
                      top: "20%",
                      left: "50%",
                    }}
                    animate={{
                      y: [0, Math.random() * 200 - 50],
                      x: [0, Math.random() * 200 - 100],
                      scale: [0, 1.2, 0],
                      rotate: [0, Math.random() * 360],
                    }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      delay: Math.random() * 0.5,
                      ease: "easeOut",
                    }}
                  />
                ))}
              </div>

              <div className="w-20 h-20 bg-emerald-50 border-2 border-emerald-100 rounded-full flex items-center justify-center text-emerald-500 shadow-lg relative z-10">
                <span className="absolute inset-0 rounded-full bg-emerald-500/15 animate-ping" />
                <CheckCircle2 className="w-12 h-12 relative z-10" />
              </div>

              <div className="space-y-2.5 relative z-10">
                <h3 className="text-xl font-extrabold text-brand-text-primary">
                  Dịch vụ đã xuất bản thành công!
                </h3>
                <p className="text-xs leading-relaxed text-brand-text-muted">
                  Gói dịch vụ <span className="font-bold text-brand-primary">"{result?.suggestedTitle}"</span> của bạn đã chính thức được hiển thị trên hệ thống Marketplace.
                </p>
                <div className="bg-slate-50 border border-brand-border rounded-xl p-3.5 text-[11px] font-semibold text-brand-text-muted text-left mt-2 space-y-1">
                  <div>🚀 Trạng thái: <span className="text-emerald-600 font-bold">LIVE (Hoạt động)</span></div>
                  <div>💼 Mức giá: <strong className="font-bold text-brand-primary">${priceFrom} USD - ${priceFrom * 4} USD</strong></div>
                  <div>⏳ Giao hàng: từ <strong className="font-bold text-brand-primary">{Math.max(1, Math.round(deliveryDays * 0.5))} ngày</strong></div>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowPublishModal(false);
                  handleSaveToProfile();
                }}
                className="w-full bg-gradient-to-r from-brand-primary to-brand-accent-purple hover:from-indigo-600 hover:to-indigo-500 text-white text-xs font-bold py-3 rounded-xl transition-all active:scale-95 shadow-md relative z-10"
              >
                Tuyệt vời, đóng lại
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
});

export default AiServiceGeneratorPanel;
