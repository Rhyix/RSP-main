import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  Plus,
  Printer,
  Trash2,
  FileDown,
  Search,
  Filter,
  ChevronDown,
  Sparkles,
} from "lucide-react";

// UI-only scratch: no API calls. Replace mocked data with your Django API later.
// Tailwind required.

const pad2 = (n) => String(n).padStart(2, "0");

function minutesBetween(start, end) {
  // start/end: "HH:MM"
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

function formatRange(start, end) {
  return `${start} – ${end}`;
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

const demoUser = {
  name: "Cd Ubungen",
  role: "Trainee",
  org: "Report System",
};

const seed = [
  {
    id: "1",
    date: todayISO(),
    start: "08:00",
    end: "08:30",
    desc: "Implemented report entry form validation and duration preview.",
  },
  {
    id: "2",
    date: todayISO(),
    start: "08:30",
    end: "09:45",
    desc: "Designed responsive report cards for mobile view and table view for desktop.",
  },
];

export default function ReportSystemScratch() {
  const [entries, setEntries] = useState(() =>
    seed.map((e) => ({ ...e, minutes: minutesBetween(e.start, e.end) }))
  );
  const [activeTab, setActiveTab] = useState("Daily");
  const [printOpen, setPrintOpen] = useState(false);

  const [date, setDate] = useState(todayISO());
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("08:30");
  const [desc, setDesc] = useState("");

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Newest");

  const durationPreview = useMemo(() => {
    const mins = Math.max(0, minutesBetween(start, end));
    return { mins, label: formatMinutes(mins) };
  }, [start, end]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = entries.filter((e) => e.date === date);
    if (q) {
      list = list.filter(
        (e) =>
          e.desc.toLowerCase().includes(q) ||
          `${e.start}-${e.end}`.includes(q)
      );
    }
    if (sort === "Newest") {
      list = [...list].sort((a, b) => (a.start < b.start ? 1 : -1));
    } else if (sort === "Oldest") {
      list = [...list].sort((a, b) => (a.start > b.start ? 1 : -1));
    } else if (sort === "Longest") {
      list = [...list].sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0));
    }
    return list;
  }, [entries, date, query, sort]);

  const totalToday = useMemo(
    () => filtered.reduce((acc, e) => acc + (e.minutes ?? 0), 0),
    [filtered]
  );

  function addEntry() {
    if (!desc.trim()) return;
    const mins = minutesBetween(start, end);
    if (mins <= 0) return;

    // Simple overlap check (UI only). Do the real check in Django.
    const overlaps = entries
      .filter((e) => e.date === date)
      .some((e) => e.start < end && e.end > start);
    if (overlaps) {
      alert("Time overlaps with an existing entry.");
      return;
    }

    const id = crypto?.randomUUID?.() ?? String(Date.now());
    setEntries((prev) => [
      { id, date, start, end, desc: desc.trim(), minutes: mins },
      ...prev,
    ]);
    setDesc("");
  }

  function removeEntry(id) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  const page = (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900">
      <Topbar
        user={demoUser}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onPrint={() => setPrintOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 md:px-6">
        <div className="grid gap-6 md:grid-cols-[360px_1fr]">
          {/* Left column */}
          <div className="space-y-6">
            <Card>
              <CardHeader
                title="New entry"
                subtitle="Log work with time covered and accomplishment."
                icon={<Plus className="h-4 w-4" />}
              />
              <div className="p-4">
                <div className="grid gap-3">
                  <Labeled>
                    <LabelRow icon={<Calendar className="h-4 w-4" />} label="Date" />
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={inputClass}
                    />
                  </Labeled>

                  <div className="grid grid-cols-2 gap-3">
                    <Labeled>
                      <LabelRow icon={<Clock className="h-4 w-4" />} label="Start" />
                      <input
                        type="time"
                        value={start}
                        onChange={(e) => setStart(e.target.value)}
                        className={inputClass}
                      />
                    </Labeled>
                    <Labeled>
                      <LabelRow icon={<Clock className="h-4 w-4" />} label="End" />
                      <input
                        type="time"
                        value={end}
                        onChange={(e) => setEnd(e.target.value)}
                        className={inputClass}
                      />
                    </Labeled>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-slate-600">Duration preview</div>
                      <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-sm font-semibold text-white">
                        <Sparkles className="h-4 w-4" />
                        {durationPreview.label}
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Automatically computed from start and end time.
                    </div>
                  </div>

                  <Labeled>
                    <LabelRow label="Work/s accomplished" />
                    <textarea
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      placeholder="Describe what you accomplished…"
                      rows={4}
                      className={
                        "w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200"
                      }
                    />
                  </Labeled>

                  <button
                    onClick={addEntry}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-300"
                  >
                    <Plus className="h-4 w-4" />
                    Add entry
                  </button>

                  <div className="text-xs text-slate-500">
                    Tip: On mobile, entries show as cards; on desktop, you can toggle a
                    table view.
                  </div>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Today summary"
                subtitle="Totals update automatically."
              />
              <div className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  <MiniStat label="Entries" value={String(filtered.length)} />
                  <MiniStat label="Total" value={formatMinutes(totalToday)} />
                </div>
                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-sm font-semibold">Ready to print?</div>
                  <div className="mt-1 text-sm text-slate-600">
                    Generate a report with your template and print or save as PDF.
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setPrintOpen(true)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      <Printer className="h-4 w-4" />
                      Print preview
                    </button>
                    <button
                      onClick={() => alert("Hook this to Django: /api/reports/export/pdf")}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
                    >
                      <FileDown className="h-4 w-4" />
                      PDF
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <Card>
              <div className="p-4 md:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="text-xl font-semibold">Daily entries</div>
                    <div className="text-sm text-slate-600">
                      {new Date(date).toLocaleDateString(undefined, {
                        weekday: "long",
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search entries…"
                        className="w-full rounded-2xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200 sm:w-64"
                      />
                    </div>
                    <SortMenu value={sort} onChange={setSort} />
                  </div>
                </div>

                <div className="mt-4 grid gap-3 md:hidden">
                  {filtered.length === 0 ? (
                    <EmptyState />
                  ) : (
                    filtered.map((e) => (
                      <EntryCard key={e.id} entry={e} onRemove={removeEntry} />
                    ))
                  )}
                </div>

                <div className="mt-4 hidden md:block">
                  {filtered.length === 0 ? (
                    <EmptyState />
                  ) : (
                    <DesktopTable entries={filtered} onRemove={removeEntry} />
                  )}
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Weekly / Monthly"
                subtitle="This is where you add the summary views later."
                icon={<Filter className="h-4 w-4" />}
              />
              <div className="p-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <GhostPanel
                    title="Weekly report"
                    desc="Group by date, compute totals, and export with template."
                    actionText="Generate weekly"
                    onAction={() => setPrintOpen(true)}
                  />
                  <GhostPanel
                    title="Monthly report"
                    desc="Filter by month/year and export to PDF or Word."
                    actionText="View monthly"
                    onAction={() => alert("Hook to monthly page")}
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {printOpen && (
          <PrintPreview
            user={demoUser}
            date={date}
            entries={filtered}
            totalMinutes={totalToday}
            onClose={() => setPrintOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );

  return page;
}

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-400 focus:ring-4 focus:ring-slate-200";

function Topbar({ user, activeTab, setActiveTab, onPrint }) {
  const tabs = ["Daily", "Weekly", "Monthly", "Settings"];

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/75 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-900 text-white shadow-sm">
            RS
          </div>
          <div>
            <div className="text-sm font-semibold">Report System</div>
            <div className="text-xs text-slate-500">{user.name}</div>
          </div>
        </div>

        <nav className="hidden items-center gap-1 rounded-2xl bg-slate-50 p-1 ring-1 ring-slate-200 md:flex">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={
                "rounded-xl px-3 py-2 text-sm font-semibold transition " +
                (activeTab === t
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900")
              }
            >
              {t}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={onPrint}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-300"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>
    </header>
  );
}

function Card({ children }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
      {children}
    </div>
  );
}

function CardHeader({ title, subtitle, icon }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4">
      <div>
        <div className="text-base font-semibold">{title}</div>
        {subtitle && <div className="mt-1 text-sm text-slate-600">{subtitle}</div>}
      </div>
      {icon && (
        <div className="grid h-9 w-9 place-items-center rounded-2xl bg-slate-50 text-slate-700 ring-1 ring-slate-200">
          {icon}
        </div>
      )}
    </div>
  );
}

function Labeled({ children }) {
  return <div className="grid gap-2">{children}</div>;
}

function LabelRow({ label, icon }) {
  return (
    <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
      {icon}
      <span>{label}</span>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
      <div className="text-sm font-semibold">No entries yet</div>
      <div className="mt-1 text-sm text-slate-600">
        Add your first accomplishment using the form.
      </div>
    </div>
  );
}

function EntryCard({ entry, onRemove }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">
            {formatRange(entry.start, entry.end)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {formatMinutes(entry.minutes)}
          </div>
        </div>
        <button
          onClick={() => onRemove(entry.id)}
          className="grid h-9 w-9 place-items-center rounded-2xl bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 text-sm text-slate-700">{entry.desc}</div>
    </motion.div>
  );
}

function DesktopTable({ entries, onRemove }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      <table className="w-full">
        <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
          <tr>
            <th className="px-4 py-3">Time covered</th>
            <th className="px-4 py-3">Work/s accomplished</th>
            <th className="px-4 py-3">Work-hours</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {entries.map((e) => (
            <tr key={e.id} className="align-top">
              <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                {formatRange(e.start, e.end)}
              </td>
              <td className="px-4 py-3 text-sm text-slate-700">{e.desc}</td>
              <td className="px-4 py-3 text-sm font-semibold">
                {formatMinutes(e.minutes)}
              </td>
              <td className="px-4 py-3">
                <button
                  onClick={() => onRemove(e.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SortMenu({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const opts = ["Newest", "Oldest", "Longest"];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((s) => !s)}
        className="inline-flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:w-40"
      >
        <span className="inline-flex items-center gap-2">
          <Filter className="h-4 w-4" />
          {value}
        </span>
        <ChevronDown className="h-4 w-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute right-0 mt-2 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
          >
            {opts.map((o) => (
              <button
                key={o}
                onClick={() => {
                  onChange(o);
                  setOpen(false);
                }}
                className={
                  "block w-full px-4 py-3 text-left text-sm font-semibold " +
                  (o === value
                    ? "bg-slate-50 text-slate-900"
                    : "text-slate-700 hover:bg-slate-50")
                }
              >
                {o}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GhostPanel({ title, desc, actionText, onAction }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-5">
      <div className="text-sm font-semibold">{title}</div>
      <div className="mt-1 text-sm text-slate-600">{desc}</div>
      <button
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
      >
        <Printer className="h-4 w-4" />
        {actionText}
      </button>
    </div>
  );
}

function PrintPreview({ user, date, entries, totalMinutes, onClose }) {
  // This is UI-only. For real print, you can:
  // - Render an HTML page and call window.print()
  // - Or request a backend PDF and download.

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl"
        initial={{ scale: 0.98, y: 10, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.98, y: 10, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <div className="text-sm font-semibold">Print preview</div>
            <div className="text-xs text-slate-500">
              Matches your template layout (header + table + totals).
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => window.print?.()}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
            <button
              onClick={onClose}
              className="rounded-2xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>

        {/* Printable area */}
        <div className="max-h-[75vh] overflow-auto bg-slate-50 p-6">
          <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <div className="text-center">
              <div className="text-xs font-semibold tracking-[0.25em] text-slate-500">
                REPORT SYSTEM
              </div>
              <div className="mt-2 text-2xl font-semibold">Daily Report</div>
              <div className="mt-1 text-sm text-slate-600">
                {new Date(date).toLocaleDateString(undefined, {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>

            <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-slate-600">Trainee</div>
                <div className="font-semibold">{user.name}</div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-slate-600">Organization</div>
                <div className="font-semibold">{user.org}</div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-slate-600">Total work-hours rendered</div>
                <div className="font-semibold">{formatMinutes(totalMinutes)}</div>
              </div>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Time Covered</th>
                    <th className="px-4 py-3">Work/s Accomplished</th>
                    <th className="px-4 py-3">Work-hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {entries.length === 0 ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan={3}>
                        No entries for this day.
                      </td>
                    </tr>
                  ) : (
                    entries
                      .slice()
                      .sort((a, b) => (a.start > b.start ? 1 : -1))
                      .map((e) => (
                        <tr key={e.id} className="align-top">
                          <td className="px-4 py-3 text-sm font-semibold">
                            {formatRange(e.start, e.end)}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-700">{e.desc}</td>
                          <td className="px-4 py-3 text-sm font-semibold">
                            {formatMinutes(e.minutes)}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="text-xs font-semibold text-slate-500">Prepared by</div>
                <div className="mt-6 h-10 border-b border-slate-300" />
                <div className="mt-2 text-sm font-semibold">{user.name}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="text-xs font-semibold text-slate-500">Noted by</div>
                <div className="mt-6 h-10 border-b border-slate-300" />
                <div className="mt-2 text-sm font-semibold">Supervisor</div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
