import api from './api';
import { Complaint, PaginatedComplaints, Department, Notification, AnalyticsData, User } from '@/types';

export const complaintService = {
  async getComplaints(params?: {
    page?: number;
    pageSize?: number;
    status?: string;
    priority?: string;
    search?: string;
  }): Promise<PaginatedComplaints> {
    const res = await api.get<PaginatedComplaints>('/complaints', { params });
    return res.data;
  },

  async getComplaintById(id: number): Promise<Complaint> {
    const res = await api.get<Complaint>(`/complaints/${id}`);
    return res.data;
  },

  async createComplaint(data: {
    title: string;
    description: string;
    departmentId: number;
    priority: string;
  }): Promise<Complaint> {
    const res = await api.post<Complaint>('/complaints', data);
    return res.data;
  },

  async updateStatus(id: number, status: string): Promise<Complaint> {
    const res = await api.put<Complaint>(`/complaints/${id}/status`, { status });
    return res.data;
  },

  async assignComplaint(id: number, assignedToId: number): Promise<Complaint> {
    const res = await api.put<Complaint>(`/complaints/${id}/assign`, { assignedToId });
    return res.data;
  },

  async updatePriority(id: number, priority: string): Promise<Complaint> {
    const res = await api.put<Complaint>(`/complaints/${id}/priority`, { priority });
    return res.data;
  },

  async closeComplaint(id: number): Promise<Complaint> {
    const res = await api.put<Complaint>(`/complaints/${id}/close`, {});
    return res.data;
  },

  async addRemark(id: number, remark: string): Promise<Complaint> {
    const res = await api.post<Complaint>(`/complaints/${id}/remarks`, { remark });
    return res.data;
  },
};

export const departmentService = {
  async getDepartments(): Promise<Department[]> {
    const res = await api.get<Department[]>('/departments');
    return res.data;
  },

  async createDepartment(name: string): Promise<Department> {
    const res = await api.post<Department>('/departments', { name });
    return res.data;
  },
};

export const notificationService = {
  async getNotifications(): Promise<Notification[]> {
    const res = await api.get<Notification[]>('/notifications');
    return res.data;
  },

  async markAsRead(id: number): Promise<void> {
    await api.put(`/notifications/${id}/read`, {});
  },

  async markAllAsRead(): Promise<void> {
    await api.put('/notifications/read-all', {});
  },
};

export const analyticsService = {
  async getDashboardAnalytics(): Promise<AnalyticsData> {
    const res = await api.get<AnalyticsData>('/analytics');
    return res.data;
  },
};

export const staffService = {
  async getStaffUsers(): Promise<User[]> {
    const res = await api.get<User[]>('/staff');
    return res.data;
  },
};

export const uploadService = {
  async uploadAttachment(complaintId: number, file: File): Promise<{ fileUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('complaintId', String(complaintId));
    const res = await api.post<{ fileUrl: string }>('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
