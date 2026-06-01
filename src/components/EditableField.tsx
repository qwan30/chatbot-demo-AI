import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, Pencil } from "lucide-react";

interface EditableFieldProps {
  label: string;
  value: string | number | null;
  onChange: (value: string | number) => void;
  type?: "text" | "textarea" | "number" | "select";
  options?: { label: string; value: string }[];
  placeholder?: string;
  suffix?: string;
  prefix?: string;
  isHighlighted?: boolean;
  isAiGenerated?: boolean;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
  minRows?: number;
}

export const EditableField: React.FC<EditableFieldProps> = React.memo(({
  label,
  value,
  onChange,
  type = "text",
  options,
  placeholder = "Click to edit...",
  suffix,
  prefix,
  isHighlighted = false,
  isAiGenerated = false,
  disabled = false,
  className = "",
  labelClassName = "",
  valueClassName = "",
  minRows = 2,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value ?? "");
  const [justSaved, setJustSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(null);

  // Sync external value changes
  useEffect(() => {
    if (!isEditing) {
      setLocalValue(value ?? "");
    }
  }, [value, isEditing]);

  // Auto-focus when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      if (inputRef.current instanceof HTMLInputElement || inputRef.current instanceof HTMLTextAreaElement) {
        inputRef.current.select();
      }
    }
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    const finalValue = type === "number" ? Number(localValue) || 0 : localValue;
    if (finalValue !== value) {
      onChange(finalValue);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1200);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && type !== "textarea") {
      e.preventDefault();
      handleSave();
    }
    if (e.key === "Escape") {
      setLocalValue(value ?? "");
      setIsEditing(false);
    }
  };

  const handleStartEdit = () => {
    if (disabled) return;
    setIsEditing(true);
  };

  const displayValue = value !== null && value !== undefined && value !== "" 
    ? `${prefix || ""}${value}${suffix || ""}` 
    : placeholder;

  const isPlaceholder = value === null || value === undefined || value === "";

  return (
    <div className={`group relative ${className}`}>
      {/* Label */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className={`text-[10px] font-semibold text-brand-text-light uppercase tracking-wider ${labelClassName}`}>
          {label}
        </span>
        {isAiGenerated && !isEditing && (
          <span className="text-[8px] bg-indigo-50 text-brand-primary font-bold px-1.5 py-0.5 rounded border border-indigo-200 leading-none">
            AI
          </span>
        )}
      </div>

      {/* Display / Edit mode */}
      <AnimatePresence mode="wait">
        {isEditing ? (
          <motion.div
            key="edit"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="relative"
          >
            {type === "textarea" ? (
              <textarea
                ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                value={String(localValue)}
                onChange={(e) => setLocalValue(e.target.value)}
                onBlur={handleSave}
                onKeyDown={handleKeyDown}
                rows={minRows}
                className="w-full text-xs text-brand-text-primary bg-white border-2 border-brand-primary rounded-lg px-3 py-2 outline-none resize-y shadow-sm ring-2 ring-brand-primary/20 transition-all"
                placeholder={placeholder}
              />
            ) : type === "select" && options ? (
              <select
                ref={inputRef as React.RefObject<HTMLSelectElement>}
                value={String(localValue)}
                onChange={(e) => {
                  setLocalValue(e.target.value);
                  onChange(e.target.value);
                  setIsEditing(false);
                  setJustSaved(true);
                  setTimeout(() => setJustSaved(false), 1200);
                }}
                onBlur={handleSave}
                className="w-full text-xs text-brand-text-primary bg-white border-2 border-brand-primary rounded-lg px-3 py-2 outline-none shadow-sm ring-2 ring-brand-primary/20 transition-all"
              >
                {options.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            ) : (
              <div className="relative">
                {prefix && (
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-brand-text-light font-semibold pointer-events-none">
                    {prefix}
                  </span>
                )}
                <input
                  ref={inputRef as React.RefObject<HTMLInputElement>}
                  type={type === "number" ? "number" : "text"}
                  value={String(localValue)}
                  onChange={(e) => setLocalValue(e.target.value)}
                  onBlur={handleSave}
                  onKeyDown={handleKeyDown}
                  className={`w-full text-xs text-brand-text-primary bg-white border-2 border-brand-primary rounded-lg py-2 outline-none shadow-sm ring-2 ring-brand-primary/20 transition-all ${
                    prefix ? "pl-7 pr-3" : "px-3"
                  } ${suffix ? "pr-12" : ""}`}
                  placeholder={placeholder}
                />
                {suffix && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-brand-text-light font-semibold pointer-events-none">
                    {suffix}
                  </span>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="display"
            initial={false}
            animate={{
              backgroundColor: isHighlighted 
                ? ["rgba(99, 102, 241, 0.15)", "rgba(99, 102, 241, 0.15)", "rgba(255,255,255,0)"]
                : justSaved
                ? ["rgba(34, 197, 94, 0.15)", "rgba(34, 197, 94, 0.15)", "rgba(255,255,255,0)"]
                : "rgba(255,255,255,0)"
            }}
            transition={{ duration: isHighlighted || justSaved ? 1.5 : 0 }}
            onClick={handleStartEdit}
            className={`flex items-center justify-between rounded-lg px-3 py-2 cursor-pointer border border-transparent transition-all duration-150 ${
              disabled
                ? "cursor-default"
                : "hover:bg-slate-50 hover:border-slate-200 group-hover:border-slate-200"
            } ${isHighlighted ? "border-brand-primary/40 bg-indigo-50/50" : ""} ${
              justSaved ? "border-green-300 bg-green-50/50" : ""
            }`}
          >
            <span className={`text-xs leading-relaxed ${
              isPlaceholder ? "text-brand-text-light italic" : valueClassName || "font-semibold text-brand-text-primary"
            }`}>
              {displayValue}
            </span>
            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
              {justSaved && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-green-500"
                >
                  <Check className="w-3.5 h-3.5" />
                </motion.div>
              )}
              {!disabled && (
                <Pencil className="w-3 h-3 text-brand-text-light opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
