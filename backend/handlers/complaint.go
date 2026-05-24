package handlers

import (
	"fmt"
	"net/http"

	"c-project/backend/database"
	"c-project/backend/models"
	"c-project/backend/utils"
	"c-project/backend/websocket"

	"github.com/gin-gonic/gin"
)

type CreateComplaintInput struct {
	Title        string               `json:"title" binding:"required"`
	Description  string               `json:"description" binding:"required"`
	DepartmentID uint                 `json:"departmentId" binding:"required"`
	Priority     models.PriorityLevel `json:"priority" binding:"required"`
}

type AssignInput struct {
	StaffID uint `json:"staffId" binding:"required"`
}

type StatusInput struct {
	Status  models.ComplaintStatus `json:"status" binding:"required"`
	Remarks string                 `json:"remarks"`
}

type PriorityInput struct {
	Priority models.PriorityLevel `json:"priority" binding:"required"`
}

type RemarkInput struct {
	Remark string `json:"remark" binding:"required"`
}

type DepartmentInput struct {
	Name string `json:"name" binding:"required"`
}

// CreateComplaint handler
func CreateComplaint(c *gin.Context) {
	var input CreateComplaintInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Validation failed", "errors": []string{err.Error()}})
		return
	}

	userID, _ := c.Get("userId")
	ticketID := utils.GenerateTicketID()

	// Verify department exists
	var dept models.Department
	if err := database.DB.First(&dept, input.DepartmentID).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid department selected"})
		return
	}

	complaint := models.Complaint{
		TicketID:     ticketID,
		Title:        input.Title,
		Description:  input.Description,
		DepartmentID: input.DepartmentID,
		Priority:     input.Priority,
		Status:       models.StatusOpen,
		CreatedByID:  userID.(uint),
	}

	if err := database.DB.Create(&complaint).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to create complaint"})
		return
	}

	// 1. Log in timeline
	logEntry := models.ComplaintLog{
		ComplaintID:   complaint.ID,
		Action:        "Complaint Created",
		PerformedByID: userID.(uint),
	}
	database.DB.Create(&logEntry)

	// 2. Fetch created user for context
	var creator models.User
	database.DB.First(&creator, userID.(uint))

	// 3. Create notifications for Admins
	var admins []models.User
	database.DB.Where("role = ?", models.RoleAdmin).Find(&admins)
	for _, admin := range admins {
		notif := models.Notification{
			UserID:  admin.ID,
			Message: fmt.Sprintf("New complaint created: %s - %s", ticketID, complaint.Title),
		}
		database.DB.Create(&notif)

		// Realtime WebSocket Alert
		websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
			Type: "NOTIFICATION",
			Payload: gin.H{
				"id":        notif.ID,
				"message":   notif.Message,
				"isRead":    notif.IsRead,
				"createdAt": notif.CreatedAt,
			},
		}, admin.ID)
	}

	// Broadcast complaint list update
	websocket.HubInstance.Broadcast(websocket.WsMessage{
		Type:    "COMPLAINT_CREATED",
		Payload: complaint,
	})

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "Complaint created successfully",
		"data":    complaint,
	})
}

// GetComplaints gets complaints with sorting/filters
func GetComplaints(c *gin.Context) {
	userID, _ := c.Get("userId")
	userRole, _ := c.Get("userRole")

	query := database.DB.Model(&models.Complaint{}).
		Preload("Department").
		Preload("CreatedBy").
		Preload("AssignedTo")

	// Role restrictions
	role := userRole.(models.UserRole)
	if role == models.RoleUser {
		// Users only see their own complaints
		query = query.Where("created_by_id = ?", userID.(uint))
	} else if role == models.RoleStaff {
		// Staff see complaints assigned to them OR open complaints (so they can pick them up/be assigned)
		query = query.Where("assigned_to_id = ? OR status = ?", userID.(uint), models.StatusOpen)
	}

	// Filter by status
	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}

	// Filter by priority
	if priority := c.Query("priority"); priority != "" {
		query = query.Where("priority = ?", priority)
	}

	// Filter by department
	if departmentID := c.Query("departmentId"); departmentID != "" {
		query = query.Where("department_id = ?", departmentID)
	}

	// Search
	if search := c.Query("search"); search != "" {
		// Join tables for user email search
		query = query.
			Joins("LEFT JOIN users ON users.id = complaints.created_by_id").
			Where("complaints.ticket_id ILIKE ? OR complaints.title ILIKE ? OR users.email ILIKE ?", 
				"%"+search+"%", "%"+search+"%", "%"+search+"%")
	}

	// Sort by created time
	query = query.Order("complaints.created_at DESC")

	var complaints []models.Complaint
	if err := query.Find(&complaints).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch complaints"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    complaints,
	})
}

// GetComplaintByID gets single complaint
func GetComplaintByID(c *gin.Context) {
	id := c.Param("id")

	var complaint models.Complaint
	err := database.DB.
		Preload("Department").
		Preload("CreatedBy").
		Preload("AssignedTo").
		Preload("Attachments").
		Preload("Logs").
		Preload("Logs.PerformedBy").
		First(&complaint, id).Error

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Complaint not found"})
		return
	}

	// Role authorization check
	userID, _ := c.Get("userId")
	userRole, _ := c.Get("userRole")
	role := userRole.(models.UserRole)

	if role == models.RoleUser && complaint.CreatedByID != userID.(uint) {
		c.JSON(http.StatusForbidden, gin.H{"success": false, "message": "Access denied"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    complaint,
	})
}

// AssignComplaint assigns complaint to staff (Admin only)
func AssignComplaint(c *gin.Context) {
	id := c.Param("id")
	var input AssignInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Validation failed", "errors": []string{err.Error()}})
		return
	}

	var complaint models.Complaint
	if err := database.DB.First(&complaint, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Complaint not found"})
		return
	}

	var staff models.User
	if err := database.DB.Where("id = ? AND role = ?", input.StaffID, models.RoleStaff).First(&staff).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Selected user must be a STAFF member"})
		return
	}

	adminID, _ := c.Get("userId")

	// Update complaint
	complaint.AssignedToID = &input.StaffID
	if complaint.Status == models.StatusOpen {
		complaint.Status = models.StatusAssigned
	}
	database.DB.Save(&complaint)

	// Timeline log
	logEntry := models.ComplaintLog{
		ComplaintID:   complaint.ID,
		Action:        fmt.Sprintf("Assigned to staff: %s", staff.Name),
		PerformedByID: adminID.(uint),
	}
	database.DB.Create(&logEntry)

	// Notifications
	// 1. Notify assignee staff
	notifStaff := models.Notification{
		UserID:  staff.ID,
		Message: fmt.Sprintf("You have been assigned to Ticket %s: %s", complaint.TicketID, complaint.Title),
	}
	database.DB.Create(&notifStaff)
	websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
		Type: "NOTIFICATION",
		Payload: gin.H{
			"id":        notifStaff.ID,
			"message":   notifStaff.Message,
			"isRead":    notifStaff.IsRead,
			"createdAt": notifStaff.CreatedAt,
		},
	}, staff.ID)

	// 2. Notify creator
	notifUser := models.Notification{
		UserID:  complaint.CreatedByID,
		Message: fmt.Sprintf("Your complaint %s has been assigned to support staff %s.", complaint.TicketID, staff.Name),
	}
	database.DB.Create(&notifUser)
	websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
		Type: "NOTIFICATION",
		Payload: gin.H{
			"id":        notifUser.ID,
			"message":   notifUser.Message,
			"isRead":    notifUser.IsRead,
			"createdAt": notifUser.CreatedAt,
		},
	}, complaint.CreatedByID)

	// Broadcast update
	websocket.HubInstance.Broadcast(websocket.WsMessage{
		Type:    "ASSIGNED",
		Payload: complaint,
	})

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Complaint assigned successfully",
		"data":    complaint,
	})
}

// UpdateComplaintStatus updates status (Admin & Staff)
func UpdateComplaintStatus(c *gin.Context) {
	id := c.Param("id")
	var input StatusInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Validation failed", "errors": []string{err.Error()}})
		return
	}

	var complaint models.Complaint
	if err := database.DB.First(&complaint, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Complaint not found"})
		return
	}

	userID, _ := c.Get("userId")
	userRole, _ := c.Get("userRole")
	role := userRole.(models.UserRole)

	// Staff check: must be assigned to this ticket to update it (unless admin)
	if role == models.RoleStaff && (complaint.AssignedToID == nil || *complaint.AssignedToID != userID.(uint)) {
		c.JSON(http.StatusForbidden, gin.H{"success": false, "message": "You can only update complaints assigned to you"})
		return
	}

	// Save original status for logging
	oldStatus := complaint.Status
	complaint.Status = input.Status
	database.DB.Save(&complaint)

	// Timeline log
	actionText := fmt.Sprintf("Status updated from %s to %s", oldStatus, input.Status)
	if input.Remarks != "" {
		actionText = fmt.Sprintf("%s. Notes: %s", actionText, input.Remarks)
	}

	logEntry := models.ComplaintLog{
		ComplaintID:   complaint.ID,
		Action:        actionText,
		PerformedByID: userID.(uint),
	}
	database.DB.Create(&logEntry)

	// Notify Creator
	notifUser := models.Notification{
		UserID:  complaint.CreatedByID,
		Message: fmt.Sprintf("The status of your ticket %s has been updated to %s.", complaint.TicketID, input.Status),
	}
	database.DB.Create(&notifUser)
	websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
		Type: "NOTIFICATION",
		Payload: gin.H{
			"id":        notifUser.ID,
			"message":   notifUser.Message,
			"isRead":    notifUser.IsRead,
			"createdAt": notifUser.CreatedAt,
		},
	}, complaint.CreatedByID)

	// Broadcast update
	websocket.HubInstance.Broadcast(websocket.WsMessage{
		Type:    "STATUS_UPDATED",
		Payload: complaint,
	})

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Complaint status updated successfully",
		"data":    complaint,
	})
}

// UpdateComplaintPriority updates priority (Admin only)
func UpdateComplaintPriority(c *gin.Context) {
	id := c.Param("id")
	var input PriorityInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Validation failed", "errors": []string{err.Error()}})
		return
	}

	var complaint models.Complaint
	if err := database.DB.First(&complaint, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Complaint not found"})
		return
	}

	userID, _ := c.Get("userId")
	oldPriority := complaint.Priority
	complaint.Priority = input.Priority
	database.DB.Save(&complaint)

	// Timeline log
	logEntry := models.ComplaintLog{
		ComplaintID:   complaint.ID,
		Action:        fmt.Sprintf("Priority changed from %s to %s", oldPriority, input.Priority),
		PerformedByID: userID.(uint),
	}
	database.DB.Create(&logEntry)

	// Notify Creator and Assignee
	notifyIDs := []uint{complaint.CreatedByID}
	if complaint.AssignedToID != nil {
		notifyIDs = append(notifyIDs, *complaint.AssignedToID)
	}

	for _, uid := range notifyIDs {
		notif := models.Notification{
			UserID:  uid,
			Message: fmt.Sprintf("Priority of Ticket %s was updated to %s.", complaint.TicketID, input.Priority),
		}
		database.DB.Create(&notif)
		websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
			Type: "NOTIFICATION",
			Payload: gin.H{
				"id":        notif.ID,
				"message":   notif.Message,
				"isRead":    notif.IsRead,
				"createdAt": notif.CreatedAt,
			},
		}, uid)
	}

	// Broadcast update
	websocket.HubInstance.Broadcast(websocket.WsMessage{
		Type:    "STATUS_UPDATED",
		Payload: complaint,
	})

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Complaint priority updated successfully",
		"data":    complaint,
	})
}

// AddRemark adds operational/timeline remarks (Admin & Staff)
func AddRemark(c *gin.Context) {
	id := c.Param("id")
	var input RemarkInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Validation failed", "errors": []string{err.Error()}})
		return
	}

	var complaint models.Complaint
	if err := database.DB.First(&complaint, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Complaint not found"})
		return
	}

	userID, _ := c.Get("userId")

	// Timeline log
	logEntry := models.ComplaintLog{
		ComplaintID:   complaint.ID,
		Action:        fmt.Sprintf("Remark added: %s", input.Remark),
		PerformedByID: userID.(uint),
	}
	database.DB.Create(&logEntry)

	// Notify relevant parties
	notifyIDs := []uint{complaint.CreatedByID}
	if complaint.AssignedToID != nil && *complaint.AssignedToID != userID.(uint) {
		notifyIDs = append(notifyIDs, *complaint.AssignedToID)
	}

	for _, uid := range notifyIDs {
		notif := models.Notification{
			UserID:  uid,
			Message: fmt.Sprintf("A new remark was added on Ticket %s by support staff.", complaint.TicketID),
		}
		database.DB.Create(&notif)
		websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
			Type: "NOTIFICATION",
			Payload: gin.H{
				"id":        notif.ID,
				"message":   notif.Message,
				"isRead":    notif.IsRead,
				"createdAt": notif.CreatedAt,
			},
		}, uid)
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Remark added successfully",
	})
}

// CloseComplaint handler (Admin only)
func CloseComplaint(c *gin.Context) {
	id := c.Param("id")

	var complaint models.Complaint
	if err := database.DB.First(&complaint, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Complaint not found"})
		return
	}

	adminID, _ := c.Get("userId")

	complaint.Status = models.StatusClosed
	database.DB.Save(&complaint)

	// Timeline log
	logEntry := models.ComplaintLog{
		ComplaintID:   complaint.ID,
		Action:        "Complaint Closed",
		PerformedByID: adminID.(uint),
	}
	database.DB.Create(&logEntry)

	// Notify Creator
	notifUser := models.Notification{
		UserID:  complaint.CreatedByID,
		Message: fmt.Sprintf("Your ticket %s has been closed by administrative staff.", complaint.TicketID),
	}
	database.DB.Create(&notifUser)
	websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
		Type: "NOTIFICATION",
		Payload: gin.H{
			"id":        notifUser.ID,
			"message":   notifUser.Message,
			"isRead":    notifUser.IsRead,
			"createdAt": notifUser.CreatedAt,
		},
	}, complaint.CreatedByID)

	// Broadcast update
	websocket.HubInstance.Broadcast(websocket.WsMessage{
		Type:    "STATUS_UPDATED",
		Payload: complaint,
	})

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Complaint closed successfully",
		"data":    complaint,
	})
}

// CreateDepartment handler (Admin only)
func CreateDepartment(c *gin.Context) {
	var input DepartmentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Validation failed", "errors": []string{err.Error()}})
		return
	}

	var existing models.Department
	if err := database.DB.Where("name = ?", input.Name).First(&existing).Error; err == nil {
		c.JSON(http.StatusConflict, gin.H{"success": false, "message": "Department already exists"})
		return
	}

	dept := models.Department{Name: input.Name}
	if err := database.DB.Create(&dept).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to create department"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"message": "Department created successfully",
		"data":    dept,
	})
}

// GetDepartments handler (All authenticated users)
func GetDepartments(c *gin.Context) {
	var departments []models.Department
	if err := database.DB.Order("name ASC").Find(&departments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch departments"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    departments,
	})
}

// GetStaffUsers returns a list of all staff accounts for assigning (Admin only)
func GetStaffUsers(c *gin.Context) {
	var staff []models.User
	if err := database.DB.Where("role = ?", models.RoleStaff).Order("name ASC").Find(&staff).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch staff members"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    staff,
	})
}
