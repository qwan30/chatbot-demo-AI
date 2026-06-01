import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Plus } from "lucide-react";

interface SkillTagInputProps {
  skills: string[];
  onChange: (skills: string[]) => void;
  disabled?: boolean;
  highlightedSkills?: string[];
}

export const SkillTagInput: React.FC<SkillTagInputProps> = React.memo(({
  skills,
  onChange,
  disabled = false,
  highlightedSkills = [],
}) => {
  const [inputValue, setInputValue] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAddSkill = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !skills.includes(trimmed)) {
      onChange([...skills, trimmed]);
      setInputValue("");
      inputRef.current?.focus();
    }
  };

  const handleRemoveSkill = (skill: string) => {
    onChange(skills.filter((s) => s !== skill));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddSkill();
    }
    if (e.key === "Escape") {
      setInputValue("");
      setIsAdding(false);
    }
    if (e.key === "Backspace" && inputValue === "" && skills.length > 0) {
      handleRemoveSkill(skills[skills.length - 1]);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="text-[10px] font-semibold text-brand-text-light uppercase tracking-wider">
          Required Skills
        </span>
        <span className="text-[9px] bg-slate-100 text-brand-text-muted font-bold px-1.5 py-0.5 rounded leading-none">
          {skills.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 p-2.5 bg-white border border-brand-border rounded-lg min-h-[40px] transition-all hover:border-slate-300">
        <AnimatePresence>
          {skills.map((skill) => (
            <motion.span
              key={skill}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{
                scale: 1,
                opacity: 1,
                backgroundColor: highlightedSkills.includes(skill)
                  ? ["rgba(99, 102, 241, 0.2)", "rgba(238, 241, 254, 1)"]
                  : "rgba(238, 241, 254, 1)",
              }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-1 bg-[#EEF1FE] text-brand-primary text-[10px] font-bold px-2 py-1 rounded-md border border-[#C5D0FC] leading-none"
            >
              {skill}
              {!disabled && (
                <button
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:bg-brand-primary/20 rounded-full p-0.5 transition-colors cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </motion.span>
          ))}
        </AnimatePresence>

        {!disabled && (
          <>
            {isAdding ? (
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={() => {
                  if (inputValue.trim()) handleAddSkill();
                  setIsAdding(false);
                }}
                autoFocus
                placeholder="Type skill + Enter"
                className="text-[10px] text-brand-text-primary bg-transparent outline-none border-none min-w-[100px] flex-1 py-0.5"
              />
            ) : (
              <button
                onClick={() => setIsAdding(true)}
                className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-brand-text-light hover:text-brand-primary px-1.5 py-0.5 rounded border border-dashed border-slate-300 hover:border-brand-primary transition-all cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" />
                Add
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
});
