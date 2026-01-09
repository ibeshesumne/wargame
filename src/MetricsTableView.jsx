import React from 'react';

const MetricsTableView = ({ domains, countryData, getCurrentValue, calculateScaledTarget }) => {
  // Flatten all metrics into a single list
  const allMetrics = [];
  
  Object.entries(domains).forEach(([domainKey, domain]) => {
    domain.capabilities.forEach(capability => {
      capability.metrics.forEach(metric => {
        const current = getCurrentValue(metric.id);
        const developing = calculateScaledTarget(metric.developing, countryData, metric.id, domainKey, 'developing');
        const mature = calculateScaledTarget(metric.mature, countryData, metric.id, domainKey, 'mature');
        const target = calculateScaledTarget(metric.target, countryData, metric.id, domainKey, 'target');
        
        allMetrics.push({
          domain: domain.name,
          capability: capability.name,
          ...metric,
          current,
          developing,
          mature,
          target
        });
      });
    });
  });

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold text-slate-800 mb-4">All Metrics: Current vs Targets</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b-2 border-slate-300">
              <th className="text-left p-3 font-semibold text-slate-700">Metric</th>
              <th className="text-left p-3 font-semibold text-slate-700">Domain</th>
              <th className="text-right p-3 font-semibold text-slate-700">Current</th>
              <th className="text-right p-3 font-semibold text-slate-700">Developing (5-15yr)</th>
              <th className="text-right p-3 font-semibold text-slate-700">Mature (15-25yr)</th>
              <th className="text-right p-3 font-semibold text-slate-700">Target</th>
              <th className="text-center p-3 font-semibold text-slate-700">Unit</th>
            </tr>
          </thead>
          <tbody>
            {allMetrics.map((metric, idx) => (
              <tr 
                key={idx} 
                className={`border-b border-slate-200 hover:bg-slate-50 ${metric.critical ? 'bg-red-50' : ''}`}
              >
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-800">{metric.label}</span>
                    {metric.critical && (
                      <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded">Critical</span>
                    )}
                  </div>
                </td>
                <td className="p-3 text-sm text-slate-600">
                  <div>{metric.domain}</div>
                  <div className="text-xs text-slate-500">{metric.capability}</div>
                </td>
                <td className="p-3 text-right font-semibold text-slate-800">
                  {metric.current.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                </td>
                <td className="p-3 text-right text-slate-700">
                  {metric.developing.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                </td>
                <td className="p-3 text-right text-slate-700">
                  {metric.mature.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                </td>
                <td className="p-3 text-right font-semibold text-blue-700">
                  {metric.target.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                </td>
                <td className="p-3 text-center text-sm text-slate-600">{metric.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MetricsTableView;
