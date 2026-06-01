import React, { useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Paperclip, Smile, Star, Send, RotateCcw } from "lucide-react";
import type { ChatMessage, AiJobSuggestionViewModel } from "../types";
import { ClarifyingQuestionCard } from "./ClarifyingQuestionCard";

interface AiChatPanelProps {
  messages: ChatMessage[];
  inputValue: string;
  setInputValue: (val: string) => void;
  onSendMessage: (text: string) => void;
  onReset: () => void;
  isProcessing: boolean;
  width?: number;
  suggestion: AiJobSuggestionViewModel | null;
}

const defaultTransition = { duration: 0.22, ease: "easeOut" as const };

const getUserBubbleVariants = (shouldReduceMotion: boolean) => ({
  initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.98 },
  animate: shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, transition: { duration: 0.15 } }
});

const getAssistantBubbleVariants = (shouldReduceMotion: boolean) => ({
  initial: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -24, scale: 0.98 },
  animate: shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, transition: { duration: 0.15 } }
});

const ChatBubble: React.FC<{
  msg: ChatMessage;
  animate: boolean;
  shouldReduceMotion: boolean;
}> = React.memo(({ msg, animate, shouldReduceMotion }) => {
  const isUser = msg.role === "user";
  const isSystem = msg.role === "system";

  if (isSystem) {
    const isQuestionContext = msg.content.startsWith("📋");
    const systemContent = (
      <div className="flex justify-center px-2 w-full">
        {isQuestionContext ? (
          <div className="w-full max-w-[92%] rounded-xl overflow-hidden shadow-md border border-indigo-200/80">
            {/* Header bar */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-3.5 py-1.5 flex items-center gap-2">
              <span className="text-white text-[10px] font-bold tracking-wide uppercase">💬 Câu hỏi cần trả lời</span>
            </div>
            {/* Body */}
            <div className="bg-gradient-to-b from-indigo-50/80 to-white px-4 py-3">
              <p className="text-xs text-brand-text-primary leading-relaxed whitespace-pre-line" dangerouslySetInnerHTML={{
                __html: msg.content
                  .replace(/^📋\s*/, "")
                  .replace(/\*\*(.*?)\*\*/g, '<strong class="text-indigo-600 font-bold">$1</strong>')
              }} />
            </div>
            {/* Footer hint */}
            <div className="bg-indigo-50/50 border-t border-indigo-100 px-3.5 py-1.5 flex items-center justify-end gap-1">
              <span className="text-[9px] text-indigo-400 font-medium">Trả lời bên dưới</span>
              <svg className="w-3 h-3 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 border border-brand-border rounded-full px-3 py-1 text-[10px] font-medium text-brand-text-muted inline-flex items-center gap-1.5 shadow-sm">
            <span>{msg.content}</span>
          </div>
        )}
      </div>
    );

    if (animate) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex justify-center px-2"
        >
          {systemContent}
        </motion.div>
      );
    }
    return <div className="flex justify-center px-2">{systemContent}</div>;
  }

  const bubbleContent = (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"} items-start gap-2.5`}>
      {/* Avatar for assistant */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-brand-primary flex items-center justify-center text-white flex-shrink-0 text-xs shadow-sm mt-1">
          🤖
        </div>
      )}
      
      <div className="flex flex-col max-w-[78%]">
        <span className={`text-[10px] font-bold text-slate-400 mb-0.5 ${isUser ? "text-right" : "text-left"}`}>
          {isUser ? "You" : "AI Assistant"}
        </span>
        
        <div
          className={`rounded-xl p-3 text-xs leading-relaxed border shadow-sm ${
            isUser
              ? "bg-[#EEF1FE] border-[#C5D0FC] text-brand-text-primary"
              : "bg-[#FBFBFC] border-brand-border text-brand-text-muted"
          }`}
        >
          <p className="whitespace-pre-line" dangerouslySetInnerHTML={{
            __html: msg.content
              .replace(/\*\*(.*?)\*\*/g, '<strong class="text-brand-text-primary">$1</strong>')
          }} />

          {/* V4 refined updated badge */}
          {msg.isUpdateBadge && (
            <div className="mt-2 flex">
              <span className="inline-flex items-center bg-[#E7E6FD] text-brand-accent-purple text-[10px] font-semibold px-2 py-0.5 rounded border border-[#C9C5F9]">
                ✨ Đã cập nhật form
              </span>
            </div>
          )}
          
          <span className="block text-[9px] text-right text-brand-text-light mt-1.5 leading-none">
            {msg.createdAt} {isUser && " ✓✓"}
          </span>
        </div>
      </div>
    </div>
  );

  if (animate) {
    return (
      <motion.div
        variants={isUser ? getUserBubbleVariants(shouldReduceMotion) : getAssistantBubbleVariants(shouldReduceMotion)}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={defaultTransition}
        className="w-full animate-bubble"
      >
        {bubbleContent}
      </motion.div>
    );
  }
  return <div className="w-full">{bubbleContent}</div>;
});

export const AiChatPanel: React.FC<AiChatPanelProps> = React.memo(({
  messages,
  inputValue,
  setInputValue,
  onSendMessage,
  onReset,
  isProcessing,
  width = 384,
  suggestion
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Closed state for the clarifying question card
  const [isCardClosed, setIsCardClosed] = React.useState(false);
  const prevSuggestionIdRef = useRef<string | null>(null);

  // Automatically reopen question card when suggestion switches
  useEffect(() => {
    const currentId = suggestion?.id || null;
    if (currentId !== prevSuggestionIdRef.current) {
      setIsCardClosed(false);
      prevSuggestionIdRef.current = currentId;
    }
  }, [suggestion]);

  const unansweredIndex = suggestion?.clarifyingQuestions?.findIndex(
    (_, idx) => !(suggestion.clarifyingAnswers && suggestion.clarifyingAnswers[idx])
  );
  const hasUnanswered = unansweredIndex !== undefined && unansweredIndex !== -1;
  const showCard = suggestion && hasUnanswered && !isCardClosed && !isProcessing;

  // Localised state for text input to prevent full-page renders on every keystroke
  const [localValue, setLocalValue] = React.useState(inputValue);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isProcessing]);

  // Focus and select placeholder in textarea when prompt changes
  useEffect(() => {
    setLocalValue(inputValue);
    if (inputValue && textareaRef.current) {
      textareaRef.current.focus();
      const placeholderStart = inputValue.indexOf("[");
      const placeholderEnd = inputValue.indexOf("]");
      if (placeholderStart !== -1 && placeholderEnd !== -1 && placeholderEnd > placeholderStart) {
        setTimeout(() => {
          textareaRef.current?.setSelectionRange(placeholderStart, placeholderEnd + 1);
        }, 0);
      }
    }
  }, [inputValue]);

  const handleSend = () => {
    if (!localValue.trim() || isProcessing) return;
    onSendMessage(localValue.trim());
    setLocalValue("");
    setInputValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickActions = [
    { label: "Giảm budget", query: "Giảm budget" },
    { label: "Mở rộng scope", query: "Mở rộng scope" },
    { label: "Thêm website", query: "Thêm website" },
    { label: "Thêm ngôn ngữ", query: "Thêm ngôn ngữ" },
    { label: "Thay đổi timeline", query: "Thay đổi timeline" }
  ];

  const typingDotVariants = {
    animate: (i: number) => ({
      scale: shouldReduceMotion ? 1 : [1, 1.25, 1],
      opacity: [0.4, 1, 0.4],
      transition: {
        duration: 0.8,
        repeat: Infinity,
        repeatType: "loop" as const,
        delay: i * 0.15
      }
    })
  };

  return (
    <div 
      style={{ width }}
      className="flex flex-col bg-white h-[calc(100vh-4rem)] relative select-none flex-shrink-0"
    >
      {/* Chat Panel Header */}
      <div className="p-4 border-b border-brand-border flex items-center justify-between">
        <div>
          <h2 className="font-bold text-base text-brand-text-primary">AI Job Assistant</h2>
          <p className="text-[11px] text-brand-text-muted mt-0.5 leading-tight">
            Your copilot for creating the perfect job post.
          </p>
        </div>
        <button
          onClick={onReset}
          className="flex items-center space-x-1 border border-brand-border rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-text-muted hover:text-brand-text-primary hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ contain: "content" }}>
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-4">
            <motion.div
              animate={shouldReduceMotion ? {} : { y: [-3, 3, -3] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-brand-primary mb-3"
            >
              <SparklesIcon className="w-6 h-6" />
            </motion.div>
            <h3 className="font-semibold text-sm text-brand-text-primary">✨ Start with an idea</h3>
            <p className="text-xs text-brand-text-muted mt-1 max-w-[220px]">
              Tell AI what you want to build. AI will prepare a structured job draft.
            </p>
            <div className="mt-4 bg-slate-50 border border-brand-border rounded-lg p-3 text-left w-full max-w-[260px] text-xs">
              <span className="font-semibold text-brand-text-primary block mb-1">Example:</span>
              <button
                onClick={() => onSendMessage("Tôi muốn làm chatbot AI cho shop mỹ phẩm.")}
                className="text-brand-primary hover:underline text-left italic block"
              >
                "Tôi muốn làm chatbot AI cho shop mỹ phẩm."
              </button>
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {(() => {
            const lastThreeIds = messages.slice(-3).map((m) => m.id);
            return messages.map((msg) => (
              <ChatBubble
                key={msg.id}
                msg={msg}
                animate={lastThreeIds.includes(msg.id)}
                shouldReduceMotion={shouldReduceMotion ?? false}
              />
            ));
          })()}
        </AnimatePresence>

        {/* Typing indicator */}
        {isProcessing && (
          <div className="flex justify-start items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-brand-primary flex items-center justify-center text-white flex-shrink-0 text-xs shadow-sm mt-1">
              🤖
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 mb-0.5">AI Assistant</span>
              <div className="bg-[#FBFBFC] border border-brand-border rounded-xl p-3 flex space-x-1 items-center h-8">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    custom={i}
                    variants={typingDotVariants}
                    animate="animate"
                    className="w-1.5 h-1.5 bg-brand-text-light rounded-full"
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {showCard && (
        <div className="px-3 pb-2 z-20">
          <ClarifyingQuestionCard
            questions={suggestion?.clarifyingQuestions || []}
            answers={suggestion?.clarifyingAnswers || []}
            onAnswerQuestion={(idx, val) => {
              onSendMessage(`trả lời câu hỏi ${idx + 1}: ${val}`);
            }}
            onSkip={(idx) => {
              onSendMessage(`trả lời câu hỏi ${idx + 1}: Bỏ qua (Skip)`);
            }}
            onClose={() => setIsCardClosed(true)}
          />
        </div>
      )}

      {/* Bottom control input area */}
      <div className="p-3 border-t border-brand-border bg-slate-50 flex flex-col gap-2">
        {hasUnanswered && isCardClosed && (
          <div className="flex items-center justify-between bg-indigo-50/50 border border-indigo-100/60 rounded-xl px-3 py-2 mb-1 shadow-sm">
            <span className="text-[10px] text-brand-text-muted font-medium flex items-center gap-1">
              💡 Bạn có {suggestion?.clarifyingQuestions?.filter((_, idx) => !suggestion?.clarifyingAnswers?.[idx]).length} câu hỏi làm rõ chưa trả lời.
            </span>
            <button
              onClick={() => setIsCardClosed(false)}
              className="text-[10px] text-brand-primary font-bold hover:underline cursor-pointer"
            >
              Mở lại bảng câu hỏi
            </button>
          </div>
        )}
        {/* Quick action chips */}
        {messages.length > 0 && (
          <div className="flex flex-col gap-1.5 select-none">
            <span className="text-[10px] font-bold text-brand-text-light">Gợi ý nhanh</span>
            <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  disabled={isProcessing}
                  onClick={() => onSendMessage(action.query)}
                  className="bg-white hover:bg-indigo-50 border border-brand-border hover:border-brand-primary text-brand-primary text-[10px] font-bold px-2.5 py-1 rounded-full transition-all active:scale-95 shadow-sm disabled:opacity-50 disabled:scale-100 disabled:pointer-events-none"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Text Input Block */}
        <div className="relative border border-brand-border rounded-xl bg-white shadow-sm overflow-hidden focus-within:border-brand-primary focus-within:ring-1 focus-within:ring-brand-primary transition-all">
          <textarea
            ref={textareaRef}
            disabled={isProcessing}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Nhập yêu cầu của bạn..."
            className="w-full text-xs text-brand-text-primary placeholder-brand-text-light p-3 pb-11 bg-transparent resize-none border-none outline-none focus:ring-0 max-h-24 min-h-[5rem]"
          />
          
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
            <div className="flex space-x-2.5 text-brand-text-light">
              <button className="hover:text-brand-text-muted transition-colors cursor-pointer"><Paperclip className="w-4 h-4" /></button>
              <button className="hover:text-brand-text-muted transition-colors cursor-pointer"><Smile className="w-4 h-4" /></button>
              <button className="hover:text-brand-text-muted transition-colors cursor-pointer"><Star className="w-4 h-4" /></button>
            </div>
            
            <button
              onClick={handleSend}
              disabled={!localValue.trim() || isProcessing}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                localValue.trim() && !isProcessing
                  ? "bg-brand-primary hover:bg-brand-accent-purple text-white hover:scale-105 active:scale-95 shadow-sm"
                  : "bg-slate-100 text-brand-text-light cursor-not-allowed"
              }`}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        
        <p className="text-[9px] text-brand-text-light text-center leading-normal">
          AI Assistant có thể mắc lỗi. Vui lòng kiểm tra thông tin quan trọng.
        </p>
      </div>
    </div>
  );
});

// Simple Sparkles SVG
const SparklesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);
