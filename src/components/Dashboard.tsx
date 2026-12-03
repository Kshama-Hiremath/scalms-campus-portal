import React, { useEffect, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Wrench,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Sparkles,
  ChevronRight,
  Layers,
  Activity,
  AlertCircle,
  Building,
  Tag,
  Users,
  ShieldCheck,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { useAuth } from '../context/AuthContext.tsx';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { token, user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeChartTab, setActiveChartTab] = useState<'categories' | 'departments'>('categories');

  const fetchStats = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch('/api/dashboard/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const stats = await res.json();
        setData(stats);
      }
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  if (loading || !data) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[460px]">
        <div className="flex flex-col items-center space-y-4 bg-white px-8 py-7 rounded-2xl border border-slate-200 shadow-sm">
          <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-center">
            <div className="text-sm font-semibold text-slate-800">Aggregating Campus Asset Telemetry</div>
            <div className="text-xs text-slate-500 mt-1">Retrieving live registry data, allocations & audit logs...</div>
          </div>
        </div>
      </div>
    );
  }

  const { summary, charts, alerts } = data;

  const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
    AVAILABLE: { color: '#10b981', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Available' },
    ALLOCATED: { color: '#3b82f6', bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Allocated' },
    UNDER_MAINTENANCE: { color: '#f59e0b', bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Maintenance' },
    DAMAGED: { color: '#ef4444', bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Damaged' },
    REGISTERED: { color: '#6366f1', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'Registered' },
    RETIREMENT_PENDING: { color: '#ec4899', bg: 'bg-pink-50 text-pink-700 border-pink-200', label: 'Pending Retirement' },
    RETIRED: { color: '#64748b', bg: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Retired' },
    DISPOSED: { color: '#475569', bg: 'bg-slate-200 text-slate-800 border-slate-300', label: 'Disposed' },
  };

  const CATEGORY_COLORS = [
    '#0284c7', // Sky Blue
    '#0d9488', // Teal
    '#8b5cf6', // Violet
    '#ea580c', // Orange
    '#e11d48', // Rose
    '#16a34a', // Emerald
    '#d97706', // Amber
    '#6366f1', // Indigo
    '#0891b2', // Cyan
    '#4f46e5', // Royal
  ];

  const CONDITION_COLORS: Record<string, string> = {
    EXCELLENT: '#10b981',
    GOOD: '#3b82f6',
    FAIR: '#f59e0b',
    POOR: '#ea580c',
    DAMAGED: '#ef4444',
    NEW: '#06b6d4',
  };

  const totalConditionAssets = (charts.assetsByCondition || []).reduce(
    (acc: number, c: any) => acc + (c.value || 0),
    0
  );

  const totalCategoryAssets = (charts.assetsByCategory || []).reduce(
    (acc: number, c: any) => acc + (c.value || 0),
    0
  );

  // Clean Custom Tooltip
  const CustomChartTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const p = payload[0];
      return (
        <div className="bg-slate-900 text-white text-xs rounded-lg px-3 py-2 shadow-xl border border-slate-800 z-50">
          <div className="font-semibold text-slate-200 mb-0.5">{label || p.name}</div>
          <div className="flex items-center gap-2 text-slate-300">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || p.fill || '#10b981' }}></span>
            <span>Count / Value:</span>
            <span className="font-bold text-white font-mono">{p.value?.toLocaleString()}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner / Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Executive Asset Overview</h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Telemetry
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
            Real-time physical asset health, procurement outlays, and lifecycle stages across BMS Institute of Technology campus.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
          <button
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            title="Refresh telemetry"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/90 rounded-xl transition border border-slate-200 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
          </button>
          <button
            onClick={() => onNavigate('assets')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition"
          >
            <span>Asset Registry</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Assets */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Registry</span>
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/60">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight font-mono">{summary.totalAssets}</div>
            <div className="text-xs text-slate-500 mt-2 flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                <CheckCircle2 className="w-3 h-3" />
                {summary.availableAssets} Available
              </span>
              <span className="inline-flex items-center gap-1 text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                {summary.allocatedAssets} Allocated
              </span>
            </div>
          </div>
        </div>

        {/* Total Valuation */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-emerald-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Procured Valuation</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
              ₹{(summary.totalProcurementValue / 100000).toFixed(2)} <span className="text-base font-medium text-slate-600">Lakh</span>
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Capital equipment investment</span>
              <span className="font-semibold text-emerald-700 font-mono">₹{summary.totalProcurementValue.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Maintenance / Repair */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-amber-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Under Maintenance</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-amber-600 tracking-tight font-mono">{summary.underMaintenance}</div>
            <div className="text-xs text-slate-500 mt-2 flex items-center justify-between">
              <span>Repair expenditure:</span>
              <span className="font-semibold text-slate-800 font-mono">₹{(summary.totalMaintenanceCost || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Expiring (30 Days) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-rose-200 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Expiring (30 Days)</span>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200/60">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-rose-600 tracking-tight font-mono">
              {summary.warrantyExpiringCount + summary.amcExpiringCount}
            </div>
            <div className="text-xs text-slate-500 mt-2 flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-rose-700">{summary.warrantyExpiringCount} Warranty</span>
              <span>•</span>
              <span className="font-semibold text-slate-700">{summary.amcExpiringCount} AMC Contract</span>
            </div>
          </div>
        </div>
      </div>

      {/* Expiry Action Banner */}
      {(summary.warrantyExpiringCount > 0 || summary.amcExpiringCount > 0) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center space-x-3.5">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5 sm:mt-0">
              <AlertTriangle className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <div className="text-sm font-bold text-amber-950">
                Action Required: {summary.warrantyExpiringCount + summary.amcExpiringCount} Asset Coverage Contracts Expiring Soon
              </div>
              <div className="text-xs text-amber-800/90 mt-0.5">
                {summary.warrantyExpiringCount} assets have OEM warranties and {summary.amcExpiringCount} have AMC agreements nearing renewal. Review terms to prevent lapses.
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('reports')}
            className="self-start sm:self-center shrink-0 px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold transition shadow-xs"
          >
            Inspect Expiry Report
          </button>
        </div>
      )}

      {/* Main Charts Section - 2 Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Category Breakdown with clean donut & interactive legend list */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Assets by Category</h2>
              <p className="text-xs text-slate-500">Distribution across 10 IT, computing, and laboratory categories</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 self-start sm:self-auto">
              {totalCategoryAssets} Total Assets
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
            {/* Donut Chart */}
            <div className="sm:col-span-6 h-56 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.assetsByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                  >
                    {charts.assetsByCategory.map((entry: any, index: number) => (
                      <Cell key={`cat-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-bold text-slate-900 font-mono">{totalCategoryAssets}</span>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Assets</span>
              </div>
            </div>

            {/* Structured Compact Category Legend */}
            <div className="sm:col-span-6 max-h-56 overflow-y-auto pr-1 space-y-1.5 scrollbar-thin">
              {charts.assetsByCategory.map((cat: any, i: number) => {
                const color = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
                const pct = totalCategoryAssets > 0 ? Math.round((cat.value / totalCategoryAssets) * 100) : 0;
                return (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 text-xs transition"
                  >
                    <div className="flex items-center space-x-2 min-w-0 pr-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="truncate text-slate-700 font-medium" title={cat.name}>
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono">
                      <span className="font-semibold text-slate-900">{cat.value}</span>
                      <span className="text-[10px] text-slate-400 w-7 text-right">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Card: Operational Statuses Bar Chart */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Asset Operational Statuses</h2>
              <p className="text-xs text-slate-500">Lifecycle operational readiness across campus</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 self-start sm:self-auto">
              8 Lifecycle States
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.assetsByStatus}
                margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  tick={({ x, y, payload }) => {
                    const cfg = STATUS_CONFIG[payload.value];
                    const label = cfg ? cfg.label : payload.value;
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text
                          x={0}
                          y={0}
                          dy={12}
                          textAnchor="end"
                          fill="#64748b"
                          transform="rotate(-25)"
                          fontSize={10}
                          fontWeight={500}
                        >
                          {label}
                        </text>
                      </g>
                    );
                  }}
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip content={<CustomChartTooltip />} />
                <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]}>
                  {charts.assetsByStatus.map((entry: any) => {
                    const cfg = STATUS_CONFIG[entry.name];
                    return <Cell key={`status-${entry.name}`} fill={cfg ? cfg.color : '#3b82f6'} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick status chips */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
            {charts.assetsByStatus.map((s: any) => {
              const cfg = STATUS_CONFIG[s.name] || { bg: 'bg-slate-100 text-slate-700 border-slate-200', label: s.name };
              return (
                <span
                  key={s.name}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${cfg.bg}`}
                >
                  <span>{cfg.label}:</span>
                  <span className="font-bold font-mono">{s.value}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Department Distribution (Horizontal Bar Chart with clean truncated labels) */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Assets by Academic Department</h2>
              <p className="text-xs text-slate-500">Equipment allocated per academic wing & central administration</p>
            </div>
            {['SUPER_ADMIN', 'ASSET_MANAGER'].includes(user?.role || '') && (
              <button
                onClick={() => onNavigate('master_data')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1 self-start sm:self-auto"
              >
                <span>Manage Depts</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.assetsByDepartment}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  tick={({ x, y, payload }) => {
                    // Truncate cleanly if too long
                    const text = payload.value.length > 20 ? `${payload.value.substring(0, 18)}...` : payload.value;
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <title>{payload.value}</title>
                        <text x={-5} y={3} textAnchor="end" fill="#334155" fontSize={11} fontWeight={500}>
                          {text}
                        </text>
                      </g>
                    );
                  }}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Bar
                  dataKey="value"
                  fill="#0d9488"
                  radius={[0, 6, 6, 0]}
                  name="Assigned Assets"
                >
                  {charts.assetsByDepartment.map((entry: any, index: number) => {
                    const deptColors = ['#0284c7', '#0d9488', '#8b5cf6', '#ea580c', '#10b981'];
                    return <Cell key={`dept-${index}`} fill={deptColors[index % deptColors.length]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Physical Condition Rating */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Physical Health & Condition</h2>
              <p className="text-xs text-slate-500">Hardware condition audited across laboratories & offices</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 self-start sm:self-auto">
              Audit Health Index
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
            <div className="sm:col-span-6 h-56 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.assetsByCondition}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                  >
                    {charts.assetsByCondition.map((entry: any, index: number) => (
                      <Cell key={`cond-${index}`} fill={CONDITION_COLORS[entry.name] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-bold text-emerald-600 font-mono">
                  {Math.round(
                    ((charts.assetsByCondition.find((c: any) => c.name === 'EXCELLENT')?.value || 0) /
                      (totalConditionAssets || 1)) *
                      100
                  )}%
                </span>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Excellent</span>
              </div>
            </div>

            {/* Condition Badges with progress bars */}
            <div className="sm:col-span-6 space-y-2.5">
              {charts.assetsByCondition.map((item: any) => {
                const color = CONDITION_COLORS[item.name] || '#64748b';
                const pct = totalConditionAssets > 0 ? Math.round((item.value / totalConditionAssets) * 100) : 0;
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-slate-700">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        <span>{item.name}</span>
                      </div>
                      <div className="font-mono text-slate-900 font-semibold">
                        {item.value} <span className="text-slate-400 text-[10px]">({pct}%)</span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Procurement & Maintenance Financial Outlay Trend Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Institutional Financial Outlays</h2>
            <p className="text-xs text-slate-500">Monthly capital equipment purchases vs. maintenance expenditures</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              Procurement Outlay
            </span>
            <span className="flex items-center gap-1.5 text-amber-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              Maintenance Spend
            </span>
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={charts.monthlyProcurement}
              margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val) => `₹${(val / 100000).toFixed(0)}L`}
              />
              <Tooltip
                formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, 'Outlay']}
                labelFormatter={(label) => `Month: ${label}`}
              />
              <Bar dataKey="amount" name="Procurement Outlay" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Action Bar / Standard Campus Lifecycle Workflows */}
      <div className="p-6 bg-slate-900 rounded-2xl text-white flex flex-col md:flex-row items-center justify-between gap-5 shadow-lg">
        <div className="space-y-1 text-center md:text-left">
          <div className="text-base font-bold tracking-tight flex items-center justify-center md:justify-start gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Standard Campus Lifecycle Operations
          </div>
          <div className="text-xs text-slate-400 leading-relaxed max-w-xl">
            Quickly register newly delivered hardware, execute faculty allocations, raise technician repair orders, or generate compliance audit reports.
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
          {['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER'].includes(user?.role || '') && (
            <button
              onClick={() => onNavigate('assets')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition active:scale-95"
            >
              Register Asset
            </button>
          )}
          {['SUPER_ADMIN', 'ASSET_MANAGER'].includes(user?.role || '') && (
            <button
              onClick={() => onNavigate('allocations')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold border border-slate-700 transition active:scale-95"
            >
              Allocate Equipment
            </button>
          )}
          <button
            onClick={() => onNavigate('maintenance')}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold border border-slate-700 transition active:scale-95"
          >
            Raise Repair Ticket
          </button>
          {['SUPER_ADMIN', 'ASSET_MANAGER', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD'].includes(user?.role || '') && (
            <button
              onClick={() => onNavigate('reports')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold border border-slate-700 transition active:scale-95"
            >
              Export Reports
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
