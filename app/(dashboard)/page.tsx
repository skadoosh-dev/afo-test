"use client";
import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function DashboardPage() {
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
  );
}


