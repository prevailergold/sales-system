// src/components/dashboard/SalesChart.tsx
import React from "react";
import type { SalesDataPoint } from "../../types/dashboard";

interface SalesChartProps {
  data: SalesDataPoint[];
}

const SalesChart: React.FC<SalesChartProps> = ({ data }) => {
  const maxSales = Math.max(...data.map((d) => d.sales));

  return (
    <div className="relative h-64 md:h-72">
      <div className="flex items-end h-full space-x-1">
        {data.slice(-14).map((point, index) => (
          <div key={index} className="flex-1 flex flex-col items-center">
            <div
              className="w-full bg-gradient-to-t from-blue-500 to-blue-300 rounded-t-lg transition-all duration-300 hover:from-blue-600 hover:to-blue-400"
              style={{ height: `${(point.sales / maxSales) * 100}%` }}
              title={`$${point.sales.toLocaleString()}`}
            />
            <span className="text-xs text-gray-600 mt-2">
              {point.date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        ))}
      </div>
      <div className="absolute top-0 left-0 right-0 flex justify-between text-sm text-gray-500">
        <span>Sales Trend (14 days)</span>
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
            <span>Sales</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesChart;
