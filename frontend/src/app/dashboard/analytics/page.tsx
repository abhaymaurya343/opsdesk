'use client';

import { useEffect, useState } from 'react';
import { analyticsService } from '@/services/complaints';
import { AnalyticsData } from '@/types';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, BarElement, LineElement, PointElement, Title, Filler
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { BarChart2, TrendingUp, PieChart } from 'lucide-react';

ChartJS.register(
  ArcElement, Tooltip, Legend, CategoryScale, LinearScale,
  BarElement, LineElement, PointElement, Title, Filler
);

const CHART_COLORS = ['#22d3ee', '#818cf8', '#f59e0b', '#f43f5e', '#10b981', '#8b5cf6'];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsService.getDashboardAnalytics()
      .then(d => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <span className="spinner" style={{ width: '36px', height: '36px' }} />
        <span style={{ color: 'var(--text-muted)' }}>Loading analytics...</span>
      </div>
    );
  }

  if (!data) return null;

  const chartOpts = {
    plugins: { legend: { labels: { color: '#94a3b8', font: { size: 12 } } } },
    responsive: true,
    maintainAspectRatio: false,
  };

  const statusData = {
    labels: ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Escalated'],
    datasets: [{
      data: [
        data.openComplaints, data.assignedComplaints, data.inProgressComplaints,
        data.resolvedComplaints, data.closedComplaints, data.escalatedComplaints,
      ],
      backgroundColor: CHART_COLORS.map(c => c + '33'),
      borderColor: CHART_COLORS,
      borderWidth: 2,
    }],
  };

  const deptData = {
    labels: data.byDepartment.map(d => d.name),
    datasets: [{
      label: 'Complaints',
      data: data.byDepartment.map(d => d.count),
      backgroundColor: CHART_COLORS.map(c => c + '33'),
      borderColor: CHART_COLORS,
      borderWidth: 2,
      borderRadius: 6,
    }],
  };

  const priorityData = {
    labels: data.byPriority.map(p => p.priority),
    datasets: [{
      data: data.byPriority.map(p => p.count),
      backgroundColor: ['#94a3b833', '#22d3ee33', '#f59e0b33', '#f43f5e33'],
      borderColor: ['#94a3b8', '#22d3ee', '#f59e0b', '#f43f5e'],
      borderWidth: 2,
    }],
  };

  const trendData = {
    labels: data.monthlyTrend.map(t => t.month),
    datasets: [{
      label: 'Complaints',
      data: data.monthlyTrend.map(t => t.count),
      borderColor: '#22d3ee',
      backgroundColor: 'rgba(34,211,238,0.1)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#22d3ee',
      pointRadius: 4,
    }],
  };

  const barOpts = {
    ...chartOpts,
    scales: {
      x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } },
      y: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } },
    },
  };

  const kpis = [
    { label: 'Total', value: data.totalComplaints, color: '#818cf8' },
    { label: 'Open', value: data.openComplaints, color: '#22d3ee' },
    { label: 'Resolved', value: data.resolvedComplaints, color: '#10b981' },
    { label: 'Escalated', value: data.escalatedComplaints, color: '#f43f5e' },
    { label: 'Resolution Rate', value: data.totalComplaints > 0 ? `${Math.round((data.resolvedComplaints + data.closedComplaints) / data.totalComplaints * 100)}%` : '0%', color: '#f59e0b' },
  ];

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '1200px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BarChart2 size={22} style={{ color: '#22d3ee' }} />
          Analytics Dashboard
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
          Real-time operational insights across all complaint activity
        </p>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '14px', marginBottom: '28px' }}>
        {kpis.map(kpi => (
          <div key={kpi.label} className="stat-card" style={{ textAlign: 'center', padding: '18px 12px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', fontWeight: 500 }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '16px', fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PieChart size={15} /> Status Distribution
          </h3>
          <div style={{ height: '240px' }}>
            <Doughnut data={statusData} options={{ ...chartOpts, cutout: '65%' } as object} />
          </div>
        </div>

        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '16px', fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PieChart size={15} /> Priority Breakdown
          </h3>
          <div style={{ height: '240px' }}>
            <Doughnut data={priorityData} options={{ ...chartOpts, cutout: '65%' } as object} />
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '16px', fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BarChart2 size={15} /> Complaints by Department
          </h3>
          <div style={{ height: '240px' }}>
            <Bar data={deptData} options={barOpts as object} />
          </div>
        </div>

        <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
          <h3 style={{ fontWeight: 600, marginBottom: '16px', fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={15} /> Monthly Trend
          </h3>
          <div style={{ height: '240px' }}>
            <Line data={trendData} options={barOpts as object} />
          </div>
        </div>
      </div>
    </div>
  );
}
