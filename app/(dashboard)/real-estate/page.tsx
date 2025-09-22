"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Plus, Edit2, Trash2, Home, DollarSign, X, ChevronDown } from "lucide-react";

type SortOrder = "asc" | "desc";

type RealEstate = {
  id: string;
  address: string;
  location: string;
  status: string;
  estimated_price_aud?: number | null;
  estimated_price_usd?: number | null;
  heathers_share: number;
  property_type?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

export default function RealEstatePage() {
  const [properties, setProperties] = useState<RealEstate[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof RealEstate>("address");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showFormStatusDropdown, setShowFormStatusDropdown] = useState(false);
  const [showFormLocationDropdown, setShowFormLocationDropdown] = useState(false);
  const [showFormTypeDropdown, setShowFormTypeDropdown] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<RealEstate | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<RealEstate>>({
    address: "",
    location: "",
    status: "",
    estimated_price_aud: undefined,
    estimated_price_usd: undefined,
    heathers_share: 100,
    property_type: "",
    notes: "",
  });

  const [summary, setSummary] = useState({
    total_properties: 0,
    active_properties: 0,
    total_value_aud: 0,
    total_value_usd: 0
  });

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/real-estate/summary", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as typeof summary;
      setSummary({
        total_properties: Number(json.total_properties || 0),
        active_properties: Number(json.active_properties || 0),
        total_value_aud: Number(json.total_value_aud || 0),
        total_value_usd: Number(json.total_value_usd || 0)
      });
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  }, []);

  useEffect(() => {
    void Promise.all([fetchProperties(), fetchSummary()]);
  }, [fetchSummary]);

  useEffect(() => {
    function handleClickOutside() {
      setShowFormStatusDropdown(false);
      setShowFormLocationDropdown(false);
      setShowFormTypeDropdown(false);
    }
    
    if (showFormStatusDropdown || showFormLocationDropdown || showFormTypeDropdown) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 200);
      
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showFormStatusDropdown, showFormLocationDropdown, showFormTypeDropdown]);

  async function fetchProperties() {
    const res = await fetch("/api/real-estate", { cache: "no-store" });
    if (!res.ok) {
      console.error("/api/real-estate error", await res.text());
      setProperties([]);
      return;
    }
    const data = (await res.json()) as unknown;
    setProperties(Array.isArray(data) ? (data as RealEstate[]) : []);
  }

  function getUniqueLocations(): string[] {
    const locations = new Set<string>();
    properties.forEach(property => {
      if (property.location) locations.add(property.location);
    });
    return Array.from(locations).sort();
  }

  function getUniqueStatuses(): string[] {
    const statuses = new Set<string>();
    properties.forEach(property => {
      if (property.status) statuses.add(property.status);
    });
    return Array.from(statuses).sort();
  }

  function getUniquePropertyTypes(): string[] {
    const types = new Set<string>();
    properties.forEach(property => {
      if (property.property_type) types.add(property.property_type);
    });
    return Array.from(types).sort();
  }

  function resetForm() {
    setEditing(null);
    setForm({
      address: "",
      location: "",
      status: "",
      estimated_price_aud: undefined,
      estimated_price_usd: undefined,
      heathers_share: 100,
      property_type: "",
      notes: "",
    });
  }

  function onEdit(property: RealEstate) {
    setEditing(property);
    setForm({
      address: property.address,
      location: property.location,
      status: property.status,
      estimated_price_aud: property.estimated_price_aud,
      estimated_price_usd: property.estimated_price_usd,
      heathers_share: property.heathers_share,
      property_type: property.property_type ?? "",
      notes: property.notes ?? "",
    });
    setShowModal(true);
  }

  function onDelete(id: string) {
    setDeletingId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    const res = await fetch(`/api/real-estate?id=${deletingId}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    setShowDeleteModal(false);
    setDeletingId(null);
    void fetchProperties();
    void fetchSummary();
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeletingId(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<RealEstate> = {
      ...form,
      estimated_price_aud: form.estimated_price_aud || null,
      estimated_price_usd: form.estimated_price_usd || null,
      heathers_share: form.heathers_share ?? 100,
      property_type: form.property_type || null,
      notes: form.notes || null,
    };

    const res = await fetch("/api/real-estate", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...payload, id: editing.id } : payload),
    });
    if (!res.ok) {
      console.error(await res.text());
    }
    setShowModal(false);
    resetForm();
    void fetchProperties();
    void fetchSummary();
  }

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const arr = properties.filter((p) => {
      const okSearch = !s || 
        p.address.toLowerCase().includes(s) ||
        p.location.toLowerCase().includes(s) ||
        (p.notes && p.notes.toLowerCase().includes(s));
      const okStatus = statusFilter === "All" || p.status === statusFilter;
      const okLocation = locationFilter === "All" || p.location === locationFilter;
      return okSearch && okStatus && okLocation;
    });

    return arr.sort((a, b) => {
      const av = (a[sortBy] as unknown) ?? "";
      const bv = (b[sortBy] as unknown) ?? "";
      let res = 0;
      if (typeof av === "number" && typeof bv === "number") res = av - bv;
      else res = String(av).localeCompare(String(bv));
      return sortOrder === "asc" ? res : -res;
    });
  }, [properties, searchTerm, statusFilter, locationFilter, sortBy, sortOrder]);

  function formatCurrency(amount: number | null | undefined, currency: "AUD" | "USD"): string {
    if (!amount) return "—";
    const symbol = currency === "AUD" ? "A$" : "$";
    return `${symbol}${amount.toLocaleString()}`;
  }

  function formatPercentage(share: number): string {
    return `${share}%`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Real Estate</h1>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Property
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard label="Total Properties" value={String(summary.total_properties)} icon={<Home size={20} />} />
        <KpiCard label="Active Properties" value={String(summary.active_properties)} icon={<Home size={20} />} />
        <KpiCard label="Total Value (AUD)" value={formatCurrency(summary.total_value_aud, "AUD")} icon={<DollarSign size={20} />} />
        <KpiCard label="Total Value (USD)" value={formatCurrency(summary.total_value_usd, "USD")} icon={<DollarSign size={20} />} />
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40 dark:text-white/40" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search properties..."
                className="pl-10 pr-4 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="text-sm text-black/60 dark:text-white/60 flex items-center">Showing {filtered.length} properties</div>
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
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="All">Location: All</option>
              {getUniqueLocations().map((l: string) => (
                <option key={l} value={l}>{`Location: ${l}`}</option>
              ))}
            </select>
            <select
              value={`${String(sortBy)}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field as keyof RealEstate);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="address-asc">Sort: Address A-Z</option>
              <option value="address-desc">Sort: Address Z-A</option>
              <option value="estimated_price_usd-desc">Sort: Price High-Low</option>
              <option value="estimated_price_usd-asc">Sort: Price Low-High</option>
              <option value="heathers_share-desc">Sort: Heather&apos;s Share High-Low</option>
              <option value="heathers_share-asc">Sort: Heather&apos;s Share Low-High</option>
            </select>
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("All");
                setLocationFilter("All");
                setSortBy("address");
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
                <th className="text-left p-4 font-medium">Address</th>
                <th className="text-left p-4 font-medium">Location</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Estimated Price (AUD)</th>
                <th className="text-left p-4 font-medium">Estimated Price (USD)</th>
                <th className="text-left p-4 font-medium">Heather&apos;s Share</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((property) => (
                <tr
                  key={property.id}
                  className="border-t border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {property.address.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{property.address}</div>
                        {property.notes ? (
                          <div className="text-sm text-black/60 dark:text-white/60">{property.notes}</div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm">{property.location}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        property.status === "Active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : property.status === "Sold"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {property.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{formatCurrency(property.estimated_price_aud, "AUD")}</td>
                  <td className="p-4 text-sm">{formatCurrency(property.estimated_price_usd, "USD")}</td>
                  <td className="p-4 text-sm">{formatPercentage(property.heathers_share)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onEdit(property)} className="p-1 text-black/60 dark:text-white/60 hover:text-blue-600">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(property.id)} className="p-1 text-black/60 dark:text-white/60 hover:text-red-600">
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
              <h2 className="text-lg font-semibold">{editing ? "Edit Property" : "Add New Property"}</h2>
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
                  <label className="block text-sm font-medium mb-1">Address</label>
                  <input
                    value={form.address ?? ""}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Location</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.location ?? ""}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type location"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormLocationDropdown(!showFormLocationDropdown)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        title="Show existing locations"
                      >
                        <ChevronDown size={16} className={`transition-transform ${showFormLocationDropdown ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {showFormLocationDropdown && (
                      <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Locations:</div>
                        <div className="flex flex-wrap gap-1">
                          {getUniqueLocations().map((location) => (
                            <button
                              key={location}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, location });
                                setShowFormLocationDropdown(false);
                              }}
                              className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                            >
                              {location}
                            </button>
                          ))}
                          {getUniqueLocations().length === 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No existing locations</span>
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
                        placeholder="Type status"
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
                              className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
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
                    <label className="block text-sm font-medium mb-1">Estimated Price (AUD)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.estimated_price_aud ?? ""}
                      onChange={(e) => setForm({ ...form, estimated_price_aud: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Estimated Price (USD)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.estimated_price_usd ?? ""}
                      onChange={(e) => setForm({ ...form, estimated_price_usd: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Heather&apos;s Share (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={form.heathers_share ?? ""}
                      onChange={(e) => setForm({ ...form, heathers_share: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Property Type</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.property_type ?? ""}
                        onChange={(e) => setForm({ ...form, property_type: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type property type"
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
                          {getUniquePropertyTypes().map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, property_type: type });
                                setShowFormTypeDropdown(false);
                              }}
                              className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                            >
                              {type}
                            </button>
                          ))}
                          {getUniquePropertyTypes().length === 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No existing types</span>
                          )}
                        </div>
                      </div>
                    )}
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
                  {editing ? "Update Property" : "Add Property"}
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
              Are you sure you want to delete this property? This action cannot be undone.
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
