"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RefreshCw, WifiOff, Zap } from "lucide-react";
import { useMatchStore } from "@/store/useMatchStore";

export function ConnectionBanner() {
  const connectionState = useMatchStore((s) => s.connectionState);
  const catchUpCount = useMatchStore((s) => s.catchUpCount);

  return (
    <AnimatePresence>
      {connectionState === "offline" && (
        <motion.div
          key="offline"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-cricket-error/45 bg-cricket-error/15 px-4 py-2 text-xs font-medium text-rose-100 backdrop-blur-md"
        >
          <WifiOff className="h-3.5 w-3.5 text-cricket-error" />
          <span>Offline mode — showing last synchronized scorecard. Not live until reconnected.</span>
        </motion.div>
      )}

      {connectionState === "replaying" && (
        <motion.div
          key="replaying"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-mint/45 bg-mint/15 px-4 py-2 text-xs font-medium text-cricket-text backdrop-blur-md"
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-mint" />
          <span>Synchronizing missed deliveries in sequence order...</span>
        </motion.div>
      )}

      {catchUpCount > 0 && connectionState === "live" && (
        <motion.div
          key="catchup"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-cricket-success/50 bg-cricket-success/15 px-4 py-2 text-xs font-semibold text-cricket-success shadow-neon-green"
        >
          <Zap className="h-3.5 w-3.5" />
          <span>
            Caught up! Replayed {catchUpCount} missed{" "}
            {catchUpCount === 1 ? "delivery" : "deliveries"} with zero duplicates.
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
