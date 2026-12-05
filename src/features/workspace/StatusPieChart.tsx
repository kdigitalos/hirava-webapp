"use client";

import { useState } from "react";
import ReactECharts from "echarts-for-react";
import "./status-pie-chart.css";

type Status = { name: string; value: number; color?: string };
const colors = ["#5470c6", "#91cc75", "#6e708c", "#ff9948", "#10a4cb"];

/** The legend has its own document flow, independent of the chart's canvas. */
export default function StatusPieChart({ data, loading, error, donut = false }: {
  data: Status[]; loading?: boolean; error?: boolean; donut?: boolean;
}) {
  const [hidden, setHidden] = useState<string[]>([]);
  const values = data.map((item, index) => ({ ...item,
    value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0,
    itemStyle: { color: item.color || colors[index % colors.length] },
  }));
  const total = values.reduce((sum, item) => sum + item.value, 0);
  const visibleTotal = values.reduce((sum, item) => sum + (hidden.includes(item.name) ? 0 : item.value), 0);
  const message = loading ? "Loading chart…" : error ? "Could not load chart data." : !total ? "No data for this period." : !visibleTotal ? "Select a status to show its data." : "";

  return <div className="status-pie">
    <div className="status-pie-legend" aria-label="Chart statuses">
      {values.map(item => <button type="button" key={item.name}
        aria-pressed={!hidden.includes(item.name)} disabled={loading || error}
        onClick={() => setHidden(current => current.includes(item.name) ? current.filter(name => name !== item.name) : [...current, item.name])}>
        <span className="status-pie-swatch" style={{ backgroundColor: item.itemStyle.color }} />
        <span>{item.name}</span><span className="status-pie-count">{item.value}</span>
      </button>)}
    </div>
    <div className="status-pie-plot">
      {message ? <p role="status">{message}</p> : <ReactECharts style={{ height: "100%", width: "100%" }} option={{
        tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)", confine: true },
        legend: { show: false, selected: Object.fromEntries(values.map(item => [item.name, !hidden.includes(item.name)])) },
        series: [{ type: "pie", radius: donut ? ["44%", "76%"] : "76%", center: ["50%", "50%"],
          stillShowZeroSum: false, avoidLabelOverlap: true,
          label: { show: !donut, position: "inside", formatter: (item: { value?: unknown; percent?: number }) => Number(item.value) > 0 ? `${item.percent}%` : "", fontSize: 12 },
          labelLine: { show: false }, data: values,
        }],
      }} />}
    </div>
  </div>;
}
