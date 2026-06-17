import { useState, useMemo, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Legend,
} from "recharts";

import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import { getStockStatsApi } from "../../api/statApi.js"; // ← import theo cách bạn dùng

// ── Custom Tooltip cho Bar chart ──────────────────────────────
const CustomBarTooltip = ({ active, payload, unit = "" }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-lg">
      <p className="font-semibold mb-0.5">{payload[0]?.payload?.name}</p>
      <p className="text-slate-300">
        {Number(payload[0]?.value).toLocaleString("vi-VN")}
        {unit}
      </p>
    </div>
  );
};

// ── Custom Tooltip cho Pie chart ─────────────────────────────
const CustomPieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-lg">
      <p className="font-semibold">{d?.name}</p>
      <p className="text-slate-300">{d?.display}</p>
    </div>
  );
};

// ── Custom Label cho Pie chart ───────────────────────────────
const renderPieLabel = ({
  cx,
  cy,
  midAngle,
  outerRadius,
  name,
  index,
  data,
}) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 28;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  const total = data?.reduce((s, d) => s + d.value, 0) ?? 1;
  const pct = total > 0 ? Math.round((data?.[index]?.value / total) * 100) : 0;

  return (
    <text
      x={x}
      y={y}
      fill="#475569"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      fontSize={11}
      fontWeight={500}
    >
      {`${name} ${pct}%`}
    </text>
  );
};

// ── Tab config ───────────────────────────────────────────────
const TABS = [
  { key: "overview", label: "Tổng quan" },
  { key: "top", label: "Tồn kho nhiều" },
  { key: "low", label: "Sắp hết hàng" },
  { key: "value", label: "Giá trị tồn kho" },
];

const PIE_COLORS = ["#22c55e", "#eab308", "#ef4444"];
const BAR_COLORS = { top: "#6366f1", low: "#f43f5e", value: "#10b981" };

function StockStatistics() {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Gọi API qua getStockStatsApi()
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await getStockStatsApi(); // ← dùng hàm bạn import
        setStats(response.data); // response.data chính là object từ backend
      } catch (err) {
        console.error("Lỗi khi lấy thống kê tồn kho:", err);
        setError("Không thể tải dữ liệu. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Dữ liệu cho Pie chart
  const overviewData = useMemo(() => {
    if (!stats?.overview) return [];
    return stats.overview.map((item) => ({
      ...item,
      display: `${item.value} sản phẩm`,
    }));
  }, [stats]);

  const topStock = useMemo(() => stats?.topStock || [], [stats]);
  const lowStock = useMemo(() => stats?.lowStock || [], [stats]);
  const valueStock = useMemo(() => stats?.valueStock || [], [stats]);

  // Stat cards
  const statCards = useMemo(() => {
    if (!stats) return [];
    return [
      {
        label: "Tổng sản phẩm",
        value: stats.totalProduct,
        display: `${stats.totalProduct} sản phẩm`,
        border: "border-indigo-200",
        accent: { bg: "bg-indigo-50", text: "text-indigo-600" },
      },
      {
        label: "Tổng tồn kho",
        value: stats.totalStock,
        display: `${stats.totalStock} quyển`,
        border: "border-cyan-200",
        accent: { bg: "bg-cyan-50", text: "text-cyan-600" },
      },
      {
        label: "Giá trị tồn kho",
        value: stats.totalValue,
        display: stats.totalValue.toLocaleString("vi-VN") + " ₫",
        border: "border-amber-200",
        accent: { bg: "bg-amber-50", text: "text-amber-600" },
      },
    ];
  }, [stats]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center text-slate-500">
        Đang tải dữ liệu thống kê...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-96 items-center justify-center text-red-500">
        {error}
      </div>
    );
  }

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách tồn kho", to: "/stocks/list" },
          { label: "Biểu đồ tồn kho" },
        ]}
      />

      <div className="space-y-6">
        {/* Stat cards */}
        {tab === "overview" && (
          <div className="grid grid-cols-3 gap-6">
            {statCards.map((card) => (
              <div
                key={card.label}
                className={`relative rounded-2xl border bg-white p-6 shadow-sm
                  transition-all duration-200 hover:-translate-y-1 hover:shadow-md
                  ${card.border}`}
              >
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className="mt-3 text-3xl font-semibold text-slate-800">
                  {card.display}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Main card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          {/* Header + Tabs */}
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Thống kê tồn kho
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Dữ liệu cập nhật theo thời gian
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
              {TABS.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
                    tab === key
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Chart area */}
          <div className="px-6 py-6">
            {/* Tổng quan – Pie chart */}
            {tab === "overview" && (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={overviewData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={4}
                    labelLine
                    label={(props) =>
                      renderPieLabel({ ...props, data: overviewData })
                    }
                  >
                    {overviewData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                  <Legend
                    formatter={(value) => (
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        {value}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}

            {/* Tồn kho nhiều */}
            {tab === "top" && (
              <>
                <p className="text-xs text-slate-400 mb-4">
                  Top sản phẩm có tồn kho cao nhất
                </p>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={topStock} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      tickFormatter={(value) =>
                        value.length > 10 ? value.slice(0, 10) + "..." : value
                      }
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <Tooltip
                      content={<CustomBarTooltip unit=" quyển" />}
                      cursor={{ fill: "#f8fafc" }}
                    />
                    <Bar
                      dataKey="stock"
                      fill={BAR_COLORS.top}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}

            {/* Sắp hết hàng */}
            {tab === "low" && (
              <>
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <p className="text-xs text-rose-500 font-medium">
                    {lowStock.length} sản phẩm cần nhập thêm hàng
                  </p>
                </div>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={lowStock} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      tickFormatter={(value) =>
                        value.length > 10 ? value.slice(0, 10) + "..." : value
                      }
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <Tooltip
                      content={<CustomBarTooltip unit=" quyển" />}
                      cursor={{ fill: "#fff5f5" }}
                    />
                    <Bar
                      dataKey="stock"
                      fill={BAR_COLORS.low}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}

            {/* Giá trị tồn kho */}
            {tab === "value" && (
              <>
                <p className="text-xs text-slate-400 mb-4">
                  Giá trị tồn kho theo từng sản phẩm (VNĐ)
                </p>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={valueStock} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      tickFormatter={(value) =>
                        value.length > 10 ? value.slice(0, 10) + "..." : value
                      }
                    />
                    <YAxis
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                    />
                    <Tooltip
                      content={<CustomBarTooltip unit=" ₫" />}
                      cursor={{ fill: "#f0fdf4" }}
                    />
                    <Bar
                      dataKey="value"
                      fill={BAR_COLORS.value}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default StockStatistics;
