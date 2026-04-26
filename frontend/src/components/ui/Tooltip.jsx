import React, { useState, useRef, useEffect } from 'react';

export default function Tooltip({ content, children, placement = 'top' }) {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);

  const computePosition = () => {
    if (!triggerRef.current || !tooltipRef.current) return;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const gap = 8;
    let top = 0;
    let left = 0;

    // Try requested placement, fall back if no room
    const resolvedPlacement =
      placement === 'top' && triggerRect.top - tooltipRect.height - gap < 0
        ? 'bottom'
        : placement === 'bottom' &&
          triggerRect.bottom + tooltipRect.height + gap > window.innerHeight
        ? 'top'
        : placement;

    if (resolvedPlacement === 'top') {
      top = triggerRect.top - tooltipRect.height - gap + window.scrollY;
      left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2 + window.scrollX;
    } else if (resolvedPlacement === 'bottom') {
      top = triggerRect.bottom + gap + window.scrollY;
      left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2 + window.scrollX;
    } else if (resolvedPlacement === 'left') {
      top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2 + window.scrollY;
      left = triggerRect.left - tooltipRect.width - gap + window.scrollX;
    } else {
      // right
      top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2 + window.scrollY;
      left = triggerRect.right + gap + window.scrollX;
    }

    // Clamp horizontal
    left = Math.max(8, Math.min(left, window.innerWidth - tooltipRect.width - 8));
    setPosition({ top, left });
  };

  useEffect(() => {
    if (visible) {
      computePosition();
    }
  }, [visible]);

  if (!content) return <>{children}</>;

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        className="inline-flex"
      >
        {children}
      </span>

      {visible && (
        <div
          ref={tooltipRef}
          role="tooltip"
          style={{ top: position.top, left: position.left }}
          className="fixed z-[9999] px-2.5 py-1.5 bg-surface-2 border border-border rounded-lg text-xs text-text-primary shadow-xl pointer-events-none whitespace-nowrap"
        >
          {content}
        </div>
      )}
    </>
  );
}
