import PersonalNav from "@/components/personal-nav";
import PersonalCurrencySelector from "@/components/personal-currency-selector";

export default function PersonalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row gap-6">
      <aside className="w-full sm:w-[25%] shrink-0">
        <div className="sticky top-6 self-start">
          <PersonalNav />
        </div>
      </aside>
      <section className="flex-1 min-w-0 sm:w-[75%]">
        <div className="flex justify-end mb-4">
          <PersonalCurrencySelector />
        </div>
        {children}
      </section>
    </div>
  );
}
