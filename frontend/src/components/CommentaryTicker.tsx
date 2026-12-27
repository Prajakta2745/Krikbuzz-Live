"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";

export function CommentaryTicker() {
  const activeCommentary = useMatchStore((s) => s.activeCommentary);

  return (
    <div className="glass-card-mint flex items-center gap-3 overflow-hidden rounded-xl px-3.5 py-2.5">
      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-mint/45 bg-mint/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-mint">
        <Sparkles className="h-3 w-3" />
        AI Live
      </span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={activeCommentary}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="truncate text-xs font-medium text-cricket-text sm:text-sm"
            title={activeCommentary}
          >
            {activeCommentary}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
