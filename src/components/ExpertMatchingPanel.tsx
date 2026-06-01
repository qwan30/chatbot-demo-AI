import { useEffect, useState, memo } from "react";
import { motion } from "motion/react";
import { 
  UserCheck, 
  Star, 
  Briefcase, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  ChevronRight
} from "lucide-react";

export interface RecommendationResult {
  id: string;
  jobId: string;
  expertId: string;
  expertName: string;
  expertTitle: string;
  expertRating: number;
  completedProjects: number;
  totalScore: number;
  explanation: string;
}

interface ExpertMatchingPanelProps {
  jobId: string;
  onInviteSuccess?: (expertName: string) => void;
  onSelectExpertForDetail?: (expert: RecommendationResult) => void;
}

export const ExpertMatchingPanel = memo(function ExpertMatchingPanel({ 
  jobId, 
  onInviteSuccess, 
  onSelectExpertForDetail 
}: ExpertMatchingPanelProps) {
  const [recommendations, setRecommendations] = useState<RecommendationResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecommendations = async (isGenerate = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const apiBase = import.meta.env.VITE_API_URL || "";
      const url = isGenerate 
        ? `${apiBase}/api/v1/jobs/${jobId}/recommendations/generate`
        : `${apiBase}/api/v1/jobs/${jobId}/recommendations`;
        
      const response = await fetch(url, {
        method: isGenerate ? "POST" : "GET",
      });

      if (!response.ok) {
        throw new Error(isGenerate ? "Không thể khởi tạo danh sách đề xuất" : "Không thể lấy danh sách đề xuất");
      }

      const resData = await response.json();
      if (resData.success) {
        setRecommendations(resData.data);
      } else {
        throw new Error(resData.error?.message || "Đã xảy ra lỗi");
      }
    } catch (err: any) {
      console.error(err);
      // If GET failed, try to generate it instead
      if (!isGenerate) {
        console.log("Failed to get recommendations. Attempting to generate instead...");
        fetchRecommendations(true);
      } else {
        setError(err.message || "Không thể kết nối đến máy chủ");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (jobId) {
      fetchRecommendations(false);
    }
  }, [jobId]);

  // Color helper based on matching score
  const getScoreColorClass = (score: number) => {
    if (score >= 80) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (score >= 60) return "text-amber-600 bg-amber-50 border-amber-200";
    return "text-slate-500 bg-slate-50 border-slate-200";
  };

  const getScoreProgressColor = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 60) return "bg-amber-500";
    return "bg-slate-400";
  };

  // Helper to extract keywords like RAG, OpenAI, Python and highlight them
  const highlightExplanation = (text: string) => {
    if (!text) return "";
    // Match categories like (kỹ năng 1, kỹ năng 2)
    const parts = text.split(/(\([^)]+\))/g);
    return parts.map((part, index) => {
      if (part.startsWith("(") && part.endsWith(")")) {
        return (
          <span key={index} className="font-semibold text-brand-primary">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 },
  };

  return (
    <div className="bg-white rounded-2xl border border-brand-border overflow-hidden flex flex-col h-full max-h-[650px]">
      {/* Panel Header */}
      <div className="px-5 py-4 border-b border-brand-border bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-brand-text-primary flex items-center gap-1.5">
              💡 Đề xuất Expert Phù hợp
              <span className="text-[10px] bg-brand-primary/10 text-brand-primary px-2 py-0.5 rounded-full font-medium">
                AI Matching
              </span>
            </h4>
            <p className="text-[11px] text-brand-text-muted">
              Đề xuất dựa trên kỹ năng, ngân sách, rating và trạng thái của ứng viên.
            </p>
          </div>
        </div>

        <button
          onClick={() => fetchRecommendations(true)}
          disabled={isLoading}
          className="p-1.5 text-brand-text-light hover:text-brand-primary rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          title="Tự động tính toán lại"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Panel Body / Recommendation List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[200px] bg-slate-50/30">
        {isLoading ? (
          // Loading Skeleton
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white p-4 rounded-xl border border-brand-border animate-pulse space-y-3">
                <div className="flex justify-between items-start">
                  <div className="flex space-x-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200" />
                    <div className="space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-28" />
                      <div className="h-3 bg-slate-200 rounded w-44" />
                    </div>
                  </div>
                  <div className="w-12 h-6 bg-slate-200 rounded-full" />
                </div>
                <div className="h-10 bg-slate-100 rounded w-full" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4 space-y-2">
            <AlertCircle className="w-8 h-8 text-red-500" />
            <p className="text-xs font-semibold text-brand-text-primary">Không thể tải đề xuất</p>
            <p className="text-[11px] text-brand-text-muted max-w-[280px]">{error}</p>
            <button
              onClick={() => fetchRecommendations(true)}
              className="mt-2 text-xs font-bold text-brand-primary hover:underline flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Thử lại
            </button>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-4 space-y-2">
            <UserCheck className="w-8 h-8 text-slate-300" />
            <p className="text-xs font-semibold text-brand-text-primary">Không tìm thấy Expert nào phù hợp</p>
            <p className="text-[11px] text-brand-text-muted max-w-[280px]">
              Hãy kiểm tra lại danh sách kỹ năng yêu cầu trong Job Post của bạn.
            </p>
          </div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {recommendations.map((rec) => (
              <motion.div
                key={rec.id}
                variants={itemVariants}
                className="bg-white p-4 rounded-xl border border-brand-border hover:shadow-md transition-all duration-200 flex flex-col space-y-3 relative group"
              >
                {/* Score badge at top right */}
                <div className="flex justify-between items-start">
                  <div className="flex space-x-3">
                    {/* Fake avatar with expert initials */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-primary to-brand-secondary flex items-center justify-center text-white text-xs font-bold shadow-sm">
                      {rec.expertName.split(" ").slice(-2).map(n => n[0]).join("")}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-brand-text-primary group-hover:text-brand-primary transition-colors">
                        {rec.expertName}
                      </h5>
                      <p className="text-[11px] text-brand-text-muted font-medium">
                        {rec.expertTitle}
                      </p>
                      
                      {/* Expert Rating and Projects count */}
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="flex items-center text-[10px] font-bold text-amber-500 bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5">
                          <Star className="w-3 h-3 fill-current mr-0.5" />
                          {rec.expertRating.toFixed(1)}
                        </span>
                        <span className="flex items-center text-[10px] text-slate-500 font-medium">
                          <Briefcase className="w-3 h-3 text-slate-400 mr-0.5" />
                          {rec.completedProjects} dự án
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Radial progress score display */}
                  <div className={`text-[10px] font-extrabold border rounded-full px-2 py-0.5 flex items-center gap-1 ${getScoreColorClass(rec.totalScore)}`}>
                    <span>Match:</span>
                    <span>{rec.totalScore}%</span>
                  </div>
                </div>

                {/* Score Progress Bar */}
                <div className="w-full bg-slate-100 rounded-full h-1">
                  <div 
                    className={`h-1 rounded-full ${getScoreProgressColor(rec.totalScore)}`} 
                    style={{ width: `${rec.totalScore}%` }}
                  />
                </div>

                {/* Explanation text */}
                <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100/50">
                  <p className="text-[11px] leading-relaxed text-brand-text-muted font-medium">
                    {highlightExplanation(rec.explanation)}
                  </p>
                </div>

                {/* CTA actions */}
                <div className="flex justify-between items-center pt-1 gap-2">
                  <span className="text-[10px] text-brand-text-light flex items-center gap-1 min-w-0 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate">Xác thực</span>
                  </span>
                  
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => onSelectExpertForDetail?.(rec)}
                      className="bg-white hover:bg-slate-50 border border-brand-border text-brand-text-muted text-[10px] font-extrabold rounded-lg px-2.5 py-1.5 flex items-center gap-1 active:scale-95 transition-all"
                    >
                      <span>Chi tiết</span>
                    </button>
                    <button
                      onClick={() => {
                        if (onInviteSuccess) {
                          onInviteSuccess(rec.expertName);
                        } else {
                          alert(`Gửi lời mời thành công đến Expert: ${rec.expertName}`);
                        }
                      }}
                      className="bg-brand-primary hover:bg-brand-accent-purple text-white text-[10px] font-extrabold rounded-lg px-2.5 py-1.5 flex items-center gap-1 shadow-sm active:scale-95 transition-all"
                    >
                      <span>Mời nhận việc</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
      
      {/* Panel Footer */}
      <div className="px-5 py-3 border-t border-brand-border bg-slate-50/20 text-center">
        <p className="text-[10px] text-brand-text-light font-medium">
          Dựa trên thuật toán AI so khớp hồ sơ chuyên môn với đặc tả yêu cầu công việc.
        </p>
      </div>
    </div>
  );
});

export default ExpertMatchingPanel;
