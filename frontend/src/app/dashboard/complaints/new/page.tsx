'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { complaintService, departmentService, uploadService } from '@/services/complaints';
import { Department } from '@/types';
import toast from 'react-hot-toast';
import { FileText, Upload, X, ArrowLeft, Send } from 'lucide-react';
import Link from 'next/link';

export default function NewComplaintPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    departmentId: '',
    priority: 'LOW',
  });

  useEffect(() => {
    departmentService.getDepartments()
      .then(d => setDepartments(d))
      .catch(() => toast.error('Failed to load departments'));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.departmentId) {
      return toast.error('Please fill all required fields');
    }
    setLoading(true);
    try {
      const complaint = await complaintService.createComplaint({
        title: form.title,
        description: form.description,
        departmentId: parseInt(form.departmentId),
        priority: form.priority,
      });

      if (file) {
        try {
          await uploadService.uploadAttachment(complaint.id, file);
        } catch {
          toast.error('Complaint created, but file upload failed');
        }
      }

      toast.success(`Ticket ${complaint.ticketId} created successfully!`);
      router.push(`/dashboard/complaints/${complaint.id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to create complaint';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) validateAndSetFile(f);
  };

  const validateAndSetFile = (f: File) => {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'video/mp4'];
    if (!allowed.includes(f.type)) return toast.error('File type not allowed. Use JPG, PNG, GIF, PDF, or MP4.');
    if (f.size > 10 * 1024 * 1024) return toast.error('File must be under 10MB');
    setFile(f);
  };

  return (
    <div className="fade-in" style={{ padding: '28px', maxWidth: '720px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Link href="/dashboard/complaints" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.85rem', textDecoration: 'none', marginBottom: '12px' }}>
          <ArrowLeft size={14} /> Back to complaints
        </Link>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FileText size={22} style={{ color: '#22d3ee' }} />
          File a New Complaint
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
          A unique ticket ID will be automatically generated.
        </p>
      </div>

      <div className="glass" style={{ padding: '28px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Title <span style={{ color: '#f43f5e' }}>*</span>
            </label>
            <input
              id="complaint-title"
              className="input"
              placeholder="Concise summary of the issue..."
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              maxLength={200}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Department <span style={{ color: '#f43f5e' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  id="complaint-department"
                  className="select"
                  value={form.departmentId}
                  onChange={e => setForm(f => ({ ...f, departmentId: e.target.value }))}
                >
                  <option value="">Select department...</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Priority
              </label>
              <select
                id="complaint-priority"
                className="select"
                value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
              >
                <option value="LOW">🟢 Low</option>
                <option value="MEDIUM">🔵 Medium</option>
                <option value="HIGH">🟡 High</option>
                <option value="CRITICAL">🔴 Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Description <span style={{ color: '#f43f5e' }}>*</span>
            </label>
            <textarea
              id="complaint-description"
              className="input"
              placeholder="Provide detailed information about the issue: when it happened, impact, steps to reproduce, etc..."
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={6}
              style={{ resize: 'vertical', fontFamily: 'inherit' }}
            />
          </div>

          {/* File Upload */}
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Attachment <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <div
              onDragOver={e => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-input')?.click()}
              style={{
                border: `2px dashed ${file ? '#22d3ee' : 'var(--border-default)'}`,
                borderRadius: '12px',
                padding: '24px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s',
                background: file ? 'rgba(34,211,238,0.05)' : 'transparent',
              }}
            >
              {file ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <Upload size={18} color="#22d3ee" />
                  <span style={{ color: '#22d3ee', fontWeight: 500, fontSize: '0.9rem' }}>{file.name}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({(file.size / 1024).toFixed(0)} KB)</span>
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); setFile(null); }}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div>
                  <Upload size={24} color="var(--text-muted)" style={{ margin: '0 auto 8px' }} />
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Drag & drop or click to upload
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '4px' }}>
                    JPG, PNG, GIF, PDF, MP4 · Max 10MB
                  </p>
                </div>
              )}
            </div>
            <input
              id="file-input"
              type="file"
              accept="image/*,application/pdf,video/mp4"
              style={{ display: 'none' }}
              onChange={e => { const f = e.target.files?.[0]; if (f) validateAndSetFile(f); }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '8px' }}>
            <Link href="/dashboard/complaints" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
              Cancel
            </Link>
            <button
              id="complaint-submit"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? <span className="spinner" style={{ width: '16px', height: '16px' }} /> : <Send size={15} />}
              {loading ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
