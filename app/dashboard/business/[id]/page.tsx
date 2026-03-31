"use client";

import { useParams } from "next/navigation";
import BusinessOverview from "@/components/business-overview";
import { getCachedJson, fetchJsonCached, setCachedJson } from "@/lib/clientJsonCache";
import { useEffect, useState } from "react";

function coerceCurrency(val: unknown): string {
  if (typeof val === "string" && val) return val;
  if (val && typeof val === "object" && "currency" in val) {
    const c = (val as { currency?: unknown }).currency;
    if (typeof c === "string" && c) return c;
  }
  return "USD";
}

export default function BusinessDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const currencyKey = `biz:currency:${id}`;
  const infoKey = `biz:info:${id}`;

  const [currency, setCurrency] = useState<string>(() =>
    coerceCurrency(getCachedJson<unknown>(currencyKey))
  );

  useEffect(() => {
    fetchJsonCached<{ currency?: string }>(infoKey, `/api/businesses/${id}`).then((b) => {
      if (typeof b?.currency === "string" && b.currency) {
        setCurrency(b.currency);
        setCachedJson(currencyKey, b.currency);
      }
    });
  }, [id, currencyKey, infoKey]);

  return <BusinessOverview businessId={id} currency={currency} />;
}
