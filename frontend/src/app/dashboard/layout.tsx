'use client';

import { useState, useCallback, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, FileText, PlusCircle, Bell, BarChart2,
  LogOut, ChevronLeft, ChevronRight, Zap, Users, Building2, Menu, X
} from 'lucide-react';
import { useWebSocket } from '@/hooks/useWebSocket';
import toast from 'react-hot-toast';
import { Notification } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  roles?: string[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Complaints', href: '/dashboard/complaints', icon: <FileText size={18} /> },
  { label: 'New Complaint', href: '/dashboard/complaints/new', icon: <PlusCircle size={18} /> },
  { label: 'Analytics', href: '/dashboard/analytics', icon: <BarChart2 size={18} />, roles: ['ADMIN', 'STAFF'] },
  { label: 'Staff', href: '/dashboard/admin/staff', icon: <Users size={18} />, roles: ['ADMIN'] },
  { label: 'Departments', href: '/dashboard/admin/departments', icon: <Building2 size={18} />, roles: ['ADMIN'] },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const handleWsMessage = useCallback((data: unknown) => {
    const msg = data as { type?: string; notification?: Notification; complaint?: { ticketId?: string } };
    if (msg.type === 'NOTIFICATION' && msg.notification) {
      toast(`🔔 ${msg.notification.message}`, { duration: 6000 });
      setUnreadCount(c => c + 1);
    } else if (msg.type === 'COMPLAINT_CREATED') {
      toast(`📋 New ticket filed: ${msg.complaint?.ticketId || ''}`, { duration: 5000 });
    } else if (msg.type === 'COMPLAINT_UPDATED') {
      toast(`🔄 Ticket updated: ${msg.complaint?.ticketId || ''}`, { duration: 4000 });
    } else if (msg.type === 'SLA_WARNING') {
      toast.error(`⚠️ SLA Warning: ${msg.complaint?.ticketId || ''} is overdue!`, { duration: 8000 });
    } else if (msg.type === 'SLA_ESCALATED') {
      toast.error(`🚨 Escalated: ${msg.complaint?.ticketId || ''} has been auto-escalated!`, { duration: 8000 });
    }
  }, []);

  useWebSocket(handleWsMessage);

  const filteredNav = navItems.filter(item =>
    !item.roles || (user && item.roles.includes(user.role))
  );

  const roleColors: Record<string, string> = {
    ADMIN: '#f43f5e',
    STAFF: '#f59e0b',
    USER: '#22d3ee',
  };

  const SidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <div style={{
        padding: collapsed ? '20px 16px' : '20px 20px',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <div style={{
          minWidth: '36px', height: '36px', borderRadius: '10px',
          background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(6,182,212,0.3)',
          flexShrink: 0,
        }}>
          <Zap size={20} color="white" />
        </div>
        {!collapsed && (
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem', letterSpacing: '-0.02em' }} className="gradient-text">OpsDesk</div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '-2px' }}>Operations Platform</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
        {filteredNav.map(item => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${isActive ? 'active' : ''}`}
              style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}

        <Link
          href="/dashboard/notifications"
          className={`sidebar-link ${pathname === '/dashboard/notifications' ? 'active' : ''}`}
          style={{ justifyContent: collapsed ? 'center' : 'flex-start', position: 'relative' }}
          onClick={() => { setMobileOpen(false); setUnreadCount(0); }}
          title={collapsed ? 'Notifications' : undefined}
        >
          <Bell size={18} />
          {!collapsed && <span>Notifications</span>}
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '6px',
              right: collapsed ? '6px' : '10px',
              minWidth: '18px', height: '18px',
              background: '#f43f5e',
              color: 'white', borderRadius: '999px',
              fontSize: '0.65rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '0 4px',
            }}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
      </nav>

      {/* User info */}
      <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border-default)' }}>
        {!collapsed && (
          <div style={{
            background: 'var(--bg-hover)', borderRadius: '10px',
            padding: '10px 12px', marginBottom: '8px',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
              background: `linear-gradient(135deg, ${roleColors[user?.role || 'USER']}, #6366f1)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.8rem', fontWeight: 700, color: 'white',
            }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: '0.68rem', color: roleColors[user?.role || 'USER'], fontWeight: 600 }}>
                {user?.role}
              </div>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="sidebar-link"
          style={{
            width: '100%', border: 'none', background: 'none', cursor: 'pointer',
            justifyContent: collapsed ? 'center' : 'flex-start', color: 'var(--accent-rose)',
          }}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Collapse toggle (desktop only) */}
      <button
        onClick={() => setCollapsed(c => !c)}
        style={{
          position: 'absolute', top: '50%', right: '-12px', transform: 'translateY(-50%)',
          width: '24px', height: '24px', borderRadius: '50%',
          background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: 'var(--text-muted)',
          zIndex: 10,
        }}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Desktop Sidebar */}
      <aside style={{
        width: collapsed ? '64px' : '240px',
        flexShrink: 0, transition: 'width 0.25s ease',
        background: 'var(--bg-surface)', borderRight: '1px solid var(--border-default)',
        position: 'relative', top: 0, height: '100vh',
        overflow: 'hidden',
        display: 'none',
      }} className="desktop-sidebar">
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-default)',
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
      }} className="mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={18} color="white" />
          </div>
          <span style={{ fontWeight: 700 }} className="gradient-text">OpsDesk</span>
        </div>
        <button
          onClick={() => setMobileOpen(o => !o)}
          style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 40,
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          }}
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside style={{
        position: 'fixed', top: 0, left: mobileOpen ? 0 : '-260px',
        width: '240px', height: '100vh', zIndex: 45,
        background: 'var(--bg-surface)', borderRight: '1px solid var(--border-default)',
        transition: 'left 0.25s ease',
      }} className="mobile-sidebar">
        <SidebarContent />
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, minWidth: 0, paddingTop: '0' }}>
        {children}
      </main>

      <style jsx global>{`
        @media (min-width: 768px) {
          .desktop-sidebar { display: block !important; }
          .mobile-header { display: none !important; }
          .mobile-sidebar { display: none !important; }
          main { padding-top: 0 !important; }
        }
        @media (max-width: 767px) {
          main { padding-top: 56px; }
        }
      `}</style>
    </div>
  );
}
