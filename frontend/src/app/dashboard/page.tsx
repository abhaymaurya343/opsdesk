'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { analyticsService } from '@/services/complaints';
import { complaintService } from '@/services/complaints';
import { AnalyticsData, Complaint } from '@/types';
import { FileText, Clock, CheckCircle, AlertTriangle, TrendingUp, PlusCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const StatusBadge = ({ status }: { status: string }) => (
  <span className={`badge badge-${status.toLowerCase().replace('_', '_')}`}>
    {status.replace('_', ' ')}
  </span>
);

const PriorityBadge = ({ priority }: { priority: string }) => (
  <span className={`badge badge-${priority.toLowerCase()}`}>
    {priority}
  </span>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [analyticsData, complaintsData] = await Promise.all([
        analyticsService.getDashboardAnalytics(),
        complaintService.getComplaints({ page: 1, pageSize: 8 }),
      ]);
      setAnalytics(analyticsData);
      setComplaints(complaintsData.data || []);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const stats = analytics ? [
    { label: 'Total Complaints', value: analytics.totalComplaints, icon: <FileText size={20} />, color: '#818cf8', bg: 'rgba(129,140,248,0.1)' },
    { label: 'Open', value: analytics.openComplaints, icon: <Clock size={20} />, color: '#22d3ee', bg: 'rgba(34,211,238,0.1)' },
    { label: 'In Progress', value: analytics.inProgressComplaints, icon: <TrendingUp size={20} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    { label: 'Escalated', value: analytics.escalatedComplaints, icon: <AlertTriangle size={20} />, color: '#f43f5e', bg: 'rgba(244,63,94,0.1)' },
    { label: 'Resolved', value: analytics.resolvedComplaints, icon: <CheckCircle size={20} />, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  ] : [];

  const timeAgo = (date: string) => {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <span className="spinner" style={{ width: '36px', height: '36px' }} />
        <span style={{ color: 'var(--text-muted)' }}>Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '1200px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '4px' }}>
            Good day, <span className="gradient-text">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Link href="/dashboard/complaints/new" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          <PlusCircle size={16} />
          New Complaint
        </Link>
      </div>

      {/* Stat Cards */}
      {analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          {stats.map(stat => (
            <div key={stat.label} className="stat-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '10px',
                  background: stat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: stat.color,
                }}>
                  {stat.icon}
                </div>
                <span style={{ fontSize: '2rem', fontWeight: 700, color: stat.color, lineHeight: 1 }}>
                  {stat.value}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SLA Warning Banner */}
      {analytics && analytics.escalatedComplaints > 0 && (
        <div style={{
          background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)',
          borderRadius: '12px', padding: '14px 18px', marginBottom: '24px',
          display: 'flex', alignItems: 'center', gap: '12px',
        }}>
          <AlertTriangle size={18} color="#f43f5e" />
          <div style={{ flex: 1 }}>
            <span style={{ fontWeight: 600, color: '#f43f5e', fontSize: '0.9rem' }}>
              {analytics.escalatedComplaints} complaint{analytics.escalatedComplaints > 1 ? 's' : ''} have been escalated due to SLA breach
            </span>
          </div>
          <Link href="/dashboard/complaints?status=ESCALATED" style={{ color: '#f43f5e', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none' }}>
            View all →
          </Link>
        </div>
      )}

      {/* Recent Complaints Table */}
      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontWeight: 600, fontSize: '1rem' }}>Recent Complaints</h2>
          <Link href="/dashboard/complaints" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#22d3ee', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none' }}>
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Title</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {complaints.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No complaints yet. <Link href="/dashboard/complaints/new" style={{ color: '#22d3ee' }}>File the first one →</Link>
                  </td>
                </tr>
              ) : complaints.map(c => (
                <tr key={c.id} style={{ cursor: 'pointer' }}>
                  <td>
                    <Link href={`/dashboard/complaints/${c.id}`} style={{ color: '#22d3ee', fontWeight: 600, fontFamily: 'monospace', textDecoration: 'none', fontSize: '0.8rem' }}>
                      {c.ticketId}
                    </Link>
                  </td>
                  <td style={{ maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <Link href={`/dashboard/complaints/${c.id}`} style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>
                      {c.title}
                    </Link>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{c.department?.name}</td>
                  <td><PriorityBadge priority={c.priority} /></td>
                  <td><StatusBadge status={c.status} /></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{timeAgo(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
