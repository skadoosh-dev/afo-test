"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, Plus, Edit2, Trash2, ExternalLink, X, Check, ChevronDown, DollarSign, TrendingUp } from "lucide-react";

type SortOrder = "asc" | "desc";

type Asset = {
  id: string;
  entity_id?: string | null;
  name: string;
  asset_type: string;
  status: string;
  current_value: number;
  initial_value?: number | null;
  agreement_url?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  entity?: { name: string } | null;
};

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

export default function AssetsPage() {

  const [assets, setAssets] = useState<Asset[]>([]);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof Asset>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showFormStatusDropdown, setShowFormStatusDropdown] = useState(false);
  const [showFormTypeDropdown, setShowFormTypeDropdown] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Asset>>({
    name: "",
    asset_type: "",
    status: "",
    current_value: undefined,
    initial_value: undefined,
    agreement_url: "",
    notes: "",
    entity_id: "",
  });

  const [showEntityForm, setShowEntityForm] = useState(false);
  const [entityForm, setEntityForm] = useState<Partial<Entity>>({
    name: "",
    type: "",
    status: "Active",
    jurisdiction: "Delaware",
    established_date: null,
    notes: "",
  });


  useEffect(() => {
    void Promise.all([fetchAssets(), fetchEntities()]);
  }, []);

  useEffect(() => {
    function handleClickOutside() {
      setShowStatusDropdown(false);
      setShowTypeDropdown(false);
      setShowFormStatusDropdown(false);
      setShowFormTypeDropdown(false);
    }
    
    if (showStatusDropdown || showTypeDropdown || showFormStatusDropdown || showFormTypeDropdown) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 200);
      
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showStatusDropdown, showTypeDropdown, showFormStatusDropdown, showFormTypeDropdown]);

  async function fetchAssets() {
    const res = await fetch("/api/assets", { cache: "no-store" });
    if (!res.ok) {
      console.error("/api/assets error", await res.text());
      setAssets([]);
      return;
    }
    const data = (await res.json()) as unknown;
    const rows = Array.isArray(data) ? (data as Array<Asset & { entity_name?: string | null }>) : [];
    setAssets(rows.map((r) => ({ ...r, entity: r.entity_name ? { name: r.entity_name } : null })));
  }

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

  function getUniqueAssetTypes(): string[] {
    const types = new Set<string>();
    assets.forEach(asset => {
      if (asset.asset_type) types.add(asset.asset_type);
    });
    return Array.from(types).sort();
  }

  function getUniqueAssetStatuses(): string[] {
    const statuses = new Set<string>();
    assets.forEach(asset => {
      if (asset.status) statuses.add(asset.status);
    });
    return Array.from(statuses).sort();
  }

  function getUniqueEntityTypes(): string[] {
    const types = new Set<string>();
    entities.forEach(entity => {
      if (entity.type) types.add(entity.type);
    });
    return Array.from(types).sort();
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
      asset_type: "",
      status: "",
      current_value: undefined,
      initial_value: undefined,
      agreement_url: "",
      notes: "",
      entity_id: "",
    });
    setShowEntityForm(false);
    setEntityForm({
      name: "",
      type: "",
      status: "Active",
      jurisdiction: "Delaware",
      established_date: null,
      notes: "",
    });
  }

  function onEdit(a: Asset) {
    setEditing(a);
    setForm({
      name: a.name,
      asset_type: a.asset_type,
      status: a.status,
      current_value: a.current_value ?? 0,
      initial_value: a.initial_value ?? 0,
      agreement_url: a.agreement_url ?? "",
      notes: a.notes ?? "",
      entity_id: a.entity_id ?? "",
    });
    setShowModal(true);
  }

  function onDelete(id: string) {
    setDeletingId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    const res = await fetch(`/api/assets?id=${deletingId}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    setShowDeleteModal(false);
    setDeletingId(null);
    void fetchAssets();
    void fetchSummary();
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeletingId(null);
  }

  async function onCreateEntity() {
    if (!entityForm.name || !entityForm.type) {
      alert("Please fill in all required fields (Name and Type)");
      return;
    }

    const payload: Partial<Entity> = {
      ...entityForm,
      established_date: entityForm.established_date || null,
      notes: entityForm.notes || null,
    };

    const res = await fetch("/api/entities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    
    if (!res.ok) {
      console.error(await res.text());
      alert("Failed to create entity. Please try again.");
      return;
    }

    const newEntity = await res.json();
    setEntities([...entities, newEntity]);
    setForm({ ...form, entity_id: newEntity.id });
    setShowEntityForm(false);
    setEntityForm({
      name: "",
      type: "",
      status: "Active",
      jurisdiction: "Delaware",
      established_date: null,
      notes: "",
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<Asset> = {
      ...form,
      current_value: form.current_value ?? 0,
      initial_value: form.initial_value ?? null,
      agreement_url: form.agreement_url || null,
      notes: form.notes || null,
      entity_id: form.entity_id || null,
    };

    const res = await fetch("/api/assets", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...payload, id: editing.id } : payload),
    });
    if (!res.ok) {
      console.error(await res.text());
    }
    setShowModal(false);
    resetForm();
    void fetchAssets();
    void fetchSummary();
  }

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const arr = assets.filter((a) => {
      const okSearch = !s || a.name.toLowerCase().includes(s);
      const okStatus = statusFilter === "All" || a.status === statusFilter;
      const okType = typeFilter === "All" || a.asset_type === typeFilter;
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
  }, [assets, searchTerm, statusFilter, typeFilter, sortBy, sortOrder]);

  const [serverTotalActive, setServerTotalActive] = useState<number>(0);
  async function fetchSummary() {
    try {
      const res = await fetch("/api/assets/summary", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { total_active_value?: number };
      setServerTotalActive(Number(json.total_active_value ?? 0));
    } catch {}
  }
  useEffect(() => {
    void fetchSummary();
  }, []);
  const activeCount = useMemo(() => filtered.filter((a) => a.status === "Active").length, [filtered]);
  const soldCount = useMemo(
    () => filtered.filter((a) => a.status === "Sold" || a.status === "Inactive").length,
    [filtered]
  );

  function formatCompactCurrency(n: number): string {
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 100_000) return `$${Math.round(n / 1_000)}K`;
    return `$${n.toLocaleString()}`;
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Assets</h1>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Asset
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard label="Total Active Value" value={formatCompactCurrency(serverTotalActive)} icon={<DollarSign size={20} />} />
        <KpiCard label="Active Assets" value={String(activeCount)} icon={<TrendingUp size={20} />} />
        <KpiCard label="Realized Exits" value={String(soldCount)} icon={<ExternalLink size={20} />} />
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
            <div className="text-sm text-black/60 dark:text-white/60 flex items-center">Showing {filtered.length} assets</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="w-40">
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All", "Active", "Inactive", "Pending", "Sold", "Transferred"]}
                placeholder="Status: All"
                isOpen={showStatusDropdown}
                onToggle={() => setShowStatusDropdown(!showStatusDropdown)}
              />
            </div>
            <div className="w-40">
              <CustomDropdown
                value={typeFilter}
                onChange={setTypeFilter}
                options={["All", "Real Estate", "Stocks", "Bonds", "Commodities", "Cryptocurrency", "Private Equity", "Hedge Funds"]}
                placeholder="Type: All"
                isOpen={showTypeDropdown}
                onToggle={() => setShowTypeDropdown(!showTypeDropdown)}
              />
            </div>
            <select
              value={`${String(sortBy)}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field as keyof Asset);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="name-asc">Sort: Name A-Z</option>
              <option value="name-desc">Sort: Name Z-A</option>
              <option value="current_value-desc">Sort: Value High-Low</option>
              <option value="current_value-asc">Sort: Value Low-High</option>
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
                <th className="text-left p-4 font-medium">Asset</th>
                <th className="text-left p-4 font-medium">Current Value</th>
                <th className="text-left p-4 font-medium">Type</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Entity</th>
                <th className="text-left p-4 font-medium">Agreement</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr
                  key={a.id}
                  className="border-t border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {a.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{a.name}</div>
                        {a.notes ? (
                          <div className="text-sm text-black/60 dark:text-white/60">{a.notes}</div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">${a.current_value.toLocaleString()}</div>
                    {a.initial_value ? (
                      <div className="text-sm text-black/60 dark:text-white/60">Initial: ${a.initial_value.toLocaleString()}</div>
                    ) : null}
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm">{a.asset_type}</span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        a.status === "Active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : a.status === "Sold"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{a.entity?.name ?? "N/A"}</td>
                  <td className="p-4">
                    {a.agreement_url ? (
                      <a
                        href={a.agreement_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <ExternalLink size={16} />
                      </a>
                    ) : (
                      <span className="text-black/40 dark:text-white/40">—</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onEdit(a)} className="p-1 text-black/60 dark:text-white/60 hover:text-blue-600">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(a.id)} className="p-1 text-black/60 dark:text-white/60 hover:text-red-600">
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
              <h2 className="text-lg font-semibold">{editing ? "Edit Asset" : "Add New Asset"}</h2>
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
                <label className="block text-sm font-medium mb-1">Asset Name</label>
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
                      value={form.asset_type ?? ""}
                      onChange={(e) => setForm({ ...form, asset_type: e.target.value })}
                      className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Type any asset type"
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
                        {getUniqueAssetTypes().map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, asset_type: type });
                              setShowFormTypeDropdown(false);
                            }}
                            className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-800"
                          >
                            {type}
                          </button>
                        ))}
                        {getUniqueAssetTypes().length === 0 && (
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
                        {getUniqueAssetStatuses().map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, status });
                              setShowFormStatusDropdown(false);
                            }}
                            className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-800"
                          >
                            {status}
                          </button>
                        ))}
                        {getUniqueAssetStatuses().length === 0 && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">No existing statuses</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Current Value</label>
                  <input
                    type="number"
                    value={form.current_value ?? ""}
                    onChange={(e) => setForm({ ...form, current_value: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Initial Value</label>
                  <input
                    type="number"
                    value={form.initial_value ?? ""}
                    onChange={(e) => setForm({ ...form, initial_value: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium">Entity</label>
                  <button
                    type="button"
                    onClick={() => setShowEntityForm(!showEntityForm)}
                    className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    {showEntityForm ? "Select Existing" : "Create New"}
                  </button>
                </div>
                
                {showEntityForm ? (
                  <div className="space-y-3 p-4 border border-black/10 dark:border-white/10 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Create New Entity</div>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Entity Name</label>
                        <input
                          value={entityForm.name}
                          onChange={(e) => setEntityForm({ ...entityForm, name: e.target.value })}
                          className="w-full px-2 py-1 text-sm border border-black/20 dark:border-white/20 rounded bg-white dark:bg-black focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium mb-1">Type</label>
                          <div className="relative">
                            <input
                              list="entity-types"
                              value={entityForm.type}
                              onChange={(e) => setEntityForm({ ...entityForm, type: e.target.value })}
                              className="w-full px-2 py-1 text-sm border border-black/20 dark:border-white/20 rounded bg-white dark:bg-black focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
                              placeholder="Select or enter entity type"
                              required
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                              <svg className="w-3 h-3 text-black/40 dark:text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                          <label className="block text-xs font-medium mb-1">Jurisdiction</label>
                          <div className="relative">
                            <input
                              list="jurisdictions"
                              value={entityForm.jurisdiction}
                              onChange={(e) => setEntityForm({ ...entityForm, jurisdiction: e.target.value })}
                              className="w-full px-2 py-1 text-sm border border-black/20 dark:border-white/20 rounded bg-white dark:bg-black focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
                              placeholder="Select or enter jurisdiction"
                              required
                            />
                            <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                              <svg className="w-3 h-3 text-black/40 dark:text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium mb-1">Established Date</label>
                        <input
                          type="date"
                          value={entityForm.established_date ?? ""}
                          onChange={(e) => setEntityForm({ ...entityForm, established_date: e.target.value || null })}
                          className="w-full px-2 py-1 text-sm border border-black/20 dark:border-white/20 rounded bg-white dark:bg-black"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium mb-1">Notes</label>
                        <textarea
                          value={entityForm.notes ?? ""}
                          onChange={(e) => setEntityForm({ ...entityForm, notes: e.target.value })}
                          className="w-full px-2 py-1 text-sm border border-black/20 dark:border-white/20 rounded bg-white dark:bg-black"
                          rows={2}
                        />
                      </div>
                      
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={onCreateEntity}
                          className="flex-1 px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          Create Entity
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowEntityForm(false)}
                          className="flex-1 px-3 py-1 text-xs bg-gray-200 dark:bg-gray-700 text-black dark:text-white rounded hover:bg-gray-300 dark:hover:bg-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <select
                    value={form.entity_id ?? ""}
                    onChange={(e) => setForm({ ...form, entity_id: e.target.value })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    required
                  >
                    <option value="">Select Entity</option>
                    {entities.map((en) => (
                      <option key={en.id} value={en.id}>
                        {en.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Agreement URL</label>
                <input
                  value={form.agreement_url ?? ""}
                  onChange={(e) => setForm({ ...form, agreement_url: e.target.value })}
                  className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                />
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
                  {editing ? "Update Asset" : "Add Asset"}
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
              Are you sure you want to delete this asset? This action cannot be undone.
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


