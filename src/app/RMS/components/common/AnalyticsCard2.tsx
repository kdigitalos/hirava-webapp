import React from 'react';
import { HvIcon } from '@/features/hv/HvIcon';
import { CountUp } from '@/features/hv/primitives';

type AnalyticsData = {
  title: string;
  timePeriod: string;
  percentageIncrease: string;
  isIncrease: boolean;
  total: string;
  totalColor: string;
  icon?: string;
  tone?: string;
};

type AnalyticsCard2Props = {
  analyticsData: AnalyticsData;
};

// Analytics KPI in the prototype's `card kpi` style (new screens/analytics.html). Same title, period, total and change.
const AnalyticsCard2: React.FC<AnalyticsCard2Props> = ({ analyticsData }) => {
  const change = parseFloat(analyticsData.percentageIncrease);
  const total = Number(analyticsData.total);
  return (
    <div className="card kpi lift">
      <div className="k-top"><span className={`k-ico ${analyticsData.tone ?? ""}`}><HvIcon name={analyticsData.icon ?? "chart"} /></span>{analyticsData.title}</div>
      <div className="k-val">{Number.isFinite(total) ? <CountUp value={total} /> : analyticsData.total}</div>
      <div className="k-sub">{analyticsData.timePeriod}</div>
      <div className="tr" style={parseInt(analyticsData.percentageIncrease) > 0 ? undefined : { color: "var(--red)" }}>
        {analyticsData.isIncrease ? "▲" : "▼"} {change?.toFixed(2)}%
      </div>
    </div>
  );
};

export default AnalyticsCard2;
