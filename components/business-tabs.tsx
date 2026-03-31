"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useEffect } from "react";
import { fetchJsonCached } from "@/lib/clientJsonCache";

const tabs = [
  { href: "overview", label: "Overview" },
  { href: "investments", label: "Investments" },
  { href: "initial-expense", label: "Initial Expense" },
  { href: "assets", label: "Assets" },
  { href: "fixed-costs", label: "Fixed Costs" },
  { href: "expenses", label: "Expenses" },
  { href: "incomes", label: "Income" },
  { href: "cash-flow", label: "Cash Flow" },
  { href: "profit-loss", label: "Profit & Loss" },
  { href: "analytics", label: "Analytics" },
];

export default function BusinessTabs() {
  const params = useParams();
  const pathname = usePathname();
  const id = params.id as string;
  const base = `/dashboard/business/${id}`;
  const current = pathname.replace(base, "").replace(/^\//, "") || "overview";

  // Warm up the JSON caches for other subtabs so switching feels instant.
  // Deferred so the current subtab's critical request isn't starved.
  useEffect(() => {
    const run = () => {
      void Promise.allSettled([
        fetchJsonCached(`biz:expenses:${id}`, `/api/expenses?businessId=${id}`),
        fetchJsonCached(`biz:incomes:${id}`, `/api/incomes?businessId=${id}`),
        fetchJsonCached(`biz:budgets:${id}`, `/api/budgets?businessId=${id}`),
        fetchJsonCached(`biz:fixed-costs:${id}`, `/api/fixed-costs?businessId=${id}`),
        fetchJsonCached(`biz:assets:${id}`, `/api/assets?businessId=${id}`),
        fetchJsonCached(`biz:investments:${id}`, `/api/investments?businessId=${id}`),
        fetchJsonCached(`biz:initial-expenses:${id}`, `/api/initial-expenses?businessId=${id}`),
        fetchJsonCached(`biz:overview:${id}`, `/api/businesses/${id}/overview`),
      ]);
    };
    if (typeof requestIdleCallback !== "undefined") {
      const handle = requestIdleCallback(run, { timeout: 2000 });
      return () => cancelIdleCallback(handle);
    }
    const t = setTimeout(run, 300);
    return () => clearTimeout(t);
  }, [id]);

  const linkClass = (active: boolean) =>
    `nav-pill ${active ? "nav-pill-active" : "nav-pill-inactive"}`;

  return (
    <nav
      className="flex flex-col gap-1 border-r border-[var(--border)] pr-4"
      aria-label="Business section"
    >
      {tabs.map((tab) => {
        const href = tab.href === "overview" ? base : `${base}/${tab.href}`;
        const isActive = current === tab.href;
        return (
          <Link
            key={tab.href}
            href={href}
            prefetch={true}
            scroll={false}
            className={`${linkClass(isActive)} w-full inline-flex items-center justify-start`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
