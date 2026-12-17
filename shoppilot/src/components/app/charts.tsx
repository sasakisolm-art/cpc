"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface SeriesPoint {
  label: string;
  revenue: number;
  orders: number;
  previousRevenue: number;
}

const axis = { fontSize: 11, fill: "#64748b" };

function money(currency: string, compact = false) {
  return (v: number) =>
    new Intl.NumberFormat("fr-FR", { style: "currency", currency, maximumFractionDigits: 0, notation: compact ? "compact" : "standard" }).format(v);
}

function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string; dataKey: string }[];
  label?: string;
  format: Record<string, (v: number) => string>;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 text-xs shadow-elevated">
      <p className="mb-1 font-medium text-foreground">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          {p.name}
          <span className="ml-auto pl-4 font-medium tabular-nums text-foreground">{(format[p.dataKey] ?? String)(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function RevenueChart({ data, currency, showPrevious = true }: { data: SeriesPoint[]; currency: string; showPrevious?: boolean }) {
  const fmt = money(currency);
  return (
    <div className="h-72 w-full" role="img" aria-label="Évolution du chiffre d'affaires">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#635BFF" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#635BFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#eef2f7" />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={64} tickFormatter={money(currency, true)} />
          <Tooltip cursor={{ stroke: "#c7c4ff" }} content={<ChartTooltip format={{ revenue: fmt, previousRevenue: fmt }} />} />
          {showPrevious && <Line type="monotone" dataKey="previousRevenue" name="Période précédente" stroke="#94a3b8" strokeDasharray="4 4" dot={false} strokeWidth={1.5} />}
          <Area type="monotone" dataKey="revenue" name="Chiffre d'affaires" stroke="#635BFF" strokeWidth={2} fill="url(#rev)" activeDot={{ r: 4 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function OrdersChart({ data }: { data: SeriesPoint[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Évolution du nombre de commandes">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#eef2f7" />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
          <Tooltip cursor={{ fill: "#f1f5f9" }} content={<ChartTooltip format={{ orders: (v) => String(v) }} />} />
          <Bar dataKey="orders" name="Commandes" fill="#635BFF" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProductBarChart({ data, currency }: { data: { title: string; revenue: number }[]; currency: string }) {
  const fmt = money(currency);
  return (
    <div className="w-full" style={{ height: Math.max(160, data.length * 36) }} role="img" aria-label="Chiffre d'affaires par produit">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="title" tick={axis} tickLine={false} axisLine={false} width={140} tickFormatter={(t: string) => (t.length > 22 ? `${t.slice(0, 21)}…` : t)} />
          <Tooltip cursor={{ fill: "#f8fafc" }} content={<ChartTooltip format={{ revenue: fmt }} />} />
          <Bar dataKey="revenue" name="Chiffre d'affaires" fill="#635BFF" radius={[0, 4, 4, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
