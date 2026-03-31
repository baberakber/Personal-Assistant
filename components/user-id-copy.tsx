"use client";

import { useState } from "react";

export default function UserIdCopy({ userId }: { userId: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(userId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-[var(--muted)] max-w-[120px] truncate" title={userId}>
        ID: …{userId.slice(-6)}
      </span>
      <button
        type="button"
        onClick={copy}
        className="text-xs text-[var(--primary)] font-medium hover:underline"
      >
        {copied ? "Copied!" : "Copy (for Telegram)"}
      </button>
    </div>
  );
}
