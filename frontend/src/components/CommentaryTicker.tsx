"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";

export function CommentaryTicker() {
  const activeCommentary = useMatchStore((s) => s.activeCommentary);

  return (
    <div className="glass-card-purple flex items-center gap-3 overflow-hidden rounded-xl px-3.5 py-2.5">
      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-neon-purple/25 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-purple-200 border border-neon-purple/40">
        <Sparkles className="h-3 w-3 text-neon-purple" />
        AI Live
      </span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={activeCommentary}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="truncate text-xs font-medium text-purple-50 sm:text-sm"
            title={activeCommentary}
          >
            {activeCommentary}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
