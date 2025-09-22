"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Plus, Edit2, Trash2, Home, DollarSign, TrendingUp, Calendar, X, ChevronDown } from "lucide-react";

type SortOrder = "asc" | "desc";

type Rental = {
  id: string;
  property_name: string;
  location: string;
  rental_type: string;
  amount: number;
  frequency: string;
  status: string;
  tenant?: string | null;
  next_payment_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

export default function RentalsPage() {
  const [rentals, setRentals] = useState<Rental[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof Rental>("property_name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showFormStatusDropdown, setShowFormStatusDropdown] = useState(false);
  const [showFormLocationDropdown, setShowFormLocationDropdown] = useState(false);
  const [showFormTypeDropdown, setShowFormTypeDropdown] = useState(false);
  const [showFormFrequencyDropdown, setShowFormFrequencyDropdown] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Rental | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Rental>>({
    property_name: "",
    location: "",
    rental_type: "",
    amount: undefined,
    frequency: "Monthly",
    status: "Active",
    tenant: "",
    next_payment_date: "",
    notes: "",
  });

  const [summary, setSummary] = useState({
    total_properties: 0,
    active_rentals: 0,
    monthly_income: 0,
    annual_income: 0
  });

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/rentals/summary", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as typeof summary;
      setSummary({
        total_properties: Number(json.total_properties || 0),
        active_rentals: Number(json.active_rentals || 0),
        monthly_income: Number(json.monthly_income || 0),
        annual_income: Number(json.annual_income || 0)
      });
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  }, []);

  useEffect(() => {
    void Promise.all([fetchRentals(), fetchSummary()]);
  }, [fetchSummary]);

  useEffect(() => {
    function handleClickOutside() {
      setShowFormStatusDropdown(false);
      setShowFormLocationDropdown(false);
      setShowFormTypeDropdown(false);
      setShowFormFrequencyDropdown(false);
    }
    
    if (showFormStatusDropdown || showFormLocationDropdown || showFormTypeDropdown || showFormFrequencyDropdown) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 200);
      
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showFormStatusDropdown, showFormLocationDropdown, showFormTypeDropdown, showFormFrequencyDropdown]);

  async function fetchRentals() {
    const res = await fetch("/api/rentals", { cache: "no-store" });
    if (!res.ok) {
      console.error("/api/rentals error", await res.text());
      setRentals([]);
      return;
    }
    const data = (await res.json()) as unknown;
    setRentals(Array.isArray(data) ? (data as Rental[]) : []);
  }

  function getUniqueLocations(): string[] {
    const locations = new Set<string>();
    rentals.forEach(rental => {
      if (rental.location) locations.add(rental.location);
    });
    return Array.from(locations).sort();
  }

  function getUniqueStatuses(): string[] {
    const statuses = new Set<string>();
    rentals.forEach(rental => {
      if (rental.status) statuses.add(rental.status);
    });
    return Array.from(statuses).sort();
  }

  function getUniqueRentalTypes(): string[] {
    const types = new Set<string>();
    rentals.forEach(rental => {
      if (rental.rental_type) types.add(rental.rental_type);
    });
    return Array.from(types).sort();
  }

  function getUniqueFrequencies(): string[] {
    const frequencies = new Set<string>();
    rentals.forEach(rental => {
      if (rental.frequency) frequencies.add(rental.frequency);
    });
    return Array.from(frequencies).sort();
  }

  function resetForm() {
    setEditing(null);
    setForm({
      property_name: "",
      location: "",
      rental_type: "",
      amount: undefined,
      frequency: "Monthly",
      status: "Active",
      tenant: "",
      next_payment_date: "",
      notes: "",
    });
  }

  function onEdit(rental: Rental) {
    setEditing(rental);
    setForm({
      property_name: rental.property_name,
      location: rental.location,
      rental_type: rental.rental_type,
      amount: rental.amount,
      frequency: rental.frequency,
      status: rental.status,
      tenant: rental.tenant ?? "",
      next_payment_date: rental.next_payment_date ?? "",
      notes: rental.notes ?? "",
    });
    setShowModal(true);
  }

  function onDelete(id: string) {
    setDeletingId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    const res = await fetch(`/api/rentals?id=${deletingId}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    setShowDeleteModal(false);
    setDeletingId(null);
    void fetchRentals();
    void fetchSummary();
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeletingId(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<Rental> = {
      ...form,
      amount: form.amount ?? 0,
      tenant: form.tenant || null,
      next_payment_date: form.next_payment_date || null,
      notes: form.notes || null,
    };

    const res = await fetch("/api/rentals", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...payload, id: editing.id } : payload),
    });
    if (!res.ok) {
      console.error(await res.text());
    }
    setShowModal(false);
    resetForm();
    void fetchRentals();
    void fetchSummary();
  }

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const arr = rentals.filter((r) => {
      const okSearch = !s || 
        r.property_name.toLowerCase().includes(s) ||
        r.location.toLowerCase().includes(s) ||
        (r.tenant && r.tenant.toLowerCase().includes(s)) ||
        (r.notes && r.notes.toLowerCase().includes(s));
      const okStatus = statusFilter === "All" || r.status === statusFilter;
      const okLocation = locationFilter === "All" || r.location === locationFilter;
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
  }, [rentals, searchTerm, statusFilter, locationFilter, sortBy, sortOrder]);

  function formatCurrency(amount: number): string {
    return `$${amount.toLocaleString()}`;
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
          <h1 className="text-2xl font-semibold">Rentals</h1>
          <p className="text-sm text-black/60 dark:text-white/60">Manage rental income and property maintenance</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Rental
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard label="Total Properties" value={String(summary.total_properties)} icon={<Home size={20} />} />
        <KpiCard label="Active Rentals" value={String(summary.active_rentals)} icon={<TrendingUp size={20} />} />
        <KpiCard label="Monthly Income" value={formatCurrency(summary.monthly_income)} icon={<Calendar size={20} />} />
        <KpiCard label="Annual Income" value={formatCurrency(summary.annual_income)} icon={<DollarSign size={20} />} />
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40 dark:text-white/40" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search rentals..."
                className="pl-10 pr-4 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="text-sm text-black/60 dark:text-white/60 flex items-center">Showing {filtered.length} rentals</div>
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
                setSortBy(field as keyof Rental);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="property_name-asc">Sort: Property A-Z</option>
              <option value="property_name-desc">Sort: Property Z-A</option>
              <option value="amount-desc">Sort: Amount High-Low</option>
              <option value="amount-asc">Sort: Amount Low-High</option>
              <option value="next_payment_date-asc">Sort: Next Payment</option>
            </select>
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("All");
                setLocationFilter("All");
                setSortBy("property_name");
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
                <th className="text-left p-4 font-medium">Property</th>
                <th className="text-left p-4 font-medium">Location</th>
                <th className="text-left p-4 font-medium">Type</th>
                <th className="text-left p-4 font-medium">Amount</th>
                <th className="text-left p-4 font-medium">Frequency</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Tenant</th>
                <th className="text-left p-4 font-medium">Next Payment</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rental) => (
                <tr
                  key={rental.id}
                  className="border-t border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {rental.property_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{rental.property_name}</div>
                        {rental.notes ? (
                          <div className="text-sm text-black/60 dark:text-white/60">{rental.notes}</div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm">{rental.location}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm">{rental.rental_type}</span>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{formatCurrency(rental.amount)}</div>
                    <div className="text-sm text-black/60 dark:text-white/60">{rental.frequency}</div>
                  </td>
                  <td className="p-4 text-sm">{rental.frequency}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        rental.status === "Active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : rental.status === "Ongoing"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {rental.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{rental.tenant || "—"}</td>
                  <td className="p-4 text-sm">{formatDate(rental.next_payment_date ?? null)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onEdit(rental)} className="p-1 text-black/60 dark:text-white/60 hover:text-blue-600">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(rental.id)} className="p-1 text-black/60 dark:text-white/60 hover:text-red-600">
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
              <h2 className="text-lg font-semibold">{editing ? "Edit Rental" : "Add New Rental"}</h2>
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
                  <label className="block text-sm font-medium mb-1">Property Name</label>
                  <input
                    value={form.property_name ?? ""}
                    onChange={(e) => setForm({ ...form, property_name: e.target.value })}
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
                    <label className="block text-sm font-medium mb-1">Type</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.rental_type ?? ""}
                        onChange={(e) => setForm({ ...form, rental_type: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type rental type"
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
                          {getUniqueRentalTypes().map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, rental_type: type });
                                setShowFormTypeDropdown(false);
                              }}
                              className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                            >
                              {type}
                            </button>
                          ))}
                          {getUniqueRentalTypes().length === 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No existing types</span>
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
                    <label className="block text-sm font-medium mb-1">Frequency</label>
                    <div className="relative">
                      <input
                        type="text"
                        value={form.frequency ?? ""}
                        onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                        className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Type frequency"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFormFrequencyDropdown(!showFormFrequencyDropdown)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        title="Show existing frequencies"
                      >
                        <ChevronDown size={16} className={`transition-transform ${showFormFrequencyDropdown ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {showFormFrequencyDropdown && (
                      <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Frequencies:</div>
                        <div className="flex flex-wrap gap-1">
                          {getUniqueFrequencies().map((frequency) => (
                            <button
                              key={frequency}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, frequency });
                                setShowFormFrequencyDropdown(false);
                              }}
                              className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                            >
                              {frequency}
                            </button>
                          ))}
                          {getUniqueFrequencies().length === 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">No existing frequencies</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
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
                  <div>
                    <label className="block text-sm font-medium mb-1">Tenant</label>
                    <input
                      type="text"
                      value={form.tenant ?? ""}
                      onChange={(e) => setForm({ ...form, tenant: e.target.value })}
                      className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Tenant name"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Next Payment Date</label>
                  <input
                    type="date"
                    value={form.next_payment_date ?? ""}
                    onChange={(e) => setForm({ ...form, next_payment_date: e.target.value })}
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
                  {editing ? "Update Rental" : "Add Rental"}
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
              Are you sure you want to delete this rental? This action cannot be undone.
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
