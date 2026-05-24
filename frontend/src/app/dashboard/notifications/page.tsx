'use client';

import { useEffect, useState } from 'react';
import { notificationService } from '@/services/complaints';
import { Notification } from '@/types';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Check } from 'lucide-react';

const timeAgo = (date: string) => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data || []);
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const markRead = async (id: number) => {
    await notificationService.markAsRead(id);
    setNotifications(n => n.map(notif => notif.id === id ? { ...notif, isRead: true } : notif));
  };

  const markAll = async () => {
    await notificationService.markAllAsRead();
    setNotifications(n => n.map(notif => ({ ...notif, isRead: true })));
    toast.success('All notifications marked as read');
  };

  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '800px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Bell size={22} style={{ color: '#22d3ee' }} />
            Notifications
            {unread > 0 && (
              <span style={{
                background: '#f43f5e', color: 'white', borderRadius: '999px',
                fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', lineHeight: '1.4',
              }}>
                {unread} new
              </span>
            )}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '2px' }}>
            {notifications.length} total notification{notifications.length !== 1 ? 's' : ''}
          </p>
        </div>
        {unread > 0 && (
          <button onClick={markAll} className="btn btn-secondary">
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '16px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
            <span className="spinner" />
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
            <Bell size={32} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
            <p>No notifications yet</p>
          </div>
        ) : notifications.map((notif, idx) => (
          <div
            key={notif.id}
            style={{
              padding: '16px 20px',
              borderBottom: idx < notifications.length - 1 ? '1px solid rgba(51,65,85,0.4)' : 'none',
              display: 'flex', alignItems: 'flex-start', gap: '14px',
              background: !notif.isRead ? 'rgba(34,211,238,0.04)' : 'transparent',
              transition: 'background 0.2s',
            }}
          >
            <div style={{
              width: '8px', height: '8px', flexShrink: 0, marginTop: '8px',
              background: !notif.isRead ? '#22d3ee' : 'transparent',
              border: !notif.isRead ? 'none' : '2px solid #334155',
              borderRadius: '50%',
            }} />
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '0.875rem', color: notif.isRead ? 'var(--text-secondary)' : 'var(--text-primary)', lineHeight: 1.5, fontWeight: notif.isRead ? 400 : 500 }}>
                {notif.message}
              </p>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                {timeAgo(notif.createdAt)}
              </span>
            </div>
            {!notif.isRead && (
              <button
                onClick={() => markRead(notif.id)}
                className="btn btn-secondary"
                style={{ padding: '5px 10px', fontSize: '0.75rem', flexShrink: 0 }}
                title="Mark as read"
              >
                <Check size={12} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
