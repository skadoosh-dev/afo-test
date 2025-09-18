"use client";
import { useEffect, useMemo, useState } from "react";
// Local type definitions based on database schema
import { Search, Plus, Edit2, Trash2, FileText, X } from "lucide-react";

type SortOrder = "asc" | "desc";

type Entity = {
  id: string;
  name: string;
  type: string;
  status: string;
  jurisdiction: string;
  established_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

export default function EntitiesPage() {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading] = useState(true);

  // UI state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof Entity>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Entity | null>(null);
  const [form, setForm] = useState<Partial<Entity>>({
    name: "",
    type: "",
    status: "Active",
    jurisdiction: "Delaware",
    established_date: null,
    notes: "",
  });

  // Dynamic options will be loaded from API

  useEffect(() => {
    void fetchEntities();
  }, []);

  async function fetchEntities() {
    const res = await fetch("/api/entities", { cache: "no-store" });
    if (!res.ok) {
      console.error("/api/entities error", await res.text());
      setEntities([]);
      return;
    }
    const data = (await res.json()) as unknown;
    setEntities(Array.isArray(data) ? (data as Entity[]) : []);
  }

  // Helper functions to extract unique values from existing data
  function getUniqueEntityTypes(): string[] {
    const types = new Set<string>();
    entities.forEach(entity => {
      if (entity.type) types.add(entity.type);
    });
    return Array.from(types).sort();
  }

  function getUniqueEntityStatuses(): string[] {
    const statuses = new Set<string>();
    entities.forEach(entity => {
      if (entity.status) statuses.add(entity.status);
    });
    return Array.from(statuses).sort();
  }

  function getUniqueJurisdictions(): string[] {
    const jurisdictions = new Set<string>();
    entities.forEach(entity => {
      if (entity.jurisdiction) jurisdictions.add(entity.jurisdiction);
    });
    return Array.from(jurisdictions).sort();
  }

  function resetForm() {
    setEditing(null);
    setForm({
      name: "",
      type: "",
      status: "Active",
      jurisdiction: "Delaware",
      established_date: null,
      notes: "",
    });
  }

  function onEdit(e: Entity) {
    setEditing(e);
    setForm({
      name: e.name,
      type: e.type,
      status: e.status,
      jurisdiction: e.jurisdiction,
      established_date: e.established_date,
      notes: e.notes ?? "",
    });
    setShowModal(true);
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this entity?")) return;
    const res = await fetch(`/api/entities?id=${id}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    void fetchEntities();
    void fetchSummary();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<Entity> = {
      ...form,
      established_date: form.established_date || null,
      notes: form.notes || null,
    };

    const res = await fetch("/api/entities", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...payload, id: editing.id } : payload),
    });
    if (!res.ok) {
      console.error(await res.text());
    }
    setShowModal(false);
    resetForm();
    void fetchEntities();
    void fetchSummary();
  }

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const arr = entities.filter((e) => {
      const okSearch = !s || e.name.toLowerCase().includes(s);
      const okStatus = statusFilter === "All" || e.status === statusFilter;
      const okType = typeFilter === "All" || e.type === typeFilter;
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
  }, [entities, searchTerm, statusFilter, typeFilter, sortBy, sortOrder]);

  const [summary, setSummary] = useState({
    total_entities: 0,
    active_entities: 0,
    pending_setup: 0,
    this_month: 0,
  });

  async function fetchSummary() {
    try {
      const res = await fetch("/api/entities/summary", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        total_entities?: number;
        active_entities?: number;
        pending_setup?: number;
        this_month?: number;
      };
      setSummary({
        total_entities: Number(json.total_entities ?? 0),
        active_entities: Number(json.active_entities ?? 0),
        pending_setup: Number(json.pending_setup ?? 0),
        this_month: Number(json.this_month ?? 0),
      });
    } catch {}
  }

  useEffect(() => {
    void fetchSummary();
  }, []);

  function formatDate(dateString: string | null): string {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Legal Entities</h1>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Create Entity
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard label="Total Entities" value={String(summary.total_entities)} icon={<FileText size={20} />} />
        <KpiCard label="Active Entities" value={String(summary.active_entities)} icon={<FileText size={20} />} />
        <KpiCard label="Pending Setup" value={String(summary.pending_setup)} icon={<FileText size={20} />} />
        <KpiCard label="This Month" value={String(summary.this_month)} icon={<FileText size={20} />} />
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40 dark:text-white/40" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name..."
                className="pl-10 pr-4 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="text-sm text-black/60 dark:text-white/60 flex items-center">Showing {filtered.length} entities</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="All">Status: All</option>
              {getUniqueEntityStatuses().map((s) => (
                <option key={s} value={s}>{`Status: ${s}`}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="All">Type: All</option>
              {getUniqueEntityTypes().map((t) => (
                <option key={t} value={t}>{`Type: ${t}`}</option>
              ))}
            </select>
            <select
              value={`${String(sortBy)}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field as keyof Entity);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="name-asc">Sort: Name A-Z</option>
              <option value="name-desc">Sort: Name Z-A</option>
              <option value="established_date-desc">Sort: Newest First</option>
              <option value="established_date-asc">Sort: Oldest First</option>
              <option value="status-asc">Sort: Status A-Z</option>
              <option value="status-desc">Sort: Status Z-A</option>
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
                <th className="text-left p-4 font-medium">Entity</th>
                <th className="text-left p-4 font-medium">Type</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Jurisdiction</th>
                <th className="text-left p-4 font-medium">Established</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr
                  key={e.id}
                  className="border-t border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {e.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{e.name}</div>
                        {e.notes ? (
                          <div className="text-sm text-black/60 dark:text-white/60">{e.notes}</div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm">{e.type}</span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        e.status === "Active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : e.status === "Pending Setup"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : e.status === "Inactive"
                          ? "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                          : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                      }`}
                    >
                      {e.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{e.jurisdiction}</td>
                  <td className="p-4 text-sm">{formatDate(e.established_date ?? null)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onEdit(e)} className="p-1 text-black/60 dark:text-white/60 hover:text-blue-600">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(e.id)} className="p-1 text-black/60 dark:text-white/60 hover:text-red-600">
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-black rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{editing ? "Edit Entity" : "Add New Entity"}</h2>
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

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Entity Name</label>
                <input
                  value={form.name}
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
                      list="entity-types"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                      placeholder="Select or enter entity type"
                      required
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <svg className="w-4 h-4 text-black/40 dark:text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                    <datalist id="entity-types">
                      {getUniqueEntityTypes().map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <div className="relative">
                    <input
                      list="entity-statuses"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                      placeholder="Select or enter status"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <svg className="w-4 h-4 text-black/40 dark:text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                    <datalist id="entity-statuses">
                      {getUniqueEntityStatuses().map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Jurisdiction</label>
                  <div className="relative">
                    <input
                      list="jurisdictions"
                      value={form.jurisdiction}
                      onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                      placeholder="Select or enter jurisdiction"
                      required
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                      <svg className="w-4 h-4 text-black/40 dark:text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                    <datalist id="jurisdictions">
                      {getUniqueJurisdictions().map((j) => (
                        <option key={j} value={j} />
                      ))}
                    </datalist>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Established Date</label>
                  <input
                    type="date"
                    value={form.established_date ?? ""}
                    onChange={(e) => setForm({ ...form, established_date: e.target.value || null })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  value={form.notes ?? ""}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button type="submit" className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700">
                  {editing ? "Update Entity" : "Add Entity"}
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
            </form>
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


