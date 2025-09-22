"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Search, Plus, Edit2, Trash2, DollarSign, TrendingDown, Calendar, Info, X, ChevronDown } from "lucide-react";

type SortOrder = "asc" | "desc";

type Loan = {
  id: string;
  borrower: string;
  outstanding_amount: number;
  original_amount: number;
  interest_rate: number;
  due_date: string;
  status: string;
  last_payment_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};


export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState<keyof Loan>("borrower");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [showBorrowerDropdown, setShowBorrowerDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Loan | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Loan>>({
    borrower: "",
    outstanding_amount: undefined,
    original_amount: undefined,
    interest_rate: undefined,
    due_date: "",
    status: "",
    last_payment_date: "",
    notes: "",
  });


  const [summary, setSummary] = useState({
    total_outstanding: 0,
    active_loans: 0,
    avg_interest_rate: 0,
    next_due_date: null as string | null
  });

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/loans/summary", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as typeof summary;
      setSummary({
        total_outstanding: Number(json.total_outstanding || 0),
        active_loans: Number(json.active_loans || 0),
        avg_interest_rate: Number(json.avg_interest_rate || 0),
        next_due_date: json.next_due_date
      });
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  }, []);

  useEffect(() => {
    void Promise.all([fetchLoans(), fetchSummary()]);
  }, [fetchSummary]);

  useEffect(() => {
    function handleClickOutside() {
      setShowBorrowerDropdown(false);
      setShowStatusDropdown(false);
    }
    
    if (showBorrowerDropdown || showStatusDropdown) {
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 200);
      
      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showBorrowerDropdown, showStatusDropdown]);


  async function fetchLoans() {
    const res = await fetch("/api/loans", { cache: "no-store" });
    if (!res.ok) {
      console.error("/api/loans error", await res.text());
      setLoans([]);
      return;
    }
    const data = (await res.json()) as unknown;
    setLoans(Array.isArray(data) ? (data as Loan[]) : []);
  }

  function getUniqueBorrowers(): string[] {
    const borrowers = new Set<string>();
    loans.forEach(loan => {
      if (loan.borrower) borrowers.add(loan.borrower);
    });
    return Array.from(borrowers).sort();
  }

  function getUniqueStatuses(): string[] {
    const statuses = new Set<string>();
    loans.forEach(loan => {
      if (loan.status) statuses.add(loan.status);
    });
    return Array.from(statuses).sort();
  }






  function resetForm() {
    setEditing(null);
    setForm({
      borrower: "",
      outstanding_amount: undefined,
      original_amount: undefined,
      interest_rate: undefined,
      due_date: "",
      status: "",
      last_payment_date: "",
      notes: "",
    });
  }

  function onEdit(loan: Loan) {
    setEditing(loan);
    setForm({
      borrower: loan.borrower,
      outstanding_amount: loan.outstanding_amount,
      original_amount: loan.original_amount,
      interest_rate: loan.interest_rate,
      due_date: loan.due_date,
      status: loan.status,
      last_payment_date: loan.last_payment_date ?? "",
      notes: loan.notes ?? "",
    });
    setShowModal(true);
  }

  function onDelete(id: string) {
    setDeletingId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingId) return;
    const res = await fetch(`/api/loans?id=${deletingId}`, { method: "DELETE" });
    if (!res.ok) console.error(await res.text());
    setShowDeleteModal(false);
    setDeletingId(null);
    void fetchLoans();
    void fetchSummary();
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeletingId(null);
  }


  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Partial<Loan> = {
      ...form,
      outstanding_amount: form.outstanding_amount ?? 0,
      original_amount: form.original_amount ?? 0,
      interest_rate: form.interest_rate ?? 0,
      last_payment_date: form.last_payment_date || null,
      notes: form.notes || null,
    };

    const res = await fetch("/api/loans", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...payload, id: editing.id } : payload),
    });
    if (!res.ok) {
      console.error(await res.text());
    }
    setShowModal(false);
    resetForm();
    void fetchLoans();
    void fetchSummary();
  }

  const filtered = useMemo(() => {
    const s = searchTerm.trim().toLowerCase();
    const arr = loans.filter((loan) => {
      const okSearch = !s || 
        loan.borrower.toLowerCase().includes(s) ||
        (loan.notes && loan.notes.toLowerCase().includes(s));
      const okStatus = statusFilter === "All" || loan.status === statusFilter;
      return okSearch && okStatus;
    });

    return arr.sort((a, b) => {
      const av = (a[sortBy] as unknown) ?? "";
      const bv = (b[sortBy] as unknown) ?? "";
      let res = 0;
      if (typeof av === "number" && typeof bv === "number") res = av - bv;
      else res = String(av).localeCompare(String(bv));
      return sortOrder === "asc" ? res : -res;
    });
  }, [loans, searchTerm, statusFilter, sortBy, sortOrder]);

  function formatCurrency(n: number): string {
    return `$${n.toLocaleString()}`;
  }

  function formatDate(dateStr: string | null): string {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString();
  }

  function formatNextDueDate(dateStr: string | null): string {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Loans</h1>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={16} /> Add Loan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard label="Total Outstanding" value={formatCurrency(Number(summary.total_outstanding || 0))} icon={<DollarSign size={20} />} />
        <KpiCard label="Active Loans" value={String(Number(summary.active_loans || 0))} icon={<TrendingDown size={20} />} />
        <KpiCard label="Avg Interest Rate" value={`${Number(summary.avg_interest_rate || 0).toFixed(1)}%`} icon={<Calendar size={20} />} />
        <KpiCard label="Next Due" value={formatNextDueDate(summary.next_due_date)} icon={<Info size={20} />} />
      </div>

      <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40 dark:text-white/40" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by borrower or notes..."
                className="pl-10 pr-4 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="text-sm text-black/60 dark:text-white/60 flex items-center">Showing {filtered.length} loans</div>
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
              value={`${String(sortBy)}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field as keyof Loan);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
            >
              <option value="borrower-asc">Sort: Borrower A-Z</option>
              <option value="borrower-desc">Sort: Borrower Z-A</option>
              <option value="outstanding_amount-desc">Sort: Amount High-Low</option>
              <option value="outstanding_amount-asc">Sort: Amount Low-High</option>
              <option value="interest_rate-desc">Sort: Rate High-Low</option>
              <option value="interest_rate-asc">Sort: Rate Low-High</option>
              <option value="due_date-asc">Sort: Due Date</option>
            </select>
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("All");
                setSortBy("borrower");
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
                <th className="text-left p-4 font-medium">Borrower</th>
                <th className="text-left p-4 font-medium">Outstanding</th>
                <th className="text-left p-4 font-medium">Original Amount</th>
                <th className="text-left p-4 font-medium">Interest Rate</th>
                <th className="text-left p-4 font-medium">Due Date</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Last Payment</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((loan) => (
                <tr
                  key={loan.id}
                  className="border-t border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {loan.borrower.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{loan.borrower}</div>
                        {loan.notes ? (
                          <div className="text-sm text-black/60 dark:text-white/60">{loan.notes}</div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{formatCurrency(loan.outstanding_amount)}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{formatCurrency(loan.original_amount)}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{loan.interest_rate}%</div>
                  </td>
                  <td className="p-4 text-sm">{formatDate(loan.due_date)}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-sm ${
                        loan.status === "Current"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : loan.status === "Overdue"
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          : loan.status === "Paid"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : loan.status === "Default"
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                      }`}
                    >
                      {loan.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{formatDate(loan.last_payment_date ?? null)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => onEdit(loan)} className="p-1 text-black/60 dark:text-white/60 hover:text-blue-600">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => onDelete(loan.id)} className="p-1 text-black/60 dark:text-white/60 hover:text-red-600">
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
              <h2 className="text-lg font-semibold">{editing ? "Edit Loan" : "Add New Loan"}</h2>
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
                <label className="block text-sm font-medium mb-1">Borrower</label>
                <div className="relative">
                  <input
                    type="text"
                    value={form.borrower ?? ""}
                    onChange={(e) => setForm({ ...form, borrower: e.target.value })}
                    className="w-full px-3 py-2 pr-10 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Type any borrower name"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBorrowerDropdown(!showBorrowerDropdown)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    title="Show existing borrowers"
                  >
                    <ChevronDown size={16} className={`transition-transform ${showBorrowerDropdown ? 'rotate-180' : ''}`} />
                  </button>
                </div>
                {showBorrowerDropdown && (
                  <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Borrowers:</div>
                    <div className="flex flex-wrap gap-1">
                      {getUniqueBorrowers().map((borrower) => (
                        <button
                          key={borrower}
                          type="button"
                          onClick={() => {
                            setForm({ ...form, borrower });
                            setShowBorrowerDropdown(false);
                          }}
                          className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-black dark:text-white rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                        >
                          {borrower}
                        </button>
                      ))}
                      {getUniqueBorrowers().length === 0 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">No existing borrowers</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Outstanding Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.outstanding_amount ?? ""}
                    onChange={(e) => setForm({ ...form, outstanding_amount: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Original Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.original_amount ?? ""}
                    onChange={(e) => setForm({ ...form, original_amount: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Interest Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.interest_rate ?? ""}
                    onChange={(e) => setForm({ ...form, interest_rate: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    required
                  />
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
                      onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      title="Show existing statuses"
                    >
                      <ChevronDown size={16} className={`transition-transform ${showStatusDropdown ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                  {showStatusDropdown && (
                    <div className="mt-2 p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg relative z-10">
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">Existing Statuses:</div>
                      <div className="flex flex-wrap gap-1">
                        {getUniqueStatuses().map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, status });
                              setShowStatusDropdown(false);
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
                  <label className="block text-sm font-medium mb-1">Due Date</label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full px-3 py-2 border border-black/20 dark:border-white/20 rounded-lg bg-white dark:bg-black"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Last Payment Date</label>
                  <input
                    type="date"
                    value={form.last_payment_date ?? ""}
                    onChange={(e) => setForm({ ...form, last_payment_date: e.target.value || null })}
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
                  {editing ? "Update Loan" : "Add Loan"}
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
              Are you sure you want to delete this loan? This action cannot be undone.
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


