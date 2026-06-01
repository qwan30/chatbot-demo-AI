import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, X, ArrowRight, Send } from "lucide-react";
import type { ClarifyingQuestion } from "../types";

interface ClarifyingQuestionCardProps {
  questions: (string | ClarifyingQuestion)[];
  answers: string[];
  onAnswerQuestion: (questionIndex: number, answerValue: string) => void;
  onSkip: (questionIndex: number) => void;
  onClose: () => void;
}

export const ClarifyingQuestionCard: React.FC<ClarifyingQuestionCardProps> = ({
  questions,
  answers,
  onAnswerQuestion,
  onSkip,
  onClose
}) => {
  // Safe-guard and normalize questions: if any question is a plain string, dynamically generate options!
  const normalizedQuestions = React.useMemo(() => {
    return questions.map((q) => {
      if (typeof q === "string") {
        const text = q.toLowerCase();
        let optionsList: { value: string; label: string }[] = [];
        
        if (
          text.includes("nền tảng") ||
          text.includes("shopify") ||
          text.includes("woocommerce") ||
          text.includes("e-commerce") ||
          text.includes("website")
        ) {
          optionsList = [
            { value: "Chưa có website (Muốn làm độc lập)", label: "Chưa có website (Muốn làm độc lập)" },
            { value: "Có website Shopify", label: "Có website Shopify" },
            { value: "Có website WooCommerce", label: "Có website WooCommerce" },
            { value: "Có website WordPress / Custom", label: "Có website WordPress / Custom" }
          ];
        } else if (
          text.includes("ngôn ngữ") ||
          text.includes("tiếng") ||
          text.includes("language")
        ) {
          optionsList = [
            { value: "Chỉ Tiếng Việt", label: "Chỉ Tiếng Việt" },
            { value: "Cả Tiếng Việt và Tiếng Anh", label: "Cả Tiếng Việt và Tiếng Anh" },
            { value: "Đa ngôn ngữ (Nhiều hơn 2 thứ tiếng)", label: "Đa ngôn ngữ (Nhiều hơn 2 thứ tiếng)" }
          ];
        } else if (
          text.includes("crm") ||
          text.includes("sapo") ||
          text.includes("haravan") ||
          text.includes("tích hợp")
        ) {
          optionsList = [
            { value: "Không cần tích hợp, chỉ chat tư vấn", label: "Không cần tích hợp, chỉ chat tư vấn" },
            { value: "Tích hợp CRM Haravan/Sapo để lấy đơn hàng", label: "Tích hợp CRM Haravan/Sapo để lấy đơn hàng" },
            { value: "Tích hợp Google Sheets để lưu thông tin khách hàng", label: "Tích hợp Google Sheets để lưu thông tin khách hàng" },
            { value: "Tích hợp hệ thống quản lý kho riêng", label: "Tích hợp hệ thống quản lý kho riêng" }
          ];
        } else if (
          text.includes("dữ liệu") ||
          text.includes("sản phẩm") ||
          text.includes("được tổ chức") ||
          text.includes("có sẵn")
        ) {
          optionsList = [
            { value: "Đã có sẵn danh sách sản phẩm (Excel/CSV)", label: "Đã có sẵn danh sách sản phẩm (Excel/CSV)" },
            { value: "Có sản phẩm trên website cũ (Cần crawl/sync)", label: "Có sản phẩm trên website cũ (Cần crawl/sync)" },
            { value: "Chưa có dữ liệu (Sẽ nhập thủ công từng sản phẩm)", label: "Chưa có dữ liệu (Sẽ nhập thủ công từng sản phẩm)" },
            { value: "Chưa có sản phẩm, cần dữ liệu mẫu", label: "Chưa có sản phẩm, cần dữ liệu mẫu" }
          ];
        } else if (
          text.includes("công nghệ") ||
          text.includes("stack") ||
          text.includes("framework")
        ) {
          optionsList = [
            { value: "React / Node.js / TypeScript (Phổ biến)", label: "React / Node.js / TypeScript (Phổ biến)" },
            { value: "Python / Django / FastAPI (Cho AI/Data)", label: "Python / Django / FastAPI (Cho AI/Data)" },
            { value: "PHP / Laravel / WordPress (Tiết kiệm)", label: "PHP / Laravel / WordPress (Tiết kiệm)" },
            { value: "Không yêu cầu công nghệ (Tùy chọn của dev)", label: "Không yêu cầu công nghệ (Tùy chọn của dev)" }
          ];
        } else {
          optionsList = [
            { value: "Có, đã sẵn sàng triển khai", label: "Có, đã sẵn sàng triển khai" },
            { value: "Chưa có (Cần developer tư vấn hỗ trợ)", label: "Chưa có (Cần developer tư vấn hỗ trợ)" },
            { value: "Không yêu cầu phần này", label: "Không yêu cầu phần này" },
            { value: "Sẽ làm rõ sau trong quá trình phát triển", label: "Sẽ làm rõ sau trong quá trình phát triển" }
          ];
        }
        
        return {
          question: q,
          options: optionsList
        };
      }
      
      const questionObj = q as ClarifyingQuestion;
      if (!questionObj.options || questionObj.options.length === 0) {
        return {
          ...questionObj,
          options: [
            { value: "Có, đã sẵn sàng triển khai", label: "Có, đã sẵn sàng triển khai" },
            { value: "Chưa có (Cần developer tư vấn hỗ trợ)", label: "Chưa có (Cần developer tư vấn hỗ trợ)" },
            { value: "Không yêu cầu phần này", label: "Không yêu cầu phần này" },
            { value: "Sẽ làm rõ sau trong quá trình phát triển", label: "Sẽ làm rõ sau trong quá trình phát triển" }
          ]
        };
      }
      return questionObj;
    });
  }, [questions]);

  const firstUnanswered = normalizedQuestions.findIndex((_, idx) => !answers[idx]);
  const [currentIndex, setCurrentIndex] = useState(firstUnanswered !== -1 ? firstUnanswered : 0);
  const [writeIn, setWriteIn] = useState("");

  // Sync to first unanswered question if list or answers update
  useEffect(() => {
    const nextUnanswered = normalizedQuestions.findIndex((_, idx) => !answers[idx]);
    if (nextUnanswered !== -1) {
      setCurrentIndex(nextUnanswered);
    }
  }, [normalizedQuestions, answers]);

  if (normalizedQuestions.length === 0) return null;

  const currentQ = normalizedQuestions[currentIndex];
  if (!currentQ) return null;

  const questionText = currentQ.question;
  const options = currentQ.options || [];

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setWriteIn("");
    }
  };

  const handleNext = () => {
    if (currentIndex < normalizedQuestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setWriteIn("");
    }
  };

  const handleSubmitCustom = () => {
    if (!writeIn.trim()) return;
    onAnswerQuestion(currentIndex, writeIn.trim());
    setWriteIn("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.98 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="bg-white border-2 border-brand-primary rounded-2xl p-4 flex flex-col gap-3 shadow-lg relative overflow-hidden select-none"
    >
      {/* Top Header bar */}
      <div className="flex items-center justify-between pb-1">
        <span className="text-[10px] font-bold text-brand-primary tracking-wider uppercase flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse"></span>
          Câu hỏi làm rõ từ AI
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-text-light">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="hover:text-brand-text-muted disabled:opacity-20 disabled:pointer-events-none transition-colors p-0.5 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] tracking-wide font-bold tabular-nums">
              {currentIndex + 1} / {normalizedQuestions.length}
            </span>
            <button
              onClick={handleNext}
              disabled={currentIndex === normalizedQuestions.length - 1}
              className="hover:text-brand-text-muted disabled:opacity-20 disabled:pointer-events-none transition-colors p-0.5 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={onClose}
            className="text-brand-text-light hover:text-brand-text-muted transition-colors p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Question Title */}
      <h3 className="text-xs font-bold text-brand-text-primary leading-relaxed pr-6">
        {questionText}
      </h3>

      {/* Options List */}
      {options.length > 0 && (
        <div className="flex flex-col gap-1.5 mt-1 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin">
          {options.map((opt, oIdx) => (
            <button
              key={oIdx}
              onClick={() => onAnswerQuestion(currentIndex, opt.value)}
              className="group flex items-center justify-between bg-[#FBFBFC] hover:bg-[#EEF1FE]/40 border border-brand-border hover:border-brand-primary/65 text-left px-3 py-2 rounded-xl transition-all duration-150 active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 flex items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-brand-text-muted group-hover:text-white group-hover:bg-brand-primary transition-all">
                  {oIdx + 1}
                </span>
                <span className="text-xs text-brand-text-muted group-hover:text-brand-text-primary font-medium transition-colors">
                  {opt.label}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-brand-text-light opacity-0 group-hover:opacity-100 group-hover:text-brand-primary transition-all translate-x-[-4px] group-hover:translate-x-0" />
            </button>
          ))}
        </div>
      )}

      {/* Custom Text Write-in input and Skip block */}
      <div className="flex items-center gap-2 border-t border-brand-border pt-3 mt-1">
        <div className="relative flex-1">
          <input
            type="text"
            value={writeIn}
            onChange={(e) => setWriteIn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && writeIn.trim()) {
                handleSubmitCustom();
              }
            }}
            placeholder="Khác (vui lòng mô tả)..."
            className="w-full bg-white border border-brand-border text-xs px-3 py-2 rounded-xl text-brand-text-primary placeholder-slate-400 outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/20 transition-all shadow-inner pr-10"
          />
          {writeIn.trim() && (
            <button
              onClick={handleSubmitCustom}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg bg-brand-primary text-white flex items-center justify-center hover:bg-brand-accent-purple transition-colors active:scale-90 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          onClick={() => onSkip(currentIndex)}
          className="bg-slate-100 hover:bg-slate-200 text-brand-text-muted hover:text-brand-text-primary font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
        >
          Skip
        </button>
      </div>
    </motion.div>
  );
};
