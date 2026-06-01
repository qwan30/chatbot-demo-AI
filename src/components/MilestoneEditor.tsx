import React from "react";
import { Reorder, useDragControls } from "motion/react";
import { Trash2, GripVertical } from "lucide-react";
import { EditableField } from "./EditableField";
import type { SuggestedMilestone } from "../types";

interface MilestoneEditorProps {
  milestones: SuggestedMilestone[];
  onMilestoneChange: (index: number, field: string, value: any) => void;
  onAddMilestone: () => void;
  onRemoveMilestone: (index: number) => void;
  onReorder: (newMilestones: SuggestedMilestone[]) => void;
  disabled?: boolean;
  highlightedIndices?: number[];
}

export const MilestoneEditor: React.FC<MilestoneEditorProps> = React.memo(({
  milestones,
  onMilestoneChange,
  onAddMilestone,
  onRemoveMilestone,
  onReorder,
  disabled = false,
  highlightedIndices = [],
}) => {
  const totalPercent = milestones.reduce((sum, m) => sum + (m.amount || 0), 0);
  const isValid = totalPercent === 100;

  return (
    <div className="space-y-3">
      {/* Percentage allocation bar */}
      <div className="flex items-center justify-between text-[10px] font-semibold mb-1">
        <span className="text-brand-text-light uppercase tracking-wider">Total Allocation</span>
        <span className={`font-bold ${isValid ? "text-brand-cta" : totalPercent > 100 ? "text-red-500" : "text-amber-500"}`}>
          {totalPercent}% / 100%
        </span>
      </div>
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-brand-border">
        <Reorder.Group
          axis="x"
          values={[]}
          onReorder={() => {}}
          className="h-full w-full"
        >
          <div
            className={`h-full rounded-full transition-colors ${
              isValid ? "bg-brand-cta" : totalPercent > 100 ? "bg-red-400" : "bg-amber-400"
            }`}
            style={{ width: `${Math.min(totalPercent, 100)}%` }}
          />
        </Reorder.Group>
      </div>

      {/* Drag & Drop Reorderable Milestone list */}
      <Reorder.Group
        axis="y"
        values={milestones}
        onReorder={onReorder}
        className="space-y-3"
      >
        {milestones.map((m, idx) => (
          <MilestoneCard
            key={m.id}
            m={m}
            idx={idx}
            disabled={disabled}
            highlighted={highlightedIndices.includes(idx)}
            onRemove={onRemoveMilestone}
            onChange={onMilestoneChange}
            milestonesCount={milestones.length}
          />
        ))}
      </Reorder.Group>

      {/* Add milestone button */}
      {!disabled && (
        <button
          onClick={onAddMilestone}
          className="w-full border-2 border-dashed border-slate-200 hover:border-brand-primary rounded-xl py-3 text-xs font-semibold text-brand-text-light hover:text-brand-primary transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:bg-indigo-50/30"
        >
          <span className="text-lg leading-none">+</span>
          Add Milestone
        </button>
      )}
    </div>
  );
});

interface MilestoneCardProps {
  m: SuggestedMilestone;
  idx: number;
  disabled: boolean;
  highlighted: boolean;
  onRemove: (index: number) => void;
  onChange: (index: number, field: string, value: any) => void;
  milestonesCount: number;
}

const MilestoneCard: React.FC<MilestoneCardProps> = ({
  m,
  idx,
  disabled,
  highlighted,
  onRemove,
  onChange,
  milestonesCount,
}) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={m}
      dragListener={false}
      dragControls={dragControls}
      initial={false}
      animate={{
        backgroundColor: highlighted
          ? ["rgba(99, 102, 241, 0.12)", "rgba(255, 255, 255, 1)"]
          : "rgba(255, 255, 255, 1)",
      }}
      transition={{ duration: 1.5 }}
      className="bg-white border border-brand-border rounded-xl shadow-sm relative overflow-hidden flex select-none"
    >
      {/* Left Accent Bar / Drag Handle Margin */}
      <div
        onPointerDown={(e) => !disabled && dragControls.start(e)}
        className={`w-8 flex-shrink-0 flex items-center justify-center border-r border-brand-border bg-slate-50 transition-colors ${
          disabled ? "cursor-not-allowed text-slate-300" : "cursor-grab active:cursor-grabbing hover:bg-slate-100 text-brand-primary"
        }`}
        title={disabled ? "" : "Kéo để thay đổi thứ tự"}
      >
        <GripVertical className="w-4 h-4" />
      </div>

      <div className="flex-1 p-4 pl-3">
        {/* Top row: milestone number + controls */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">
              Milestone {idx + 1}
            </span>
            <span className="text-[10px] font-bold text-brand-primary bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 leading-none">
              {m.amount || 0}%
            </span>
          </div>

          {!disabled && milestonesCount > 1 && (
            <button
              onClick={() => onRemove(idx)}
              className="p-1 hover:bg-red-50 rounded text-brand-text-light hover:text-red-500 transition-colors cursor-pointer"
              title="Remove milestone"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Editable fields */}
        <div className="space-y-2">
          <EditableField
            label="Title"
            value={m.title}
            onChange={(val) => onChange(idx, "title", val)}
            disabled={disabled}
            valueClassName="font-bold text-sm text-brand-text-primary"
          />

          <EditableField
            label="Description"
            value={m.description || ""}
            onChange={(val) => onChange(idx, "description", val)}
            type="textarea"
            minRows={2}
            disabled={disabled}
            placeholder="Add description..."
            valueClassName="text-brand-text-muted"
          />

          <div className="grid grid-cols-2 gap-3">
            <EditableField
              label="Amount (%)"
              value={m.amount ?? null}
              onChange={(val) => onChange(idx, "amount", val)}
              type="number"
              suffix="%"
              disabled={disabled}
            />
            <EditableField
              label="Due Days"
              value={m.dueDays ?? null}
              onChange={(val) => onChange(idx, "dueDays", val)}
              type="number"
              suffix=" days"
              disabled={disabled}
            />
          </div>

          <EditableField
            label="Acceptance Criteria"
            value={m.acceptanceCriteria || ""}
            onChange={(val) => onChange(idx, "acceptanceCriteria", val)}
            type="textarea"
            minRows={2}
            disabled={disabled}
            placeholder="Define acceptance criteria..."
            valueClassName="text-brand-text-muted"
          />
        </div>
      </div>
    </Reorder.Item>
  );
};

export default MilestoneEditor;
