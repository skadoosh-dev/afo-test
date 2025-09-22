"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Plus, Edit2, Trash2, DollarSign, TrendingUp, Calendar, X, ChevronDown } from "lucide-react";

type SortOrder = "asc" | "desc";

type Distribution = {
  id: string;
  name: string;
  type: string;
  amount: number;
  status: string;
  date: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
};

export default function DistributionsPage() {
  const [distributions, setDistributions] = useState<Distribution[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof Distribution>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showFormStatusDropdown, setShowFormStatusDropdown] = useState(false);
  const [showFormTypeDropdown, setShowFormTypeDropdown] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Distribution | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Distribution>>({
    name: "",
    type: "",
    amount: undefined,
    status: "",
    date: "",
    description: "",
  });

  const [summary, setSummary] = useState({
    total_cash_value: 0,
    active_distributions: 0,
    total_distributions: 0,
    next_distribution: null as string | null
  });

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/distributions/summary", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as typeof summary;
      setSummary({
        total_cash_value: Number(json.total_cash_value || 0),
        active_distributions: Number(json.active_distributions || 0),
        total_distributions: Number(json.total_distributions || 0),
        next_distribution: json.next_distribution
      });
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  }, []);

  useEffect(() => {
    void Promise.all([fetchDistributions(), fetchSummary()]);
  }, [fetchSummary]);

  useEffect(() => {
    function handleClickOutside() {
      setShowFormStatusDropdown(false);
      setShowFormTypeDropdown(false);
    }
    
    if (showFormStatusDropdown || showFormTypeDropdown) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 200);
      
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showFormStatusDropdown, showFormTypeDropdown]);

  async function fetchDistributions() {
    const res = await fetch("/api/distributions", { cache: "no-store" });
    if (!res.ok) {
      console.error("/api/distributions error", await res.text());
      setDistributions([]);
      return;
    }
    const data = (await res.json()) as unknown;
    setDistributions(Array.isArray(data) ? (data as Distribution[]) : []);
  }

  function getUniqueTypes(): string[] {
    const types = new Set<string>();
    distributions.forEach(distribution => {
      if (distribution.type) types.add(distribution.type);
    });
    return Array.from(types).sort();
  }

  function getUniqueStatuses(): string[] {
    const statuses = new Set<string>();
    distributions.forEach(distribution => {
      if (distribution.status) statuses.add(distribution.status);
    });
    return Array.from(statuses).sort();
  }

  function resetForm() {
    setEditing(null);
    setForm({
      name: "",
      type: "",
      amount: undefined,
      status: "",
      date: "",
      description: "",
    });
  }

  function onEdit(distribution: Distribution) {
    setEditing(distribution);
    setForm({
      name: distribution.name,
      type: distribution.type,
      amount: distribution.amount,
      status: distribution.status,
      date: distribution.date,
      description: distribution.description ?? "",
    });
    setShowModal(true);
  }

  function onDelete(id: string) {
    setDeletingId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    const res = await fetch(`/api/distributions?id=${deletingId}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    setShowDeleteModal(false);
    setDeletingId(null);
    void fetchDistributions();
    void fetchSummary();
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeletingId(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<Distribution> = {
      ...form,
      amount: form.amount ?? 0,
      description: form.description || null,
    };

    const res = await fetch("/api/distributions", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...payload, id: editing.id } : payload),
    });
    if (!res.ok) {
      console.error(await res.text());
    }
    setShowModal(false);
    resetForm();
    void fetchDistributions();
    void fetchSummary();
  }

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const arr = distributions.filter((d) => {
      const okSearch = !s || 
        d.name.toLowerCase().includes(s) ||
        (d.description && d.description.toLowerCase().includes(s));
      const okStatus = statusFilter === "All" || d.status === statusFilter;
      const okType = typeFilter === "All" || d.type === typeFilter;
      return okSearch && okStatus && okType;
    });

    return arr.sort((a, b) => {
      const av = (a[sortBy] as unknown) ?? "";
      const bv = (b[sortBy] as unknown) ?? "";
      let res = 0;
      if (typeof av === "number" && typeof bv === "number") res = av - bv;
      else res = String(av).localeCompare(String(bv));
      return sortOrder === "asc" ? res : -res;
    });
  }, [distributions, searchTerm, statusFilter, typeFilter, sortBy, sortOrder]);

  function formatCurrency(n: number): string {
    return `$${n.toLocaleString()}`;
  }

  function formatDate(dateStr: string | null): string {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString('en-US', {
      day: '2-digit',
      month: '2-digit', 
      year: 'numeric'
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Distributions</h1>
          <p className="text-sm text-gray-400 mt-1">Track and manage distribution payments and allocations</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Distribution
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard label="Total Cash Value" value={formatCurrency(summary.total_cash_value)} icon={<DollarSign size={20} />} />
        <KpiCard label="Active Distributions" value={String(summary.active_distributions)} icon={<TrendingUp size={20} />} />
        <KpiCard label="Total Distributions" value={String(summary.total_distributions)} icon={<TrendingUp size={20} />} />
        <KpiCard label="Next Distribution" value={summary.next_distribution || "—"} icon={<Calendar size={20} />} />
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40 dark:text-white/40" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or description..."
                className="pl-10 pr-4 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="text-sm text-black/60 dark:text-white/60 flex items-center">Showing {filtered.length} distributions</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="All">Status: All</option>
              {getUniqueStatuses().map((s: string) => (
                <option key={s} value={s}>{`Status: ${s}`}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="All">Type: All</option>
              {getUniqueTypes().map((t: string) => (
                <option key={t} value={t}>{`Type: ${t}`}</option>
              ))}
            </select>
            <select
              value={`${String(sortBy)}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field as keyof Distribution);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="name-asc">Sort: Name A-Z</option>
              <option value="name-desc">Sort: Name Z-A</option>
              <option value="amount-desc">Sort: Amount High-Low</option>
              <option value="amount-asc">Sort: Amount Low-High</option>
              <option value="date-desc">Sort: Date Newest</option>
              <option value="date-asc">Sort: Date Oldest</option>
            </select>
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("All");
                setTypeFilter("All");
                setSortBy("name");
                setSortOrder("asc");
              }}
              className="px-3 py-2 text-sm text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-black/5 dark:bg-white/5">
              <tr>
                <th className="text-left p-4 font-medium">Distribution</th>
                <th className="text-left p-4 font-medium">Type</th>
                <th className="text-left p-4 font-medium">Amount</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Date</th>
                <th className="text-left p-4 font-medium">Description</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((distribution) => (
                <tr
                  key={distribution.id}
                  className="border-t border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {distribution.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{distribution.name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm">{distribution.type}</span>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{distribution.type === "Cash" ? formatCurrency(distribution.amount) : `${distribution.amount.toLocaleString()} shares`}</div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        distribution.status === "Active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : distribution.status === "Submitted"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : distribution.status === "Completed"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {distribution.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{formatDate(distribution.date)}</td>
                  <td className="p-4 text-sm">{distribution.description || "—"}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onEdit(distribution)} className="p-1 text-black/60 dark:text-white/60 hover:text-blue-600">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(distribution.id)} className="p-1 text-black/60 dark:text-white/60 hover:text-red-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal ? (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-black rounded-lg w-full max-w-md max-h-[90vh] relative overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <h2 className="text-lg font-semibold">{editing ? "Edit Distribution" : "Add New Distribution"}</h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 pt-4">
              <form onSubmit={onSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Distribution Name</label>
                  <input
                    value={form.name ?? ""}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.type ?? ""}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type any distribution type"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormTypeDropdown(!showFormTypeDropdown)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        title="Show existing types"
                      >
                        <ChevronDown size={16} className={`transition-transform ${showFormTypeDropdown ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {showFormTypeDropdown && (
                      <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Types:</div>
                        <div className="flex flex-wrap gap-1">
                          {getUniqueTypes().map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, type });
                                setShowFormTypeDropdown(false);
                              }}
                              className="px-2 py-1 text-xs bg-black text-white rounded hover:bg-gray-800"
                            >
                              {type}
                            </button>
                          ))}
                          {getUniqueTypes().length === 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No existing types</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Status</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.status ?? ""}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type any status"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormStatusDropdown(!showFormStatusDropdown)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        title="Show existing statuses"
                      >
                        <ChevronDown size={16} className={`transition-transform ${showFormStatusDropdown ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {showFormStatusDropdown && (
                      <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Statuses:</div>
                        <div className="flex flex-wrap gap-1">
                          {getUniqueStatuses().map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, status });
                                setShowFormStatusDropdown(false);
                              }}
                              className="px-2 py-1 text-xs bg-black text-white rounded hover:bg-gray-800"
                            >
                              {status}
                            </button>
                          ))}
                          {getUniqueStatuses().length === 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No existing statuses</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Amount</label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.amount ?? ""}
                      onChange={(e) => setForm({ ...form, amount: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Date</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    value={form.description ?? ""}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    rows={3}
                  />
                </div>

              </form>
            </div>

            <div className="p-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
              <div className="flex gap-3">
                <button 
                  type="submit" 
                  onClick={onSubmit}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
                >
                  {editing ? "Update Distribution" : "Add Distribution"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 text-black dark:text-white py-2 px-4 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {showDeleteModal ? (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-black rounded-lg p-6 w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Confirm Delete</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete this distribution? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={cancelDelete}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function KpiCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-black/60 dark:text-white/60">{label}</div>
        <div className="text-black/40 dark:text-white/40">{icon}</div>
      </div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
