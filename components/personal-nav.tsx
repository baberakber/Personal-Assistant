"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { fetchJsonCached } from "@/lib/clientJsonCache";

const personalLinks = [
  { href: "/dashboard/personal", label: "Overview", exact: true },
  { href: "/dashboard/personal/notes", label: "Notes" },
  { href: "/dashboard/personal/expenses", label: "Expenses" },
  { href: "/dashboard/personal/budgets", label: "Budgets" },
  { href: "/dashboard/personal/subscriptions", label: "Subscriptions" },
  { href: "/dashboard/personal/savings-goals", label: "Savings Goals" },
  { href: "/dashboard/personal/ideas", label: "Ideas" },
  { href: "/dashboard/personal/loans", label: "Loans" },
  { href: "/dashboard/personal/card-payments", label: "Card Payments" },
  { href: "/dashboard/personal/expiry-dates", label: "Expiry Dates" },
  { href: "/dashboard/personal/reminders", label: "Reminders" },
];

export default function PersonalNav() {
  const pathname = usePathname();

  useEffect(() => {
    const run = () => {
      void Promise.allSettled([
        fetchJsonCached<unknown>("personal:overview", "/api/personal/overview"),
        fetchJsonCached<unknown>("personal:expenses", "/api/personal/expenses"),
        fetchJsonCached<unknown>("personal:notes", "/api/personal/notes"),
        fetchJsonCached<unknown>("personal:budgets", "/api/personal/budgets"),
        fetchJsonCached<unknown>("personal:subscriptions", "/api/personal/subscriptions"),
        fetchJsonCached<unknown>("personal:savings-goals", "/api/personal/savings-goals"),
        fetchJsonCached<unknown>("personal:ideas", "/api/personal/notes?category=Ideas"),
        fetchJsonCached<unknown>("personal:loans", "/api/personal/loans"),
        fetchJsonCached<unknown>("personal:card-payments", "/api/personal/card-payments"),
        fetchJsonCached<unknown>("personal:expiry-dates", "/api/personal/cards"),
        fetchJsonCached<unknown>("personal:reminders", "/api/personal/reminders"),
        fetchJsonCached<unknown>("personal:tasks", "/api/personal/tasks"),
        fetchJsonCached<unknown>("personal:habits", "/api/personal/habits"),
        fetchJsonCached<unknown>("personal:health", "/api/personal/health"),
      ]);
    };
    if (typeof requestIdleCallback !== "undefined") {
      const id = requestIdleCallback(run, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const t = setTimeout(run, 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <nav
      className="flex flex-col gap-1 border-r border-[var(--border)] pr-4"
      aria-label="Personal section"
    >
      {personalLinks.map((l) => {
        const isActive = l.exact ? pathname === l.href : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            prefetch={true}
            scroll={false}
            className={`nav-pill w-full inline-flex items-center justify-start ${
              isActive ? "nav-pill-active" : "nav-pill-inactive"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
