import React from 'react';
import ReactECharts from 'echarts-for-react';

interface JobStatisticsChartProps {
  data?: number[];
  categories?: string[];
  year?: number;
}

const JobStatisticsChart: React.FC<JobStatisticsChartProps> = ({
  data = [250, 900, 1300, 1100, 1400, 1350, 1500, 2350, 1800, 2200, 1850, 2000],
  categories = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  year = 2024
}) => {
  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: function (params: any) {
        return `${params[0].name} ${year}: ${params[0].value} jobs`;
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '12%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: categories,
      axisLine: {
        lineStyle: {
          color: '#ccc',
          width: 1
        }
      },
      axisLabel: {
        color: '#666',
        margin: 15
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: '#eee',
          type: 'dashed'
        }
      }
    },
    yAxis: {
      type: 'value',
      // min: 0,
      // max: 2400,
      // interval: 600,
      axisLabel: {
        formatter: '{value}',
        color: '#666'
      },
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      splitLine: {
        lineStyle: {
          color: '#eee',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: 'Jobs Created',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: {
          width: 3,
          color: '#4169E1'
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: 'rgba(65, 105, 225, 0.5)'
              },
              {
                offset: 1,
                color: 'rgba(65, 105, 225, 0.1)'
              }
            ]
          }
        },
        data: data
      }
    ]
  };

  return (
    <div className="w-full h-96">
      <ReactECharts option={option} style={{ height: "100%", width: "100%" }} />
    </div>
  );
};

export default JobStatisticsChart;
