"use client";

export interface KeyHintItem {
  kbd: string;
  label: string;
}

interface KeyHintsProps {
  hints: readonly KeyHintItem[];
  touchLabel: string;
  dimmed?: boolean;
}

/**
 * Decorative HUD keyboard/touch hint pills shared across Section 04 and Section 05 headers.
 * Automatically switches between desktop keycaps (`pointer: fine`) and touch hint (`pointer: coarse`)
 * and dims to ~0.35 opacity after the first stage interaction.
 */
export function KeyHints({ hints, touchLabel, dimmed = false }: KeyHintsProps) {
  return (
    <div
      className={`section-hud-hints${dimmed ? " is-interacted" : ""}`}
      aria-hidden="true"
    >
      <div className="section-hud-hints-fine">
        {hints.map((hint) => (
          <span key={`${hint.kbd}-${hint.label}`} className="section-hud-chip">
            <kbd className="section-hud-kbd">{hint.kbd}</kbd>
            <span>{hint.label}</span>
          </span>
        ))}
      </div>
      <div className="section-hud-hints-coarse">
        <span className="section-hud-chip">
          <span>{touchLabel}</span>
        </span>
      </div>
    </div>
  );
}
