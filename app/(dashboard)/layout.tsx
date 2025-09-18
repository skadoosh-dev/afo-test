import Link from "next/link";
import { LayoutGrid, PieChart, Landmark, Building2, Banknote, Wallet, FileText, Users, IdCard } from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-[240px_1fr]">
      <aside className="border-r border-black/10 dark:border-white/10 p-4 space-y-4">
        <div className="text-xl font-semibold">Advani Family Office</div>
        <nav className="space-y-1 text-sm">
          <NavItem href="/" icon={<LayoutGrid size={16} />}>Dashboard</NavItem>
          <Section title="Assets">
            <NavItem href="/assets" icon={<PieChart size={16} />}>Assets</NavItem>
            <NavItem href="/loans" icon={<Banknote size={16} />}>Loans</NavItem>
            <NavItem href="/distributions" icon={<Wallet size={16} />}>Distributions</NavItem>
          </Section>
          <Section title="Real Estate">
            <NavItem href="/real-estate" icon={<Building2 size={16} />}>Properties</NavItem>
            <NavItem href="/rentals" icon={<Wallet size={16} />}>Rentals</NavItem>
          </Section>
          <Section title="Operations">
            <NavItem href="/entities" icon={<Landmark size={16} />}>Entities</NavItem>
            <NavItem href="/bank-accounts" icon={<Landmark size={16} />}>Bank Accounts</NavItem>
            <NavItem href="/crypto" icon={<Wallet size={16} />}>Crypto Wallets</NavItem>
            <NavItem href="/financials" icon={<PieChart size={16} />}>Financials</NavItem>
            <NavItem href="/filings" icon={<FileText size={16} />}>Filings</NavItem>
            <NavItem href="/team" icon={<Users size={16} />}>Team</NavItem>
            <NavItem href="/identities" icon={<IdCard size={16} />}>Identities</NavItem>
          </Section>
        </nav>
      </aside>
      <main className="p-6">{children}</main>
    </div>
  );
}

function NavItem({ href, icon, children }: { href: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2 px-2 py-2 rounded hover:bg-black/5 dark:hover:bg-white/10">
      {icon}
      <span>{children}</span>
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <div className="px-2 text-xs uppercase tracking-wide text-black/60 dark:text-white/60 mb-1">{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}


