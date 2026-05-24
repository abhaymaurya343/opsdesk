package models

import (
	"time"
)

type UserRole string

const (
	RoleUser  UserRole = "USER"
	RoleAdmin UserRole = "ADMIN"
	RoleStaff UserRole = "STAFF"
)

type User struct {
	ID        uint       `gorm:"primaryKey" json:"id"`
	Name      string     `gorm:"size:255;not null" json:"name"`
	Email     string     `gorm:"size:255;uniqueIndex;not null" json:"email"`
	Password  string     `gorm:"size:255;not null" json:"-"` // Never return password hash in JSON
	Role      UserRole   `gorm:"type:varchar(50);default:'USER';not null" json:"role"`
	CreatedAt time.Time  `gorm:"autoCreateTime" json:"createdAt"`
}

type Department struct {
	ID   uint   `gorm:"primaryKey" json:"id"`
	Name string `gorm:"size:255;uniqueIndex;not null" json:"name"`
}

type ComplaintStatus string

const (
	StatusOpen       ComplaintStatus = "OPEN"
	StatusAssigned   ComplaintStatus = "ASSIGNED"
	StatusInProgress ComplaintStatus = "IN_PROGRESS"
	StatusResolved   ComplaintStatus = "RESOLVED"
	StatusClosed     ComplaintStatus = "CLOSED"
	StatusEscalated  ComplaintStatus = "ESCALATED"
)

type PriorityLevel string

const (
	PriorityLow      PriorityLevel = "LOW"
	PriorityMedium   PriorityLevel = "MEDIUM"
	PriorityHigh     PriorityLevel = "HIGH"
	PriorityCritical PriorityLevel = "CRITICAL"
)

type Complaint struct {
	ID           uint            `gorm:"primaryKey" json:"id"`
	TicketID     string          `gorm:"size:50;uniqueIndex;not null" json:"ticketId"`
	Title        string          `gorm:"size:255;not null" json:"title"`
	Description  string          `gorm:"type:text;not null" json:"description"`
	DepartmentID uint            `gorm:"not null" json:"departmentId"`
	Department   Department      `gorm:"foreignKey:DepartmentID" json:"department"`
	Priority     PriorityLevel   `gorm:"type:varchar(50);default:'LOW';not null" json:"priority"`
	Status       ComplaintStatus `gorm:"type:varchar(50);default:'OPEN';not null" json:"status"`
	CreatedByID  uint            `gorm:"not null" json:"createdById"`
	CreatedBy    User            `gorm:"foreignKey:CreatedByID" json:"createdBy"`
	AssignedToID *uint           `gorm:"default:null" json:"assignedToId"`
	AssignedTo   *User           `gorm:"foreignKey:AssignedToID;default:null" json:"assignedTo"`
	CreatedAt    time.Time       `gorm:"autoCreateTime" json:"createdAt"`
	UpdatedAt    time.Time       `gorm:"autoUpdateTime" json:"updatedAt"`
	
	// Preloaded relationships for ease of display in frontend
	Attachments []Attachment   `gorm:"foreignKey:ComplaintID" json:"attachments,omitempty"`
	Logs        []ComplaintLog `gorm:"foreignKey:ComplaintID" json:"logs,omitempty"`
}

type ComplaintLog struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	ComplaintID  uint      `gorm:"not null;index" json:"complaintId"`
	Action       string    `gorm:"size:255;not null" json:"action"`
	PerformedByID uint     `gorm:"not null" json:"performedById"`
	PerformedBy   User     `gorm:"foreignKey:PerformedByID" json:"performedBy"`
	CreatedAt    time.Time `gorm:"autoCreateTime" json:"createdAt"`
}

type Attachment struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	ComplaintID uint      `gorm:"not null;index" json:"complaintId"`
	FileURL     string    `gorm:"size:500;not null" json:"fileUrl"`
	UploadedAt  time.Time `gorm:"autoCreateTime" json:"uploadedAt"`
}

type Notification struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"not null;index" json:"userId"`
	User      User      `gorm:"foreignKey:UserID" json:"-"`
	Message   string    `gorm:"type:text;not null" json:"message"`
	IsRead    bool      `gorm:"default:false;not null" json:"isRead"`
	CreatedAt time.Time `gorm:"autoCreateTime" json:"createdAt"`
}
