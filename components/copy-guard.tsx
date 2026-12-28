"use client";

import type { ReactNode } from "react";

type CopyGuardProps = {
  children: ReactNode;
  className?: string;
};

// Blocks copy, cut, right-click, and drag on the wrapped text.
// Used for guests so they can read the abstract but cannot copy it.
export function CopyGuard({ children, className }: CopyGuardProps) {
  return (
    <div
      className={`select-none ${className ?? ""}`}
      onCopy={(event) => event.preventDefault()}
      onCut={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </div>
  );
}
