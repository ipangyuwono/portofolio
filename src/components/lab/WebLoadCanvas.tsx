"use client";

import { useEffect, useRef, useState } from "react";

import type { Locale } from "@/content/site";
import { lab } from "@/content/site";
import type { WebLoadInputs, WebLoadOutputs } from "@/lib/physics/webLoad";

interface WebLoadCanvasProps {
  inputs: WebLoadInputs;
  outputs: WebLoadOutputs;
  locale: Locale;
  isSimulating: boolean;
  simId: number;
  onSimComplete?: () => void;
}

export function WebLoadCanvas({
  inputs,
  outputs,
  locale,
  isSimulating,
  simId,
  onSimComplete,
}: WebLoadCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phaseLabel, setPhaseLabel] = useState<string>("phaseReady");

  // Keep references to inputs and outputs for animation loop
  const inputsRef = useRef(inputs);
  inputsRef.current = inputs;
  const outputsRef = useRef(outputs);
  outputsRef.current = outputs;

  // History buffer for tension sparkline: array of tension values [0..1 normalized]
  const historyRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Simulation state
    let simStartTime = 0;
    let simActive = false;
    let currentSimId = -1;

    // Physics animation variables
    let payloadY = 0;
    let payloadVel = 0;
    let liveTension = outputsRef.current.staticT2;
    let peakTension = outputsRef.current.staticT2;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height || 480);

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.resetTransform?.();
      ctx.scale(dpr, dpr);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    handleResize();

    const io = new IntersectionObserver((entries) => {
      const entry = entries[0];
      isVisible = entry ? entry.isIntersecting : true;
    });
    io.observe(container);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Render loop
    const render = (time: number) => {
      if (!isVisible || !isTabVisible) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);

      // Check if a new simulation was triggered
      if (isSimulating && simId !== currentSimId) {
        currentSimId = simId;
        simActive = true;
        simStartTime = time;
        historyRef.current = [];
        payloadY = 0;
        payloadVel = 0;
        peakTension = 0;
      }

      const currentInputs = inputsRef.current;
      const currentOutputs = outputsRef.current;

      // ── Simulation Physics Tick ──
      const freeFallDuration = Math.sqrt((2 * Math.max(0.001, currentInputs.dropHeight)) / 9.8) * 1000;
      // Deceleration time: t_decel = v / a = 2 * d / v
      const vImpact = currentOutputs.velocity;
      const decelDuration = vImpact > 0 ? ((2 * currentInputs.stopDistance) / vImpact) * 1000 : 300;

      const elapsed = time - simStartTime;

      if (!simActive || reducedMotion || currentInputs.dropHeight === 0) {
        // Rest state
        setPhaseLabel("phaseRest");
        liveTension = currentOutputs.staticT2;
        payloadY = 1.0; // fully resting
        payloadVel = 0;
      } else if (elapsed < freeFallDuration) {
        // Phase 1: Free Fall
        setPhaseLabel("phaseFall");
        const tFrac = elapsed / freeFallDuration;
        payloadY = tFrac * tFrac; // s = 1/2 g t^2
        liveTension = 0;
      } else if (elapsed < freeFallDuration + decelDuration) {
        // Phase 2: Deceleration (Bungee catch)
        setPhaseLabel("phaseDecel");
        const decelElapsed = (elapsed - freeFallDuration) / decelDuration;
        // Peak deceleration happens during catch: sine rise & fall
        const decelWave = Math.sin(decelElapsed * Math.PI);
        liveTension = currentOutputs.staticT2 + (currentOutputs.dynT2 - currentOutputs.staticT2) * decelWave;
        payloadY = 1.0 + decelWave * 0.25;
      } else {
        // Phase 3: Damped settling towards static equilibrium
        setPhaseLabel("phaseRest");
        const settleElapsed = (elapsed - (freeFallDuration + decelDuration)) / 1000;
        const damping = Math.exp(-settleElapsed * 3.5);
        const osc = Math.cos(settleElapsed * 14) * damping;
        liveTension = currentOutputs.staticT2 + (currentOutputs.dynT2 - currentOutputs.staticT2) * 0.15 * osc;
        payloadY = 1.0 + osc * 0.08;

        if (settleElapsed > 1.8 && simActive) {
          simActive = false;
          onSimComplete?.();
        }
      }

      if (liveTension > peakTension) {
        peakTension = liveTension;
      }

      // Record sparkline history (max 80 points)
      historyRef.current.push(liveTension);
      if (historyRef.current.length > 80) {
        historyRef.current.shift();
      }

      // ────────────────── Drawing ──────────────────
      // Background: stealth black void
      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, w, h);

      // Fine background grid (Spider-Verse ink lines)
      ctx.strokeStyle = "rgba(240, 237, 230, 0.04)";
      ctx.lineWidth = 1;
      const gridSize = 24;
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Center layout coordinates
      const cx = w * 0.42; // slightly left of center to allow room for live sparkline
      const topBeamY = 40;
      const heroNodeY = 110;
      const restLength = Math.min(180, h * 0.38);
      const currentPayloadY = heroNodeY + restLength * (0.3 + payloadY * 0.7);

      // 1. Top Rigid Structural Beam (Crosshatched Anchor)
      ctx.strokeStyle = "rgba(240, 237, 230, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 110, topBeamY);
      ctx.lineTo(cx + 110, topBeamY);
      ctx.stroke();

      // Beam structural hatch ticks
      ctx.strokeStyle = "rgba(240, 237, 230, 0.18)";
      ctx.lineWidth = 1;
      for (let bx = cx - 100; bx <= cx + 100; bx += 14) {
        ctx.beginPath();
        ctx.moveTo(bx, topBeamY);
        ctx.lineTo(bx - 6, topBeamY - 8);
        ctx.stroke();
      }

      // Anchor Grommet point
      ctx.fillStyle = "#e11d3f";
      ctx.beginPath();
      ctx.arc(cx, topBeamY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // 2. Web Line T1 (Anchor to Hero Node)
      const t1Ratio = Math.min(1, liveTension / Math.max(1, currentOutputs.dynT1));
      ctx.strokeStyle = t1Ratio > 0.5 ? "rgba(225, 29, 63, 0.9)" : "rgba(240, 237, 230, 0.6)";
      ctx.lineWidth = 1.5 + t1Ratio * 2;
      ctx.beginPath();
      ctx.moveTo(cx, topBeamY);
      ctx.lineTo(cx, heroNodeY);
      ctx.stroke();

      // Lateral vibration wave on high tension
      if (t1Ratio > 0.4 && simActive) {
        const wave = Math.sin(time * 0.05) * 2.5 * t1Ratio;
        ctx.strokeStyle = "rgba(74, 130, 255, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, topBeamY);
        ctx.quadraticCurveTo(cx + wave, (topBeamY + heroNodeY) / 2, cx, heroNodeY);
        ctx.stroke();
      }

      // 3. Hero Node ms (Diamond reticle)
      ctx.save();
      ctx.translate(cx, heroNodeY);
      ctx.fillStyle = "#0b0b10";
      ctx.strokeStyle = t1Ratio > 0.6 ? "#e11d3f" : "#f0ede6";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(12, 0);
      ctx.moveTo(12, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Node core
      ctx.fillStyle = t1Ratio > 0.6 ? "#e11d3f" : "#4a82ff";
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      // Node label
      ctx.font = "9px 'JetBrains Mono Variable', monospace";
      ctx.fillStyle = "#a09ea8";
      ctx.textAlign = "left";
      ctx.fillText(`ms = ${currentInputs.heroMass}kg`, 18, 3);
      ctx.restore();

      // 4. Web Line T2 (Hero Node to Payload Node)
      const t2Ratio = Math.min(1, liveTension / Math.max(1, currentOutputs.dynT2));
      ctx.save();
      // Elastic strain glow
      if (t2Ratio > 0.3) {
        ctx.shadowColor = t2Ratio > 0.7 ? "#e11d3f" : "#4a82ff";
        ctx.shadowBlur = t2Ratio * 14;
      }
      ctx.strokeStyle = t2Ratio > 0.6 ? "#e11d3f" : t2Ratio > 0.2 ? "#ff5a74" : "rgba(240, 237, 230, 0.75)";
      ctx.lineWidth = 1.2 + t2Ratio * 2.8;

      // Draw multi-strand tensile thread
      ctx.beginPath();
      ctx.moveTo(cx, heroNodeY + 12);
      // Lateral tensile flutter
      const flutter = simActive ? Math.sin(time * 0.04) * 3 * t2Ratio : 0;
      ctx.quadraticCurveTo(cx + flutter, (heroNodeY + currentPayloadY) / 2, cx, currentPayloadY - 14);
      ctx.stroke();
      ctx.restore();

      // 5. Payload Node mg (Hexagonal reticle)
      ctx.save();
      ctx.translate(cx, currentPayloadY);
      ctx.fillStyle = "#0b0b10";
      ctx.strokeStyle = t2Ratio > 0.6 ? "#e11d3f" : "#4a82ff";
      ctx.lineWidth = 1.5;

      const r = 14;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Payload core dot
      ctx.fillStyle = t2Ratio > 0.6 ? "#e11d3f" : "#f0ede6";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Payload text label
      ctx.font = "9px 'JetBrains Mono Variable', monospace";
      ctx.fillStyle = "#a09ea8";
      ctx.textAlign = "left";
      ctx.fillText(`mg = ${currentInputs.payloadMass}kg`, 20, 3);

      // 6. Force Vector Arrows (Log-scaled)
      // Log scale helper: map 0..25000 N to 12..65 pixels
      const arrowLength = (forceN: number) => {
        if (forceN <= 0) return 0;
        const norm = Math.log10(Math.max(1, forceN)) / Math.log10(25000);
        return 12 + Math.min(65, norm * 55);
      };

      // T2 Reaction arrow (pointing UP from payload)
      if (liveTension > 10) {
        const lenT2 = arrowLength(liveTension);
        ctx.strokeStyle = t2Ratio > 0.6 ? "#e11d3f" : "#4a82ff";
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(-20, -lenT2);
        ctx.stroke();

        // Arrow head
        ctx.beginPath();
        ctx.moveTo(-20, -lenT2 - 4);
        ctx.lineTo(-24, -lenT2 + 2);
        ctx.lineTo(-16, -lenT2 + 2);
        ctx.closePath();
        ctx.fill();

        ctx.font = "8px 'JetBrains Mono Variable', monospace";
        ctx.textAlign = "right";
        ctx.fillText(`T₂: ${Math.round(liveTension)}N`, -26, -lenT2 / 2);
      }

      // Weight arrow mg*g (pointing DOWN from payload)
      const weightN = currentInputs.payloadMass * 9.8;
      const lenW = arrowLength(weightN);
      ctx.strokeStyle = "rgba(240, 237, 230, 0.45)";
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(0, 16 + lenW);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, 16 + lenW + 4);
      ctx.lineTo(-3.5, 16 + lenW - 2);
      ctx.lineTo(3.5, 16 + lenW - 2);
      ctx.closePath();
      ctx.fill();

      ctx.font = "8px 'JetBrains Mono Variable', monospace";
      ctx.textAlign = "left";
      ctx.fillText(`W: ${Math.round(weightN)}N`, 7, 22 + lenW / 2);

      ctx.restore();

      // 7. Live Telemetry Mini Sparkline Widget (Bottom-right corner)
      const sparkW = Math.min(180, w * 0.35);
      const sparkH = 60;
      const sparkX = w - sparkW - 16;
      const sparkY = h - sparkH - 16;

      ctx.save();
      ctx.translate(sparkX, sparkY);
      // Sparkline box background
      ctx.fillStyle = "rgba(11, 11, 16, 0.85)";
      ctx.strokeStyle = "rgba(240, 237, 230, 0.15)";
      ctx.lineWidth = 1;
      ctx.fillRect(0, 0, sparkW, sparkH);
      ctx.strokeRect(0, 0, sparkW, sparkH);

      // Title
      ctx.font = "7.5px 'JetBrains Mono Variable', monospace";
      ctx.fillStyle = "rgba(160, 158, 168, 0.8)";
      ctx.textAlign = "left";
      ctx.fillText(lab.sim.sparklineTitle[locale], 6, 12);

      // Draw tension waveform
      const pts = historyRef.current;
      if (pts.length > 1) {
        const maxVal = Math.max(currentOutputs.dynT2 * 1.05, 1000);
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const val = pts[i]!;
          const sx = (i / (pts.length - 1)) * (sparkW - 12) + 6;
          const sy = sparkH - 6 - (val / maxVal) * (sparkH - 22);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = liveTension > currentOutputs.staticT2 * 2 ? "#e11d3f" : "#4a82ff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Current value readout
        ctx.font = "8px 'JetBrains Mono Variable', monospace";
        ctx.fillStyle = "#f0ede6";
        ctx.textAlign = "right";
        ctx.fillText(`${Math.round(liveTension)} N`, sparkW - 6, sparkH - 8);
      }
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [inputs, outputs, isSimulating, simId, locale, onSimComplete]);

  return (
    <div
      ref={containerRef}
      className="relative min-h-[460px] h-[520px] w-full overflow-hidden border border-line/60 bg-void/90"
    >
      {/* Corner HUD Reticle Brackets */}
      <span className="pointer-events-none absolute left-0 top-0 h-2 w-2 border-l border-t border-crimson/80 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute right-0 top-0 h-2 w-2 border-r border-t border-crimson/80 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2 w-2 border-b border-l border-crimson/80 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-crimson/80 z-10" aria-hidden="true" />

      {/* Top HUD Telemetry Bar */}
      <div className="absolute top-2.5 left-3.5 right-3.5 flex items-center justify-between text-[0.62rem] font-mono text-mute z-10 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-crimson animate-pulse" />
          <span className="uppercase tracking-widest text-bone/90">2D TENSILE KINEMATICS ENGINE</span>
        </div>
        <div className="flex items-center gap-1.5 uppercase tracking-wider">
          <span className="text-mute/70">{lab.sim.dropIndicator[locale]}</span>
          <span className="text-volt font-semibold">
            {phaseLabel === "phaseFall"
              ? lab.sim.phaseFall[locale]
              : phaseLabel === "phaseDecel"
              ? lab.sim.phaseDecel[locale]
              : phaseLabel === "phaseRest"
              ? lab.sim.phaseRest[locale]
              : lab.sim.phaseReady[locale]}
          </span>
        </div>
      </div>

      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
