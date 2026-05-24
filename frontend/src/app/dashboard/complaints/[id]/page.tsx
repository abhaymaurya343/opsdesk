'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { complaintService, departmentService, staffService } from '@/services/complaints';
import { Complaint, Department, User } from '@/types';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import {
  ArrowLeft, User as UserIcon, Calendar, Tag, Activity,
  CheckCircle, Clock, AlertTriangle, MessageSquare, Paperclip, UserCheck, RefreshCw
} from 'lucide-react';
import Link from 'next/link';

const StatusBadge = ({ status }: { status: string }) => (
  <span className={`badge badge-${status.toLowerCase()}`}>{status.replace('_', ' ')}</span>
);
const PriorityBadge = ({ priority }: { priority: string }) => (
  <span className={`badge badge-${priority.toLowerCase()}`}>{priority}</span>
);

const timeAgo = (date: string) => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

export default function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [remark, setRemark] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');

  const isAdmin = user?.role === 'ADMIN';
  const isStaff = user?.role === 'STAFF';
  const canModify = isAdmin || isStaff;

  const fetch = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([
        complaintService.getComplaintById(parseInt(id)),
        isAdmin ? staffService.getStaffUsers() : Promise.resolve([]),
      ]);
      setComplaint(c);
      setStaff(s);
      setSelectedStatus(c.status);
      setSelectedPriority(c.priority);
    } catch {
      toast.error('Complaint not found');
      router.push('/dashboard/complaints');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, router]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleStatusUpdate = async () => {
    if (!selectedStatus || !complaint) return;
    setActionLoading(true);
    try {
      const updated = await complaintService.updateStatus(complaint.id, selectedStatus);
      setComplaint(updated);
      toast.success('Status updated');
    } catch { toast.error('Failed to update status'); }
    finally { setActionLoading(false); }
  };

  const handlePriorityUpdate = async () => {
    if (!selectedPriority || !complaint) return;
    setActionLoading(true);
    try {
      const updated = await complaintService.updatePriority(complaint.id, selectedPriority);
      setComplaint(updated);
      toast.success('Priority updated');
    } catch { toast.error('Failed to update priority'); }
    finally { setActionLoading(false); }
  };

  const handleAssign = async () => {
    if (!selectedStaff || !complaint) return;
    setActionLoading(true);
    try {
      const updated = await complaintService.assignComplaint(complaint.id, parseInt(selectedStaff));
      setComplaint(updated);
      toast.success('Complaint assigned');
    } catch { toast.error('Failed to assign'); }
    finally { setActionLoading(false); }
  };

  const handleClose = async () => {
    if (!complaint || !confirm('Close this complaint?')) return;
    setActionLoading(true);
    try {
      const updated = await complaintService.closeComplaint(complaint.id);
      setComplaint(updated);
      toast.success('Complaint closed');
    } catch { toast.error('Failed to close'); }
    finally { setActionLoading(false); }
  };

  const handleRemark = async () => {
    if (!remark.trim() || !complaint) return;
    setActionLoading(true);
    try {
      await complaintService.addRemark(complaint.id, remark);
      setRemark('');
      await fetch();
      toast.success('Remark added');
    } catch { toast.error('Failed to add remark'); }
    finally { setActionLoading(false); }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <span className="spinner" style={{ width: '36px', height: '36px' }} />
        <span style={{ color: 'var(--text-muted)' }}>Loading complaint...</span>
      </div>
    );
  }

  if (!complaint) return null;

  const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:8080';

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '1100px' }}>
      {/* Header */}
      <div style={{ marginBottom: '20px' }}>
        <Link href="/dashboard/complaints" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.85rem', textDecoration: 'none', marginBottom: '12px' }}>
          <ArrowLeft size={14} /> Back
        </Link>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <code style={{ background: 'rgba(34,211,238,0.1)', color: '#22d3ee', padding: '4px 10px', borderRadius: '6px', fontWeight: 700, fontSize: '0.85rem', border: '1px solid rgba(34,211,238,0.3)' }}>
                {complaint.ticketId}
              </code>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 700, lineHeight: 1.3 }}>{complaint.title}</h1>
          </div>
          <button
            onClick={fetch}
            className="btn btn-secondary"
            style={{ padding: '8px', flexShrink: 0 }}
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', alignItems: 'start' }}>
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Description */}
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '12px', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>DESCRIPTION</h3>
            <p style={{ color: 'var(--text-primary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{complaint.description}</p>
          </div>

          {/* Attachments */}
          {complaint.attachments && complaint.attachments.length > 0 && (
            <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
              <h3 style={{ fontWeight: 600, marginBottom: '12px', fontSize: '0.95rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Paperclip size={16} /> ATTACHMENTS
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {complaint.attachments.map(att => (
                  <a
                    key={att.id}
                    href={`${API_BASE}${att.fileUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      color: '#22d3ee', textDecoration: 'none', fontSize: '0.875rem',
                      padding: '8px 12px', background: 'rgba(34,211,238,0.05)',
                      borderRadius: '8px', border: '1px solid rgba(34,211,238,0.2)',
                    }}
                  >
                    <Paperclip size={14} />
                    {att.fileUrl.split('/').pop()}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Add Remark (staff/admin) */}
          {canModify && complaint.status !== 'CLOSED' && (
            <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
              <h3 style={{ fontWeight: 600, marginBottom: '12px', fontSize: '0.95rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageSquare size={16} /> ADD REMARK
              </h3>
              <textarea
                id="remark-input"
                className="input"
                placeholder="Add a remark, resolution note, or update..."
                value={remark}
                onChange={e => setRemark(e.target.value)}
                rows={3}
                style={{ resize: 'vertical', marginBottom: '10px', fontFamily: 'inherit' }}
              />
              <button
                id="remark-submit"
                className="btn btn-primary"
                onClick={handleRemark}
                disabled={actionLoading || !remark.trim()}
              >
                {actionLoading ? <span className="spinner" style={{ width: '14px', height: '14px' }} /> : <MessageSquare size={14} />}
                Submit Remark
              </button>
            </div>
          )}

          {/* Timeline */}
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '22px' }}>
            <h3 style={{ fontWeight: 600, marginBottom: '20px', fontSize: '0.95rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={16} /> ACTIVITY TIMELINE
            </h3>
            <div>
              {complaint.logs && complaint.logs.length > 0 ? [...complaint.logs].reverse().map((log, idx) => (
                <div key={log.id} className="timeline-item">
                  <div className="timeline-dot" style={{ borderColor: idx === 0 ? '#22d3ee' : '#334155' }}>
                    <div style={{
                      width: '8px', height: '8px', borderRadius: '50%',
                      background: idx === 0 ? '#22d3ee' : '#475569',
                    }} />
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>{log.action}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                      <span style={{ fontSize: '0.75rem', color: '#22d3ee', fontWeight: 500 }}>
                        {log.performedBy?.name}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>·</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{timeAgo(log.createdAt)}</span>
                    </div>
                  </div>
                </div>
              )) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No activity yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column — Metadata & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Metadata */}
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>DETAILS</h3>
            {[
              { icon: <Tag size={14} />, label: 'Department', value: complaint.department?.name },
              { icon: <UserIcon size={14} />, label: 'Created by', value: complaint.createdBy?.name },
              { icon: <UserCheck size={14} />, label: 'Assigned to', value: complaint.assignedTo?.name || 'Unassigned' },
              { icon: <Calendar size={14} />, label: 'Created', value: new Date(complaint.createdAt).toLocaleString() },
              { icon: <Clock size={14} />, label: 'Last updated', value: timeAgo(complaint.updatedAt) },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <span style={{ color: 'var(--text-muted)', marginTop: '1px', flexShrink: 0 }}>{item.icon}</span>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '1px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500 }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Admin Actions */}
          {isAdmin && (
            <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h3 style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>ADMIN ACTIONS</h3>

              {/* Assign Staff */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Assign Staff</label>
                <select className="select" value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)} style={{ marginBottom: '6px' }}>
                  <option value="">Select staff member...</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <button className="btn btn-secondary" onClick={handleAssign} disabled={!selectedStaff || actionLoading} style={{ width: '100%', justifyContent: 'center' }}>
                  <UserCheck size={14} /> Assign
                </button>
              </div>

              {/* Priority */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Change Priority</label>
                <select className="select" value={selectedPriority} onChange={e => setSelectedPriority(e.target.value)} style={{ marginBottom: '6px' }}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
                <button className="btn btn-secondary" onClick={handlePriorityUpdate} disabled={selectedPriority === complaint.priority || actionLoading} style={{ width: '100%', justifyContent: 'center' }}>
                  <Tag size={14} /> Update Priority
                </button>
              </div>

              {/* Close */}
              {complaint.status !== 'CLOSED' && (
                <button className="btn btn-danger" onClick={handleClose} disabled={actionLoading} style={{ width: '100%', justifyContent: 'center' }}>
                  <CheckCircle size={14} /> Close Complaint
                </button>
              )}
            </div>
          )}

          {/* Staff Actions */}
          {(isAdmin || isStaff) && complaint.status !== 'CLOSED' && (
            <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h3 style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '4px' }}>UPDATE STATUS</h3>
              <select className="select" value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} style={{ marginBottom: '6px' }}>
                {['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED'].map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
              <button
                className="btn btn-primary"
                onClick={handleStatusUpdate}
                disabled={selectedStatus === complaint.status || actionLoading}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                {actionLoading ? <span className="spinner" style={{ width: '14px', height: '14px' }} /> : <Activity size={14} />}
                Save Status
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
