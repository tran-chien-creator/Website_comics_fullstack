import { useState, useMemo, useEffect } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import { fetchRevenueStats, exportRevenueToExcel } from "../../api/revenueApi";

/* ─────────────── HELPERS ─────────────── */

const fmtVND = (n) =>
  n >= 1_000_000
    ? (n / 1_000_000).toFixed(1) + "M"
    : (n / 1_000).toFixed(0) + "K";

const fmtFull = (n) => n.toLocaleString("vi-VN") + " đ";

const STATUS_MAP = {
  completed: { label: "Hoàn thành", cls: "bg-green-100 text-green-700" },
  pending: { label: "Chờ xử lý", cls: "bg-yellow-100 text-yellow-700" },
  refunded: { label: "Hoàn tiền", cls: "bg-red-100 text-red-600" },
};

/* ─────────────── CUSTOM TOOLTIP ─────────────── */

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="mb-0.5">
          {p.name === "revenue"
            ? "Doanh thu: "
            : p.name === "avgOrder"
              ? "Giá trị đơn TB: "
              : "Đơn hàng: "}
          <span className="font-medium">
            {p.name === "revenue" || p.name === "avgOrder"
              ? fmtFull(p.value)
              : p.value}
          </span>
        </p>
      ))}
    </div>
  );
}

/* ─────────────── STAT CARD ─────────────── */

function StatCard({ icon, label, value, sub, subUp, color }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 flex gap-4 items-start border border-slate-100">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400 mb-0.5 truncate">{label}</p>
        <p className="text-lg font-bold text-slate-800 leading-tight">
          {value}
        </p>
        <p
          className={`text-xs mt-1 font-medium ${subUp ? "text-green-600" : "text-red-500"}`}
        >
          {subUp ? "" : ""} {sub}
        </p>
      </div>
    </div>
  );
}

/* ─────────────── REVENUE TABLE ─────────────── */

function RevenueTable({ data, isDateMode }) {
  const totals = useMemo(
    () =>
      data.reduce(
        (acc, row) => ({
          orders: acc.orders + (row.orders || 0),
          booksSold: acc.booksSold + (row.booksSold || 0),
          revenue: acc.revenue + (row.revenue || 0),
        }),
        { orders: 0, booksSold: 0, revenue: 0 },
      ),
    [data],
  );

  const avgOrder = totals.orders
    ? Math.round(totals.revenue / totals.orders)
    : 0;
  const maxRevenue = data.length
    ? Math.max(...data.map((d) => d.revenue || 0), 0) || 1
    : 1;

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-10 text-center text-sm text-slate-400">
        Không có dữ liệu trong khoảng thời gian đã chọn.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Table header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
        <svg
          className="w-4 h-4 text-indigo-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 10h18M3 14h18M10 4v16M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2z"
          />
        </svg>
        <h2 className="text-sm font-semibold text-slate-700">
          Doanh thu theo thời gian
        </h2>
        {isDateMode && (
          <span className="text-xs text-indigo-600 font-medium bg-indigo-50 border border-indigo-200 rounded-full px-2.5 py-0.5 flex items-center gap-1">
            <svg
              className="w-3 h-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            Theo ngày
          </span>
        )}
        <span className="ml-auto text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-full px-2.5 py-0.5">
          {data.length} {isDateMode ? "ngày" : "tháng"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
              <th className="px-6 py-3 text-left font-semibold">Thời gian</th>
              <th className="px-6 py-3 text-right font-semibold">
                Số đơn hàng
              </th>
              <th className="px-6 py-3 text-right font-semibold">
                Số truyện bán
              </th>
              <th className="px-6 py-3 text-right font-semibold">Doanh thu</th>
              <th className="px-6 py-3 text-right font-semibold">
                Giá trị đơn TB
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data.map((row, i) => {
              const orders = row.orders || 0;
              const revenue = row.revenue || 0;
              const booksSold = row.booksSold || 0;
              const avg = orders ? Math.round(revenue / orders) : 0;
              const key = row.date || row.month || `row-${i}`;

              let label = "-";
              if (isDateMode && row.date) {
                const [year, month, day] = row.date.split("-");
                label = `${day}/${month}/${year}`;
              } else if (!isDateMode) {
                const monthParts =
                  row.month?.split("-") || row.date?.split("-");
                if (monthParts?.length >= 2) {
                  const [year, month] = monthParts;
                  label = `T${parseInt(month, 10)} / ${year}`;
                }
              }

              return (
                <tr
                  key={key}
                  className="hover:bg-indigo-50/40 transition-colors group"
                >
                  {/* Thời gian */}
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-xs font-bold text-indigo-600 shrink-0 group-hover:bg-indigo-100 transition-colors">
                        {i + 1}
                      </span>
                      <span className="font-medium text-slate-700">
                        {label}
                      </span>
                    </div>
                  </td>

                  {/* Số đơn hàng */}
                  <td className="px-6 py-3.5 text-right">
                    <span className="inline-flex items-center justify-end gap-1.5 text-slate-700 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                      {orders.toLocaleString()}
                    </span>
                  </td>

                  {/* Số truyện bán */}
                  <td className="px-6 py-3.5 text-right">
                    <span className="inline-flex items-center justify-end gap-1.5 text-slate-700 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                      {booksSold.toLocaleString()}
                    </span>
                  </td>

                  {/* Doanh thu */}
                  <td className="px-6 py-3.5 text-right">
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="font-semibold text-slate-800">
                        {fmtFull(revenue)}
                      </span>
                      <div className="w-20 h-1 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-400 rounded-full transition-all"
                          style={{
                            width: `${Math.round((revenue / maxRevenue) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Giá trị đơn TB */}
                  <td className="px-6 py-3.5 text-right">
                    <span className="inline-block bg-slate-50 border border-slate-200 text-slate-600 text-xs font-medium rounded-lg px-2.5 py-1 group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                      {fmtFull(avg)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Totals footer */}
          <tfoot>
            <tr className="bg-indigo-600 text-white text-sm font-semibold">
              <td className="px-6 py-4 rounded-bl-xl">
                <span className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 opacity-80"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  Tổng cộng
                </span>
              </td>
              <td className="px-6 py-4 text-right">
                {totals.orders.toLocaleString()}
              </td>
              <td className="px-6 py-4 text-right">
                {totals.booksSold.toLocaleString()}
              </td>
              <td className="px-6 py-4 text-right">
                {fmtFull(totals.revenue)}
              </td>
              <td className="px-6 py-4 text-right rounded-br-xl">
                <span className="bg-white/20 rounded-lg px-2.5 py-1">
                  {fmtFull(avgOrder)}
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */

export default function RevenueReport() {
  const [chartRange, setChartRange] = useState("year");
  const [chartType, setChartType] = useState("area");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFrom, setAppliedFrom] = useState(null);
  const [appliedTo, setAppliedTo] = useState(null);

  // Data & Loading states
  const [stats, setStats] = useState({
    revenue: 0,
    orders: 0,
    booksSold: 0,
    avgOrder: 0,
    returns: 0,
    chartData: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Fetch data from API
  const fetchData = async (range, from, to) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRevenueStats({
        range: !from && !to ? range : undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setStats(data);
    } catch (err) {
      setError("Lỗi khi tải dữ liệu doanh thu");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch data on mount and when filters change
  useEffect(() => {
    fetchData(chartRange, appliedFrom, appliedTo);
  }, [chartRange, appliedFrom, appliedTo]);

  const handleApply = () => {
    setAppliedFrom(dateFrom || null);
    setAppliedTo(dateTo || null);
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setAppliedFrom(null);
    setAppliedTo(null);
    setChartRange("year");
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportRevenueToExcel({
        range: !appliedFrom && !appliedTo ? chartRange : undefined,
        from: appliedFrom || undefined,
        to: appliedTo || undefined,
      });
    } catch (err) {
      alert("Lỗi khi xuất Excel");
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  const chartData = useMemo(() => stats.chartData || [], [stats.chartData]);
  const tableData = useMemo(() => chartData, [chartData]);
  const isDateMode = !!(appliedFrom || appliedTo);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <AdminBreadcrumb title="Báo cáo doanh thu" />

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          color="bg-indigo-50"
          icon={
            <svg
              className="w-5 h-5 text-indigo-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          }
          label="Tổng doanh thu"
          value={fmtVND(stats.revenue) + " đ"}
          sub="Từ đơn hàng hoàn thành"
          subUp
        />
        <StatCard
          color="bg-blue-50"
          icon={
            <svg
              className="w-5 h-5 text-blue-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          }
          label="Tổng đơn hàng"
          value={stats.orders.toLocaleString()}
          sub="Số lượng đơn hoàn thành"
          subUp
        />
        <StatCard
          color="bg-amber-50"
          icon={
            <svg
              className="w-5 h-5 text-amber-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
              />
            </svg>
          }
          label="Giá trị đơn TB"
          value={fmtVND(stats.avgOrder) + " đ"}
          sub="Trung bình mỗi đơn hàng"
          subUp
        />
        <StatCard
          color="bg-red-50"
          icon={
            <svg
              className="w-5 h-5 text-red-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          }
          label="Số đơn đã hủy"
          value={stats.returns.toLocaleString()}
          sub="Đơn hàng bị hủy"
          subUp={false}
        />
      </div>

      {/* ── Chart ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        {/* Row 1: Title + Export Button */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-700">
            Biểu đồ doanh thu
          </h2>
          <button
            onClick={handleExport}
            disabled={exporting || loading}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3.5 py-2 rounded-lg text-xs font-medium transition-colors"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z"
              />
            </svg>
            {exporting ? "Đang xuất..." : "Xuất Excel"}
          </button>
        </div>

        {/* Row 2: Filters */}
        <div className="flex flex-wrap items-end gap-2 pb-4 mb-4 border-b border-slate-100">
          {/* From */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-medium">
              Từ ngày
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg
                  className="w-3.5 h-3.5 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </span>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => setDateFrom(e.target.value)}
                className="pl-8 pr-2 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-all w-36"
              />
            </div>
          </div>

          <div className="pb-1 text-slate-300 text-xs">→</div>

          {/* To */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-medium">
              Đến ngày
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg
                  className="w-3.5 h-3.5 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </span>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => setDateTo(e.target.value)}
                className="pl-8 pr-2 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-all w-36"
              />
            </div>
          </div>

          {/* Apply / Reset */}
          <div className="flex gap-1.5">
            <button
              onClick={handleApply}
              disabled={!dateFrom && !dateTo}
              className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            >
              <svg
                className="w-3 h-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"
                />
              </svg>
              Áp dụng
            </button>
            {(appliedFrom || appliedTo) && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border border-slate-200"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                Xóa lọc
              </button>
            )}
          </div>

          {/* Active filter badge */}
          {(appliedFrom || appliedTo) && (
            <span className="text-xs text-indigo-600 font-medium bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 rounded-lg">
              {appliedFrom
                ? new Date(appliedFrom).toLocaleDateString("vi-VN")
                : "…"}{" "}
              →{" "}
              {appliedTo
                ? new Date(appliedTo).toLocaleDateString("vi-VN")
                : "…"}
              {chartData.length === 0 && (
                <span className="text-red-500 ml-1">· Không có dữ liệu</span>
              )}
            </span>
          )}

          {/* Range pills + chart type toggle */}
          <div className="ml-auto flex items-center gap-2">
            <div
              className={`flex bg-slate-100 rounded-lg p-0.5 text-xs transition-opacity ${appliedFrom || appliedTo ? "opacity-40 pointer-events-none" : ""}`}
            >
              {[
                ["year", "Cả năm"],
                ["h1", "6T đầu"],
                ["h2", "6T sau"],
              ].map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setChartRange(v)}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                    chartRange === v && !appliedFrom && !appliedTo
                      ? "bg-white shadow text-slate-800"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <div className="flex bg-slate-100 rounded-lg p-0.5">
              <button
                onClick={() => setChartType("area")}
                className={`p-1.5 rounded-md transition-colors ${chartType === "area" ? "bg-white shadow" : "text-slate-400 hover:text-slate-600"}`}
                title="Biểu đồ vùng"
              >
                <svg
                  className="w-4 h-4 text-indigo-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                  />
                </svg>
              </button>
              <button
                onClick={() => setChartType("bar")}
                className={`p-1.5 rounded-md transition-colors ${chartType === "bar" ? "bg-white shadow" : "text-slate-400 hover:text-slate-600"}`}
                title="Biểu đồ cột"
              >
                <svg
                  className="w-4 h-4 text-indigo-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={280}>
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Đang tải dữ liệu...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-sm text-slate-500">Không có dữ liệu</p>
            </div>
          ) : chartType === "area" ? (
            <AreaChart
              data={chartData}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey={isDateMode ? "date" : "month"}
                tick={{ fontSize: 12, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={fmtVND}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                name="revenue"
                stroke="#6366f1"
                strokeWidth={2.5}
                fill="url(#gradRevenue)"
                dot={false}
                activeDot={{ r: 5, fill: "#6366f1" }}
              />
              <Line
                type="monotone"
                dataKey="avgOrder"
                name="avgOrder"
                stroke="#facc15"
                strokeWidth={2}
                dot={false}
              />
            </AreaChart>
          ) : (
            <BarChart
              data={chartData}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
              barSize={24}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey={isDateMode ? "date" : "month"}
                tick={{ fontSize: 12, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={fmtVND}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<CustomTooltip />}
                labelFormatter={(label) => label}
              />
              <Bar
                dataKey="revenue"
                name="revenue"
                fill="#6366f1"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="avgOrder"
                name="avgOrder"
                fill="#facc15"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* ── Revenue Table ── */}
      <RevenueTable data={tableData} isDateMode={isDateMode} />
    </div>
  );
}
