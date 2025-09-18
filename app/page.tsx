"use client";
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Link from "next/link";
import { LayoutGrid, PieChart, Landmark, Building2, Banknote, Wallet, FileText, Users, IdCard } from "lucide-react";

export default function Home() {
  const series = useMemo(
    () => [
      { month: "Jan", value: 2800000 },
      { month: "Feb", value: 3000000 },
      { month: "Mar", value: 3200000 },
      { month: "Apr", value: 3500000 },
      { month: "May", value: 3600000 },
      { month: "Jun", value: 3800000 },
    ],
    []
  );

  const kpis = [
    { label: "Portfolio Value", value: "$3.8M", delta: "+15.2%" },
    { label: "Active Investments", value: "200", delta: "+25" },
    { label: "Total Assets", value: "200", delta: "+50" },
    { label: "Entities", value: "22", delta: "+3" },
    { label: "Investments", value: "$3.0M" },
    { label: "Liquid Assets", value: "$327K" },
    { label: "Crypto", value: "$468K" },
    { label: "KYC Status", value: "95%" },
  ];

  const allocation = [
    { label: "Private Equity", value: 45 },
    { label: "Public Markets", value: 25 },
    { label: "Real Estate", value: 15 },
    { label: "Crypto", value: 10 },
    { label: "Cash", value: 5 },
  ];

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
      <main className="p-6">
        <div className="space-y-6">
          <h1 className="text-2xl font-semibold">Workspace</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded border border-black/10 dark:border-white/10 p-4">
                <div className="text-sm text-black/60 dark:text-white/60">{k.label}</div>
                <div className="text-2xl font-semibold mt-1">{k.value}</div>
                {k.delta && <div className="text-xs mt-1 text-emerald-600 dark:text-emerald-400">{k.delta}</div>}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="col-span-2 rounded border border-black/10 dark:border-white/10 p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-black/60 dark:text-white/60">Portfolio Value</div>
                <div className="text-xs text-emerald-600 dark:text-emerald-400">Last 6 months</div>
              </div>
              <div className="h-64 mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                    <defs>
                      <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1_000_000).toFixed(1)}M`} />
                    <Tooltip formatter={(v: number) => `$${(v / 1_000_000).toFixed(2)}M`} />
                    <Area type="monotone" dataKey="value" stroke="#0ea5e9" fillOpacity={1} fill="url(#pv)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded border border-black/10 dark:border-white/10 p-4">
              <div className="text-sm text-black/60 dark:text-white/60 mb-2">Asset Allocation</div>
              <div className="space-y-2">
                {allocation.map((a) => (
                  <div key={a.label} className="flex items-center justify-between">
                    <div className="text-sm">{a.label}</div>
                    <div className="text-sm font-medium">{a.value}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded border border-black/10 dark:border-white/10 p-4">
            <div className="text-sm text-black/60 dark:text-white/60 mb-2">Pending Items</div>
            <ul className="list-disc pl-5 space-y-2 text-sm">
              <li>3 filings due this month <span className="text-amber-600">high</span></li>
              <li>KYC review needed for 2 entities <span className="text-orange-600">medium</span></li>
            </ul>
          </div>
        </div>
      </main>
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