'use client';

import { useEffect, useState } from 'react';
import { staffService } from '@/services/complaints';
import { User } from '@/types';
import toast from 'react-hot-toast';
import { Users, Shield } from 'lucide-react';

const roleColors: Record<string, string> = {
  ADMIN: '#f43f5e',
  STAFF: '#f59e0b',
  USER: '#22d3ee',
};

export default function StaffPage() {
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    staffService.getStaffUsers()
      .then(data => setStaff(data || []))
      .catch(() => toast.error('Failed to load staff'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '800px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Users size={22} style={{ color: '#22d3ee' }} />
          Staff Members
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '2px' }}>
          All staff and admin accounts in the platform
        </p>
      </div>

      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '60px' }}>
                    <span className="spinner" style={{ margin: '0 auto' }} />
                  </td>
                </tr>
              ) : staff.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
                    No staff members found.
                  </td>
                </tr>
              ) : staff.map(member => (
                <tr key={member.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
                        background: `linear-gradient(135deg, ${roleColors[member.role]}, #6366f1)`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.8rem', fontWeight: 700, color: 'white',
                      }}>
                        {member.name?.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 500 }}>{member.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{member.email}</td>
                  <td>
                    <span className={`badge`} style={{
                      background: `${roleColors[member.role]}1a`,
                      color: roleColors[member.role],
                      border: `1px solid ${roleColors[member.role]}4d`,
                      display: 'inline-flex', alignItems: 'center', gap: '4px',
                    }}>
                      <Shield size={10} /> {member.role}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(member.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
