'use client';

import { useEffect, useState } from 'react';
import { departmentService } from '@/services/complaints';
import { Department } from '@/types';
import toast from 'react-hot-toast';
import { Building2, Plus, Trash2 } from 'lucide-react';

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const fetch = async () => {
    try {
      const data = await departmentService.getDepartments();
      setDepartments(data || []);
    } catch { toast.error('Failed to load departments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const dept = await departmentService.createDepartment(newName.trim());
      setDepartments(d => [...d, dept]);
      setNewName('');
      toast.success(`Department "${dept.name}" created`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to create department';
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '800px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Building2 size={22} style={{ color: '#22d3ee' }} />
          Departments
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '2px' }}>
          Manage departments for complaint routing
        </p>
      </div>

      {/* Create form */}
      <div className="glass" style={{ padding: '20px', marginBottom: '20px' }}>
        <h3 style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '14px', color: 'var(--text-secondary)' }}>
          Add New Department
        </h3>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '10px' }}>
          <input
            id="dept-name"
            className="input"
            placeholder="Department name..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
          />
          <button id="dept-submit" type="submit" className="btn btn-primary" disabled={creating || !newName.trim()}>
            {creating ? <span className="spinner" style={{ width: '14px', height: '14px' }} /> : <Plus size={15} />}
            Add
          </button>
        </form>
      </div>

      {/* Departments list */}
      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
            <span className="spinner" />
          </div>
        ) : departments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
            <Building2 size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
            <p>No departments yet.</p>
          </div>
        ) : departments.map((dept, idx) => (
          <div key={dept.id} style={{
            padding: '16px 20px',
            borderBottom: idx < departments.length - 1 ? '1px solid rgba(51,65,85,0.4)' : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '36px', height: '36px', borderRadius: '10px',
                background: 'rgba(34,211,238,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Building2 size={16} color="#22d3ee" />
              </div>
              <span style={{ fontWeight: 500 }}>{dept.name}</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>ID: {dept.id}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
