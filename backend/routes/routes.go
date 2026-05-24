package routes

import (
	"c-project/backend/handlers"
	"c-project/backend/middleware"
	"c-project/backend/models"
	"c-project/backend/websocket"

	"github.com/gin-gonic/gin"
)

func SetupRouter() *gin.Engine {
	r := gin.Default()

	// Injects standard CORS middleware
	r.Use(middleware.CORSMiddleware())

	// Serve uploaded files statically
	r.Static("/uploads", "./uploads")

	// Public Routes
	api := r.Group("/api")
	{
		auth := api.Group("/auth")
		{
			auth.POST("/register", handlers.Register)
			auth.POST("/login", handlers.Login)
		}
	}

	// WebSocket Route (requires token as query param, self-validated in ServeWs)
	r.GET("/ws", websocket.ServeWs)

	// Protected Routes
	protected := api.Group("")
	protected.Use(middleware.AuthMiddleware())
	{
		// Profile
		protected.GET("/auth/me", handlers.GetMe)

		// Departments
		protected.GET("/departments", handlers.GetDepartments)

		// Complaints CRUD & Flow
		protected.GET("/complaints", handlers.GetComplaints)
		protected.GET("/complaints/:id", handlers.GetComplaintByID)
		protected.POST("/complaints", handlers.CreateComplaint)

		// Staff / Admin Only Actions
		staffAndAdmin := protected.Group("")
		staffAndAdmin.Use(middleware.RequireRoles(models.RoleAdmin, models.RoleStaff))
		{
			staffAndAdmin.PUT("/complaints/:id/status", handlers.UpdateComplaintStatus)
			staffAndAdmin.POST("/complaints/:id/remarks", handlers.AddRemark)
		}

		// Admin Only Actions
		adminOnly := protected.Group("")
		adminOnly.Use(middleware.RequireRoles(models.RoleAdmin))
		{
			adminOnly.PUT("/complaints/:id/assign", handlers.AssignComplaint)
			adminOnly.PUT("/complaints/:id/priority", handlers.UpdateComplaintPriority)
			adminOnly.PUT("/complaints/:id/close", handlers.CloseComplaint)
			adminOnly.POST("/departments", handlers.CreateDepartment)
			adminOnly.GET("/staff", handlers.GetStaffUsers)
		}

		// Notifications
		protected.GET("/notifications", handlers.GetNotifications)
		protected.PUT("/notifications/:id/read", handlers.MarkAsRead)
		protected.PUT("/notifications/read-all", handlers.MarkAllAsRead)

		// Analytics
		protected.GET("/analytics", handlers.GetDashboardAnalytics)

		// Secure Uploads
		protected.POST("/uploads", handlers.UploadAttachment)
	}

	return r
}
