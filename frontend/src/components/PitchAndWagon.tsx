"use client";

import { useState } from "react";
import { ShotPointDto } from "@/types/cricket";

interface PitchAndWagonProps {
  shots: ShotPointDto[];
  trackingSource?: string;
  interactive?: boolean;
  selectedPitch?: { x: number; y: number } | null;
  selectedWagon?: { angle: number; distance: number } | null;
  onSelectPitch?: (pt: { x: number; y: number }) => void;
  onSelectWagon?: (pt: { angle: number; distance: number }) => void;
}

export function PitchAndWagon({
  shots,
  trackingSource,
  interactive = false,
  selectedPitch,
  selectedWagon,
  onSelectPitch,
  onSelectWagon,
}: PitchAndWagonProps) {
  const [hoveredShot, setHoveredShot] = useState<ShotPointDto | null>(null);

  const handlePitchClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onSelectPitch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onSelectPitch({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
  };

  const handleWagonClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !onSelectWagon) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const distance = Math.min(1, Math.sqrt(dx * dx + dy * dy));
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    onSelectWagon({ angle: Number(angle.toFixed(1)), distance: Number(distance.toFixed(2)) });
  };

  const colorForShot = (s: { runs: number; isWicket: boolean }) =>
    s.isWicket
      ? "#EF4444"
      : s.runs === 6
      ? "#8B5CF6"
      : s.runs === 4
      ? "#22C55E"
      : s.runs === 3
      ? "#F5B942"
      : s.runs === 2
      ? "#38BDF8"
      : s.runs === 1
      ? "#63D7C0"
      : "#94A3B8";

  return (
    <div className="space-y-3">
      {trackingSource === "SIMULATED_DEMO" && (
        <div className="flex items-center justify-between rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-[10px] text-amber-200">
          <span>
            Simulated / Demo shot coordinates generated for visualization — not verified Hawk-Eye tracking.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Pitch Map */}
        <div className="rounded-xl border border-stadium-border bg-stadium-bg/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-display text-sm font-bold tracking-wide text-cricket-text">Pitch Map</h4>
            {interactive && <span className="text-[10px] text-cricket-success">Click to mark bounce</span>}
          </div>
          <svg
            viewBox="0 0 180 220"
            onClick={handlePitchClick}
            className={`mx-auto h-52 w-full max-w-[210px] rounded-lg border border-stadium-border bg-stadium-secondary ${
              interactive ? "cursor-crosshair" : ""
            }`}
            role="img"
            aria-label="Cricket pitch map showing ball pitching locations"
          >
            <rect x="35" y="16" width="110" height="188" rx="6" fill="#213D59" stroke="#2E4E6E" strokeWidth="1.5" />
            <line x1="35" y1="54" x2="145" y2="54" stroke="#AABBD0" strokeOpacity="0.35" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="35" y1="108" x2="145" y2="108" stroke="#AABBD0" strokeOpacity="0.5" strokeDasharray="4 4" strokeWidth="1" />
            <line x1="35" y1="160" x2="145" y2="160" stroke="#AABBD0" strokeOpacity="0.35" strokeDasharray="4 4" strokeWidth="1" />
            <rect x="78" y="22" width="24" height="4" rx="2" fill="#F4F5F7" />
            <rect x="78" y="194" width="24" height="4" rx="2" fill="#F4F5F7" />
            <text x="6" y="42" fill="#AABBD0" fontSize="7.5">YORKER</text>
            <text x="6" y="84" fill="#AABBD0" fontSize="7.5">FULL</text>
            <text x="6" y="138" fill="#AABBD0" fontSize="7.5">GOOD</text>
            <text x="6" y="180" fill="#AABBD0" fontSize="7.5">SHORT</text>

            {shots.filter((s) => s.pitchX != null && s.pitchY != null).map((s) => (
              <circle
                key={`p-${s.seq}`}
                cx={(s.pitchX ?? 0.5) * 180}
                cy={(s.pitchY ?? 0.5) * 220}
                r={hoveredShot?.seq === s.seq ? 7 : s.isWicket ? 5.5 : 4}
                fill={colorForShot(s)}
                fillOpacity={0.9}
                stroke={hoveredShot?.seq === s.seq ? "#FFFFFF" : "none"}
                strokeWidth="1.5"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredShot(s)}
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredShot(s);
                }}
              />
            ))}

            {selectedPitch && (
              <circle
                cx={selectedPitch.x * 180}
                cy={selectedPitch.y * 220}
                r={7}
                fill="none"
                stroke="#22C55E"
                strokeWidth="2.5"
              />
            )}
          </svg>
        </div>

        {/* Wagon Wheel */}
        <div className="rounded-xl border border-stadium-border bg-stadium-bg/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-display text-sm font-bold tracking-wide text-cricket-text">Wagon Wheel</h4>
            {interactive && <span className="text-[10px] text-mint">Click shot zone</span>}
          </div>
          <svg
            viewBox="0 0 220 220"
            onClick={handleWagonClick}
            className={`mx-auto h-52 w-full max-w-[210px] ${interactive ? "cursor-crosshair" : ""}`}
            role="img"
            aria-label="Top-down cricket wagon wheel showing shot directions"
          >
            <circle cx="110" cy="110" r="102" fill="#0F172A" stroke="#2E4E6E" strokeWidth="2" />
            <circle cx="110" cy="110" r="64" fill="none" stroke="#2E4E6E" strokeDasharray="4 4" strokeWidth="1" />
            <line x1="110" y1="8" x2="110" y2="212" stroke="#1E293B" strokeWidth="1" />
            <line x1="8" y1="110" x2="212" y2="110" stroke="#1E293B" strokeWidth="1" />
            <rect x="104" y="96" width="12" height="28" rx="3" fill="#213D59" />
            <text x="95" y="19" fill="#AABBD0" fontSize="7.5">STRAIGHT</text>
            <text x="95" y="207" fill="#AABBD0" fontSize="7.5">FINE LEG</text>
            <text x="13" y="113" fill="#AABBD0" fontSize="7.5">OFF</text>
            <text x="184" y="113" fill="#AABBD0" fontSize="7.5">LEG</text>

            {shots
              .filter((s) => s.wagonAngle != null && s.wagonDistance != null)
              .map((s) => {
                const rad = ((s.wagonAngle ?? 0) * Math.PI) / 180;
                const r = (s.wagonDistance ?? 0.5) * 96;
                const x2 = 110 + Math.cos(rad) * r;
                const y2 = 110 + Math.sin(rad) * r;
                const isActive = hoveredShot?.seq === s.seq;
                return (
                  <g
                    key={`w-${s.seq}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredShot(s)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHoveredShot(s);
                    }}
                  >
                    <line
                      x1="110"
                      y1="110"
                      x2={x2}
                      y2={y2}
                      stroke={colorForShot(s)}
                      strokeWidth={isActive ? 3.5 : s.runs >= 4 ? 2.3 : 1.4}
                      strokeOpacity={isActive ? 1 : 0.85}
                    />
                    <circle cx={x2} cy={y2} r={isActive ? 4.5 : 2.6} fill={colorForShot(s)} />
                  </g>
                );
              })}

            {selectedWagon && (
              <line
                x1="110"
                y1="110"
                x2={110 + Math.cos((selectedWagon.angle * Math.PI) / 180) * selectedWagon.distance * 96}
                y2={110 + Math.sin((selectedWagon.angle * Math.PI) / 180) * selectedWagon.distance * 96}
                stroke="#F5B942"
                strokeWidth="3"
              />
            )}
          </svg>
        </div>
      </div>

      {/* Legend + Selected Shot Detail */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stadium-border bg-stadium-bg/70 px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 text-cricket-muted">
          {[
            { label: "1", color: "#63D7C0" },
            { label: "2", color: "#38BDF8" },
            { label: "3", color: "#F5B942" },
            { label: "4", color: "#22C55E" },
            { label: "6", color: "#8B5CF6" },
            { label: "W", color: "#EF4444" },
          ].map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
              {l.label}
            </span>
          ))}
        </div>

        {hoveredShot ? (
          <div className="text-cricket-text">
            <strong>{hoveredShot.batsman}</strong> · {hoveredShot.isWicket ? "WICKET" : `${hoveredShot.runs} run(s)`}
            {hoveredShot.zone ? ` → ${hoveredShot.zone}` : ""}
            {hoveredShot.overBall ? ` (Ov ${hoveredShot.overBall})` : ""}
          </div>
        ) : (
          <span className="text-cricket-muted">Hover or tap any ball/line to inspect</span>
        )}
      </div>
    </div>
  );
}
