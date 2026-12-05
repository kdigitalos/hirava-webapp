'use client';
import React from 'react';
import ReactECharts from 'echarts-for-react';

interface SortedScoreChartProps {
    data?: any
}

const EChartBar: React.FC<SortedScoreChartProps> = ({ data }) => {
    // Filter and sort scores (only numeric)
    const names = data?.map((d: any) => d?.label);
    const scores = data.map((d: any) => d?.value);

    const option = {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params: any) => {
                const data = params[0];
                return `${data.name} - ${data.value}`;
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
            data: names,
            axisLabel: { interval: 0, rotate: 30, color: '#666', margin: 15 },
            axisLine: { lineStyle: { color: '#ccc', width: 1 } },
            splitLine: {
                show: true,
                lineStyle: { color: '#eee', type: 'dashed' }
            }
        },
        yAxis: {
            type: 'value',
            // min: 0,
            // max: 10,
            // interval: 2,
            axisLabel: { color: '#666', formatter: '{value}' },
            axisLine: { show: false },
            axisTick: { show: false },
            splitLine: {
                lineStyle: { color: '#eee', type: 'dashed' }
            }
        },
        series: [
            {
                name: 'Score',
                type: 'bar',
                barWidth: '60%',
                data: scores,
                itemStyle: {
                    color: '#f3e8ff'
                },
                emphasis: {
                    itemStyle: {
                        color: '#a855f7'
                    }
                }
            }
        ]
    };

    return (
        <div className="w-full h-[350px]">
            <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
        </div>
    );
};

export default EChartBar;
