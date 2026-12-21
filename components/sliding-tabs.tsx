"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";

export type SlidingTabItem = {
  value: string;
  label: string;
};

type SlidingTabsProps = {
  items: SlidingTabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ariaLabel?: string;
  equalWidth?: boolean;
};

export function SlidingTabs({
  items,
  value,
  onChange,
  className = "",
  ariaLabel,
  equalWidth = false,
}: SlidingTabsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [clip, setClip] = useState<string>("inset(0px 100% 0px 0px round 7px)");
  const [ready, setReady] = useState(false);

  const updateClip = useCallback(() => {
    const container = containerRef.current;
    const activeBtn = btnRefs.current.get(value);
    if (!container || !activeBtn) {
      setReady(false);
      setClip("inset(0px 100% 0px 0px round 7px)");
      return;
    }

    const cRect = container.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return;

    const top = Math.max(0, bRect.top - cRect.top);
    const right = Math.max(0, cRect.right - bRect.right);
    const bottom = Math.max(0, cRect.bottom - bRect.bottom);
    const left = Math.max(0, bRect.left - cRect.left);

    setClip(
      `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round 7px)`
    );
    setReady(true);
  }, [value]);

  useLayoutEffect(() => {
    updateClip();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => updateClip());
    observer.observe(container);
    return () => observer.disconnect();
  }, [updateClip, items.length]);

  const setBtnRef = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) btnRefs.current.set(key, el);
    else btnRefs.current.delete(key);
  };

  return (
    <div
      className={`st-root ${equalWidth ? "st-equal" : ""} ${className}`.trim()}
      role="tablist"
      aria-label={ariaLabel}
    >
      <div className="st-track" ref={containerRef}>
        <div className="st-list">
          {items.map((item) => {
            const active = item.value === value;
            return (
              <button
                key={item.value}
                ref={setBtnRef(item.value)}
                type="button"
                role="tab"
                aria-selected={active}
                className="st-btn"
                onClick={() => onChange(item.value)}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          className={`st-active-layer ${ready ? "st-ready" : ""}`}
          style={{ clipPath: clip }}
          aria-hidden="true"
        >
          {items.map((item) => (
            <span key={item.value} className="st-btn st-btn-active">
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
