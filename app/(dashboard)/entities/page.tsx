"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Edit2, Trash2, FileText, X, Check, ChevronDown } from "lucide-react";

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

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof Entity>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showFormStatusDropdown, setShowFormStatusDropdown] = useState(false);
  const [showFormTypeDropdown, setShowFormTypeDropdown] = useState(false);
  const [showFormJurisdictionDropdown, setShowFormJurisdictionDropdown] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Entity | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Entity>>({
    name: "",
    type: "",
    status: "",
    jurisdiction: "",
    established_date: null,
    notes: "",
  });


  useEffect(() => {
    void fetchEntities();
  }, []);

  useEffect(() => {
    function handleClickOutside() {
      setShowStatusDropdown(false);
      setShowTypeDropdown(false);
      setShowFormStatusDropdown(false);
      setShowFormTypeDropdown(false);
      setShowFormJurisdictionDropdown(false);
    }
    
    if (showStatusDropdown || showTypeDropdown || showFormStatusDropdown || showFormTypeDropdown || showFormJurisdictionDropdown) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 200);
      
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showStatusDropdown, showTypeDropdown, showFormStatusDropdown, showFormTypeDropdown, showFormJurisdictionDropdown]);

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


  function CustomDropdown({ 
    value, 
    onChange, 
    options, 
    placeholder, 
    isOpen, 
    onToggle 
  }: {
    value: string;
    onChange: (value: string) => void;
    options: string[];
    placeholder: string;
    isOpen: boolean;
    onToggle: () => void;
  }) {
    const filteredOptions = options.filter(option => 
      option.toLowerCase().includes(value.toLowerCase())
    );

    const handleOptionSelect = (option: string) => {
      onChange(option);
      onToggle();
    };

    return (
      <div className="relative">
        <div className="relative">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={placeholder}
            autoComplete="off"
          />
          <button
            type="button"
            onClick={onToggle}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100"
            title="Select from existing"
          >
            <ChevronDown size={16} />
          </button>
        </div>
        
        {isOpen && (
          <div className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-lg">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleOptionSelect(option)}
                  className="w-full px-3 py-2 text-left text-white hover:bg-gray-700 flex items-center justify-between first:rounded-t-lg last:rounded-b-lg"
                >
                  <span>{option}</span>
                  {value === option && <Check size={16} className="text-green-400" />}
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-gray-400 text-sm">
                Type anything you want - no restrictions!
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  function resetForm() {
    setEditing(null);
    setForm({
      name: "",
      type: "",
      status: "",
      jurisdiction: "",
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

  function onDelete(id: string) {
    setDeletingId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    const res = await fetch(`/api/entities?id=${deletingId}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    setShowDeleteModal(false);
    setDeletingId(null);
    void fetchEntities();
    void fetchSummary();
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeletingId(null);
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
            <div className="w-40">
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All", "Active", "Inactive", "Pending", "Suspended"]}
                placeholder="Status: All"
                isOpen={showStatusDropdown}
                onToggle={() => setShowStatusDropdown(!showStatusDropdown)}
              />
            </div>
            <div className="w-40">
              <CustomDropdown
                value={typeFilter}
                onChange={setTypeFilter}
                options={["All", "LLC", "Corporation", "Partnership", "Trust", "Foundation"]}
                placeholder="Type: All"
                isOpen={showTypeDropdown}
                onToggle={() => setShowTypeDropdown(!showTypeDropdown)}
              />
            </div>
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-black rounded-lg w-full max-w-md max-h-[90vh] relative overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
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

            <div className="flex-1 overflow-y-auto p-6 pt-4">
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
                      type="text"
                      value={form.type ?? ""}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Type any entity type"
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
                        {getUniqueEntityTypes().map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, type });
                              setShowFormTypeDropdown(false);
                            }}
                            className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                          >
                            {type}
                          </button>
                        ))}
                        {getUniqueEntityTypes().length === 0 && (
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
                        {getUniqueEntityStatuses().map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, status });
                              setShowFormStatusDropdown(false);
                            }}
                            className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                          >
                            {status}
                          </button>
                        ))}
                        {getUniqueEntityStatuses().length === 0 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">No existing statuses</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Jurisdiction</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={form.jurisdiction ?? ""}
                      onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
                      className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Type any jurisdiction"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormJurisdictionDropdown(!showFormJurisdictionDropdown)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      title="Show existing jurisdictions"
                    >
                      <ChevronDown size={16} className={`transition-transform ${showFormJurisdictionDropdown ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                  {showFormJurisdictionDropdown && (
                    <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Jurisdictions:</div>
                      <div className="flex flex-wrap gap-1">
                        {getUniqueJurisdictions().map((jurisdiction) => (
                          <button
                            key={jurisdiction}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, jurisdiction });
                              setShowFormJurisdictionDropdown(false);
                            }}
                            className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                          >
                            {jurisdiction}
                          </button>
                        ))}
                        {getUniqueJurisdictions().length === 0 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">No existing jurisdictions</span>
                        )}
                      </div>
                    </div>
                  )}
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

              </form>
            </div>

            <div className="p-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
              <div className="flex gap-3">
                <button 
                  type="submit" 
                  onClick={onSubmit}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
                >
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
              Are you sure you want to delete this entity? This action cannot be undone.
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


