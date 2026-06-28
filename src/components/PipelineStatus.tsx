import { Check, Loader2 } from "lucide-react";
import type { PipelineStep } from "@/lib/factcheck/types";
import { cn } from "@/lib/utils";

const STEPS: { key: PipelineStep; label: string }[] = [
  { key: "extracting", label: "Extracting claim" },
  { key: "searching", label: "Searching the web" },
  { key: "analyzing", label: "Analyzing evidence" },
  { key: "done", label: "Done" },
];

export function PipelineStatus({ step }: { step: PipelineStep }) {
  if (step === "idle") return null;
  const order = STEPS.map((s) => s.key);
  const currentIdx = order.indexOf(step);
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <ul className="space-y-3">
        {STEPS.map((s, i) => {
          const done = i < currentIdx || step === "done";
          const active = i === currentIdx && step !== "done";
          return (
            <li key={s.key} className="flex items-center gap-3 text-sm">
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full border",
                  done && "border-foreground bg-foreground text-background",
                  active && "border-foreground",
                  !done && !active && "border-border text-muted-foreground",
                )}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5" />
                ) : active ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  i + 1
                )}
              </span>
              <span
                className={cn(
                  done ? "text-foreground" : active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {s.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
