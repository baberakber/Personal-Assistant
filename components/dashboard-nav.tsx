"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { fetchJsonCached } from "@/lib/clientJsonCache";

export default function DashboardNav() {
  const pathname = usePathname();

  useEffect(() => {
    const run = () => {
      void fetchJsonCached("businesses:list", "/api/businesses");
      void fetchJsonCached("personal:overview", "/api/personal/overview");
      void fetchJsonCached("personal:expenses", "/api/personal/expenses");
      void fetchJsonCached("personal:notes", "/api/personal/notes");
      void fetchJsonCached("personal:budgets", "/api/personal/budgets");
      void fetchJsonCached("personal:subscriptions", "/api/personal/subscriptions");
      void fetchJsonCached("personal:savings-goals", "/api/personal/savings-goals");
      void fetchJsonCached("personal:ideas", "/api/personal/notes?category=Ideas");
      void fetchJsonCached("personal:loans", "/api/personal/loans");
      void fetchJsonCached("personal:card-payments", "/api/personal/card-payments");
      void fetchJsonCached("personal:expiry-dates", "/api/personal/cards");
      void fetchJsonCached("personal:reminders", "/api/personal/reminders");
      void fetchJsonCached("personal:tasks", "/api/personal/tasks");
      void fetchJsonCached("personal:habits", "/api/personal/habits");
      void fetchJsonCached("personal:health", "/api/personal/health");
    };
    if (typeof requestIdleCallback !== "undefined") {
      const id = requestIdleCallback(run, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const t = setTimeout(run, 300);
    return () => clearTimeout(t);
  }, []);
  const isPersonal = pathname.startsWith("/dashboard/personal");
  const isBusiness = pathname.startsWith("/dashboard/business");
  const isHome = pathname === "/dashboard";

  return (
    <nav className="flex items-center gap-1" aria-label="Main">
      <Link
        href="/dashboard"
        prefetch={true}
        scroll={false}
        className={`nav-pill ${isHome ? "nav-pill-active" : "nav-pill-inactive"}`}
      >
        Home
      </Link>
      <Link
        href="/dashboard/personal"
        prefetch={true}
        scroll={false}
        className={`nav-pill ${isPersonal ? "nav-pill-active" : "nav-pill-inactive"}`}
      >
        Personal
      </Link>
      <Link
        href="/dashboard/business"
        prefetch={true}
        scroll={false}
        className={`nav-pill ${isBusiness ? "nav-pill-active" : "nav-pill-inactive"}`}
      >
        Business
      </Link>
    </nav>
  );
}
