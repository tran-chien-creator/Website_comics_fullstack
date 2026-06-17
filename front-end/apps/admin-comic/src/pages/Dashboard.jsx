import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { Book, FileText, Users, DollarSign } from "lucide-react";
import { getDashboardStatsApi } from "../api/statApi";

const accentMap = {
  blue: {
    bg: "bg-blue-50",
    text: "text-blue-600",
  },
  violet: {
    bg: "bg-violet-50",
    text: "text-violet-600",
  },
  emerald: {
    bg: "bg-emerald-50",
    text: "text-emerald-600",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-600",
  },
};

const INITIAL_DASHBOARD_STATE = {
  totalProduct: 0,
  totalOrders: 0,
  totalUsers: 0,
  totalRevenue: 0,
  todayProducts: 0,
  todayOrders: 0,
  todayUsers: 0,
  todayRevenue: 0,
  weeklyRevenue: [],
  topComics: [],
  recentTransactions: [],
};

/* ================= CHART DATA ================= */

const WEEK_DATA = [
  { label: "T2", revenue: 12000000 },
  { label: "T3", revenue: 18000000 },
  { label: "T4", revenue: 15000000 },
  { label: "T5", revenue: 22000000 },
  { label: "T6", revenue: 30000000 },
  { label: "T7", revenue: 26000000 },
  { label: "CN", revenue: 38000000 },
];

/* ================= OTHER DATA ================= */

const topComics = [
  { id: 1, name: "One Piece", views: 5200, sales: 320 },
  { id: 2, name: "Naruto", views: 4300, sales: 280 },
  { id: 3, name: "Attack on Titan", views: 3000, sales: 210 },
  { id: 4, name: "Demon Slayer", views: 2500, sales: 190 },
];

const RECENT_TRANSACTIONS = [
  {
    id: "ORD-8821",
    customer: "Nguyễn Minh Tuấn",
    amount: 320000,
    status: "completed",
    date: "19/03/2026",
    items: 4,
  },
  {
    id: "ORD-8820",
    customer: "Trần Thị Lan",
    amount: 185000,
    status: "completed",
    date: "19/03/2026",
    items: 2,
  },
  {
    id: "ORD-8819",
    customer: "Lê Văn Hùng",
    amount: 540000,
    status: "pending",
    date: "18/03/2026",
    items: 6,
  },
  {
    id: "ORD-8818",
    customer: "Phạm Thu Hà",
    amount: 97000,
    status: "completed",
    date: "18/03/2026",
    items: 1,
  },
  {
    id: "ORD-8817",
    customer: "Đỗ Quang Vinh",
    amount: 430000,
    status: "refunded",
    date: "17/03/2026",
    items: 5,
  },
];

const STATUS_MAP = {
  completed: {
    label: "Hoàn thành",
    cls: "bg-green-100 text-green-700",
  },
  pending: {
    label: "Chờ xử lý",
    cls: "bg-yellow-100 text-yellow-700",
  },
  refunded: {
    label: "Hoàn tiền",
    cls: "bg-red-100 text-red-600",
  },
};

const fmt = (n) =>
  n >= 1000000 ? (n / 1000000).toFixed(0) + "M" : (n / 1000).toFixed(0) + "K";

const money = (n) =>
  n.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
  });

/* ================= TOOLTIP ================= */

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-2">{label}</p>

      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          Doanh thu:
          <span className="font-semibold ml-1">{fmt(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

/* ================= COMPONENT ================= */

function Dashboard() {
  const [dashboardData, setDashboardData] = useState(INITIAL_DASHBOARD_STATE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await getDashboardStatsApi();

        setDashboardData({
          totalProduct: data.totalProduct ?? 0,
          totalOrders: data.totalOrders ?? 0,
          totalUsers: data.totalUsers ?? 0,
          totalRevenue: data.totalRevenue ?? 0,
          todayProducts: data.todayProducts ?? 0,
          todayOrders: data.todayOrders ?? 0,
          todayUsers: data.todayUsers ?? 0,
          todayRevenue: data.todayRevenue ?? 0,
          weeklyRevenue:
            Array.isArray(data.weeklyRevenue) && data.weeklyRevenue.length
              ? data.weeklyRevenue
              : WEEK_DATA,
          topComics: Array.isArray(data.topComics) ? data.topComics : [],
          recentTransactions: Array.isArray(data.recentTransactions)
            ? data.recentTransactions
            : [],
        });
      } catch (err) {
        console.error("Dashboard API error:", err);
        setError("Không tải được dữ liệu thống kê. Vui lòng thử lại.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const stats = [
    {
      title: "Tổng truyện",
      value: dashboardData.totalProduct,
      note: `+${dashboardData.todayProducts} truyện hôm nay`,
      icon: Book,
      accent: "blue",
    },
    {
      title: "Tổng đơn hàng",
      value: dashboardData.totalOrders,
      note: `+${dashboardData.todayOrders} đơn hàng hôm nay`,
      icon: FileText,
      accent: "violet",
    },
    {
      title: "Tổng người dùng",
      value: dashboardData.totalUsers,
      note: `+${dashboardData.todayUsers} người dùng mới`,
      icon: Users,
      accent: "emerald",
    },
    {
      title: "Tổng doanh thu",
      value: money(dashboardData.totalRevenue),
      note: `+${money(dashboardData.todayRevenue)} hôm nay`,
      icon: DollarSign,
      accent: "amber",
    },
  ];

  const chartData =
    dashboardData.weeklyRevenue.length > 0
      ? dashboardData.weeklyRevenue
      : WEEK_DATA;

  const topComicsData =
    dashboardData.topComics.length > 0 ? dashboardData.topComics : topComics;

  const recentTransactionsData =
    dashboardData.recentTransactions.length > 0
      ? dashboardData.recentTransactions
      : RECENT_TRANSACTIONS;

  return (
    <div className="bg-slate-100 min-h-screen">
      {/* breadcrumb */}
      <div className="mb-6 rounded-xl bg-white px-6 py-4 shadow-sm border border-slate-200">
        <div className="text-sm font-medium text-slate-800">Tổng quan</div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3">
          {error}
        </div>
      )}

      {loading && (
        <div className="mb-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 px-4 py-3">
          Đang tải dữ liệu thống kê...
        </div>
      )}

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((item, index) => {
          const Icon = item.icon;
          const accent = accentMap[item.accent];

          return (
            <div
              key={index}
              className="bg-white rounded-2xl shadow-sm p-5 flex gap-4 items-start border border-slate-100"
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${accent.bg}`}
              >
                <Icon className={`${accent.text} h-5 w-5`} />
              </div>

              <div>
                <p className="text-xs text-slate-400">{item.title}</p>

                <p className="text-lg font-bold text-slate-800">{item.value}</p>

                {item.note && (
                  <p className="text-xs mt-1 font-medium text-green-600">
                    ▲ {item.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CHART */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-slate-800">
            Biểu đồ doanh thu 7 ngày
          </h2>

          <p className="text-xs text-slate-400 mt-1">
            Doanh thu theo từng ngày trong tuần
          </p>
        </div>

        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />

                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />

            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#94a3b8" }}
            />

            <YAxis
              tickFormatter={fmt}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
            />

            <Tooltip content={<ChartTooltip />} />

            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#6366f1"
              strokeWidth={3}
              fill="url(#gradRevenue)"
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-800">Top Comics</h2>
            <button className="text-xs text-indigo-600 font-medium">
              Xem tất cả →
            </button>
          </div>

          <div className="space-y-3">
            {topComicsData.map((comic, i) => (
              <div key={comic.id} className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-md bg-slate-100 flex items-center justify-center text-xs font-bold">
                  {i + 1}
                </span>

                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-700">
                    {comic.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {comic.views} lượt xem
                  </p>
                </div>

                <span className="text-xs font-semibold text-emerald-600">
                  {comic.sales} cuốn
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-800">
              Giao dịch gần đây
            </h2>
            <button className="text-xs text-indigo-600 font-medium">
              Xem tất cả →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  {[
                    "Mã đơn",
                    "Khách hàng",
                    "Số lượng",
                    "Tổng tiền",
                    "Trạng thái",
                    "Ngày",
                  ].map((h) => (
                    <th
                      key={h}
                      className="pb-2.5 text-xs text-slate-400 text-center"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {recentTransactionsData.map((tx) => {
                  const s = STATUS_MAP[tx.status] || STATUS_MAP.pending;

                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-slate-50 hover:bg-slate-50"
                    >
                      <td className="py-3 text-indigo-600 font-semibold text-xs text-center">
                        {tx.id}
                      </td>

                      <td className="py-3 text-xs text-center">
                        {tx.customer}
                      </td>

                      <td className="py-3 text-xs text-center">
                        {tx.items} cuốn
                      </td>

                      <td className="py-3 font-semibold text-xs text-center">
                        {money(tx.amount)}
                      </td>

                      <td className="py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs ${s.cls}`}
                        >
                          {s.label}
                        </span>
                      </td>

                      <td className="py-3 text-slate-400 text-xs text-center">
                        {tx.date}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
