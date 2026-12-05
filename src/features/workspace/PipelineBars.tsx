import "./pipeline-bars.css";

/** Text lives in document flow so chart resizing cannot crop stage names. */
export function PipelineBars({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const maximum = Math.max(1, ...data.map(item => item.value));
  return <dl className="pipeline-bars">
    {data.map(item => <div className="pipeline-bar-row" key={item.label}>
      <dt>{item.label}</dt>
      <dd>
        <div className="pipeline-bar-values"><span>{item.value} candidates</span><strong>{total ? Math.round(item.value / total * 100) : 0}%</strong></div>
        <div className="pipeline-bar-track" aria-hidden="true"><span style={{ width: `${item.value / maximum * 100}%` }} /></div>
      </dd>
    </div>)}
  </dl>;
}
