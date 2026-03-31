import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import BusinessTabs from "@/components/business-tabs";
import Link from "next/link";

export default async function BusinessIdLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.id) notFound();
  const { id } = await params;
  const business = await prisma.business.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!business) notFound();
  return (
    <div className="flex flex-col sm:flex-row gap-6">
      <aside className="w-full sm:w-[25%] shrink-0">
        <div className="sticky top-6 self-start">
          <BusinessTabs />
        </div>
      </aside>
      <section className="flex-1 min-w-0 sm:w-[75%]">
        <div className="flex items-center justify-between mb-5">
          <div>
            <Link
              href="/dashboard/business"
              className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:underline"
            >
              ← Businesses
            </Link>
            <h1 className="page-heading mt-1">{business.name}</h1>
            <p className="text-[var(--muted)] text-sm mt-0.5">{business.currency}</p>
          </div>
        </div>
        {children}
      </section>
    </div>
  );
}
