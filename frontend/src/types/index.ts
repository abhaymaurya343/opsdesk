export type UserRole = 'USER' | 'STAFF' | 'ADMIN';
export type ComplaintStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'ESCALATED';
export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Department {
  id: number;
  name: string;
}

export interface Attachment {
  id: number;
  complaintId: number;
  fileUrl: string;
  uploadedAt: string;
}

export interface ComplaintLog {
  id: number;
  complaintId: number;
  action: string;
  performedById: number;
  performedBy: User;
  createdAt: string;
}

export interface Complaint {
  id: number;
  ticketId: string;
  title: string;
  description: string;
  departmentId: number;
  department: Department;
  priority: PriorityLevel;
  status: ComplaintStatus;
  createdById: number;
  createdBy: User;
  assignedToId: number | null;
  assignedTo: User | null;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
  logs: ComplaintLog[];
}

export interface Notification {
  id: number;
  userId: number;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AnalyticsData {
  totalComplaints: number;
  openComplaints: number;
  assignedComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  closedComplaints: number;
  escalatedComplaints: number;
  byDepartment: { name: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  monthlyTrend: { month: string; count: number }[];
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface PaginatedComplaints {
  data: Complaint[];
  total: number;
  page: number;
  pageSize: number;
}
