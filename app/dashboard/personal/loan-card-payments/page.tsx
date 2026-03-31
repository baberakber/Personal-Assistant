"use client";

import { useState } from "react";

export default function LoanAndCardPaymentsPage() {
  const [showInfo, setShowInfo] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="page-heading">Loan & card payments</h1>
          <p className="text-sm text-[var(--muted)]">
            Use this section to track your personal loan EMIs and debit / credit card payments.
            You can connect these later to your budgets and reminders.
          </p>
        </div>
      </div>

      {showInfo && (
        <div className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="section-heading mb-2">Coming soon</h2>
              <p className="text-sm text-[var(--muted)]">
                The basic reminders for card <strong>expiry dates</strong> and general{" "}
                <strong>Reminders</strong> are already available in the tabs above. This page is a
                placeholder for a richer flow where you can define EMI schedules, link them to bank
                accounts and see upcoming payments in your dashboard.
              </p>
            </div>
            <button
              type="button"
              className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
              onClick={() => setShowInfo(false)}
            >
              Hide
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

