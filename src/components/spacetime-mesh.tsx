"use client";

import { useEffect, useRef } from "react";

interface Node {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

/**
 * SpacetimeMesh (Concept A):
 * Interactive topological spacetime fabric.
 * - Gravitational well: cursor attracts & curves the grid lines with elastic spring physics.
 * - Stress coloring: displaced lines dynamically transition from faint bone line to glowing crimson/volt.
 * - Gravitational ripple shockwave on click.
 * - Sleeps automatically when idle to conserve battery and CPU/GPU.
 */
export function SpacetimeMesh() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let animId = 0;

    let mouseX = -9999;
    let mouseY = -9999;
    let targetMouseX = -9999;
    let targetMouseY = -9999;
    let isMouseActive = false;

    let nodes: Node[][] = [];
    let cols = 0;
    let rows = 0;
    const SPACING = 52; // grid resolution in css px
    const GRAVITY_RADIUS = 220; // radius of cursor gravitational well
    const GRAVITY_RADIUS_SQ = GRAVITY_RADIUS * GRAVITY_RADIUS;

    const ripples: Ripple[] = [];
    let isAwake = true;
    let idleFrames = 0;

    const buildGrid = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      cols = Math.ceil(width / SPACING) + 2;
      rows = Math.ceil(height / SPACING) + 2;

      const offsetX = ((cols - 1) * SPACING - width) / 2;
      const offsetY = ((rows - 1) * SPACING - height) / 2;

      nodes = [];
      for (let r = 0; r < rows; r++) {
        const rowNodes: Node[] = [];
        for (let c = 0; c < cols; c++) {
          const bx = c * SPACING - offsetX;
          const by = r * SPACING - offsetY;
          rowNodes.push({
            baseX: bx,
            baseY: by,
            x: bx,
            y: by,
            vx: 0,
            vy: 0,
          });
        }
        nodes.push(rowNodes);
      }
      isAwake = true;
      idleFrames = 0;
    };

    buildGrid();

    // ── Mouse & Touch Tracking ──
    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = e.clientX;
      targetMouseY = e.clientY;
      isMouseActive = true;
      isAwake = true;
      idleFrames = 0;
    };

    const onPointerLeave = () => {
      targetMouseX = -9999;
      targetMouseY = -9999;
      isMouseActive = false;
    };

    // Gravitational shockwave on click
    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 10,
        maxRadius: Math.max(width, height) * 0.45,
        strength: 24,
      });
      isAwake = true;
      idleFrames = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let resizeTimer: number;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(buildGrid, 120);
    };
    window.addEventListener("resize", onResize, { passive: true });

    // ── Animation Loop ──
    const SPRING = 0.085;
    const DAMPING = 0.82;

    const render = () => {
      if (!isAwake && !isMouseActive && ripples.length === 0) {
        animId = requestAnimationFrame(render);
        return;
      }

      // Smooth mouse coordinate damping
      if (isMouseActive) {
        mouseX += (targetMouseX - mouseX) * 0.2;
        mouseY += (targetMouseY - mouseY) * 0.2;
      } else {
        mouseX = -9999;
        mouseY = -9999;
      }

      ctx.clearRect(0, 0, width, height);

      // Advance ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i]!;
        rip.radius += 9;
        rip.strength *= 0.94;
        if (rip.radius > rip.maxRadius || rip.strength < 0.2) {
          ripples.splice(i, 1);
        }
      }

      let maxDisplacement = 0;

      // Update grid physics
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const node = nodes[r]![c]!;

          if (!reducedMotion) {
            // 1. Gravitational pull from mouse cursor
            if (isMouseActive) {
              const dx = mouseX - node.baseX;
              const dy = mouseY - node.baseY;
              const distSq = dx * dx + dy * dy;

              if (distSq < GRAVITY_RADIUS_SQ && distSq > 1) {
                const dist = Math.sqrt(distSq);
                // Inverse-cubic normalized gravitational pull
                const norm = 1 - dist / GRAVITY_RADIUS;
                const pull = norm * norm * 34;
                const angle = Math.atan2(dy, dx);
                node.vx += Math.cos(angle) * pull * 0.15;
                node.vy += Math.sin(angle) * pull * 0.15;
              }
            }

            // 2. Gravitational shockwaves (ripples)
            for (let i = 0; i < ripples.length; i++) {
              const rip = ripples[i]!;
              const rdx = node.baseX - rip.x;
              const rdy = node.baseY - rip.y;
              const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
              const waveDiff = Math.abs(rDist - rip.radius);

              if (waveDiff < 45) {
                const waveFactor = Math.cos((waveDiff / 45) * (Math.PI / 2)) * rip.strength;
                const angle = Math.atan2(rdy, rdx);
                node.vx += Math.cos(angle) * waveFactor * 0.25;
                node.vy += Math.sin(angle) * waveFactor * 0.25;
              }
            }

            // 3. Elastic spring return to rest coordinate
            const ax = (node.baseX - node.x) * SPRING;
            const ay = (node.baseY - node.y) * SPRING;

            node.vx = (node.vx + ax) * DAMPING;
            node.vy = (node.vy + ay) * DAMPING;

            node.x += node.vx;
            node.y += node.vy;

            const disp = Math.abs(node.x - node.baseX) + Math.abs(node.y - node.baseY);
            if (disp > maxDisplacement) maxDisplacement = disp;
          }
        }
      }

      // Check sleep state if energy has dissipated
      if (!reducedMotion && maxDisplacement < 0.15 && !isMouseActive && ripples.length === 0) {
        idleFrames++;
        if (idleFrames > 30) {
          isAwake = false;
        }
      } else {
        idleFrames = 0;
      }

      // ── Draw Grid Lines & Stress Color ──
      // Batch horizontal lines
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const p1 = nodes[r]![c]!;
          const p2 = nodes[r]![c + 1]!;

          const disp = Math.max(
            Math.hypot(p1.x - p1.baseX, p1.y - p1.baseY),
            Math.hypot(p2.x - p2.baseX, p2.y - p2.baseY)
          );

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);

          if (disp > 2.5) {
            // High gravitational tension: glowing crimson & volt
            const t = Math.min(1, (disp - 2.5) / 16);
            ctx.strokeStyle = `rgba(${Math.floor(225 - t * 151)}, ${Math.floor(29 + t * 101)}, ${Math.floor(63 + t * 192)}, ${0.12 + t * 0.38})`;
            ctx.lineWidth = 1 + t * 0.8;
          } else {
            // Resting spacetime mesh
            ctx.strokeStyle = "rgba(240, 237, 230, 0.045)";
            ctx.lineWidth = 0.75;
          }
          ctx.stroke();
        }
      }

      // Batch vertical lines
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows - 1; r++) {
          const p1 = nodes[r]![c]!;
          const p2 = nodes[r + 1]![c]!;

          const disp = Math.max(
            Math.hypot(p1.x - p1.baseX, p1.y - p1.baseY),
            Math.hypot(p2.x - p2.baseX, p2.y - p2.baseY)
          );

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);

          if (disp > 2.5) {
            const t = Math.min(1, (disp - 2.5) / 16);
            ctx.strokeStyle = `rgba(${Math.floor(74 + t * 151)}, ${Math.floor(130 - t * 101)}, ${Math.floor(255 - t * 192)}, ${0.12 + t * 0.38})`;
            ctx.lineWidth = 1 + t * 0.8;
          } else {
            ctx.strokeStyle = "rgba(240, 237, 230, 0.045)";
            ctx.lineWidth = 0.75;
          }
          ctx.stroke();
        }
      }

      // Draw subtle glowing vertices near cursor
      if (isMouseActive && !reducedMotion) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const node = nodes[r]![c]!;
            const disp = Math.hypot(node.x - node.baseX, node.y - node.baseY);
            if (disp > 4.5) {
              const alpha = Math.min(0.7, (disp - 4.5) / 12);
              ctx.fillStyle = `rgba(74, 130, 255, ${alpha})`;
              ctx.beginPath();
              ctx.arc(node.x, node.y, 1.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      clearTimeout(resizeTimer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[0] will-change-transform"
      aria-hidden="true"
    />
  );
}
