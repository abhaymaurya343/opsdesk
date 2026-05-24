package handlers

import (
	"net/http"

	"c-project/backend/database"
	"c-project/backend/models"

	"github.com/gin-gonic/gin"
)

// GetNotifications fetches the authenticated user's notifications
func GetNotifications(c *gin.Context) {
	userID, _ := c.Get("userId")

	var notifications []models.Notification
	err := database.DB.Where("user_id = ?", userID.(uint)).
		Order("created_at DESC").
		Limit(50).
		Find(&notifications).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to fetch notifications"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    notifications,
	})
}

// MarkAsRead marks a specific notification as read
func MarkAsRead(c *gin.Context) {
	id := c.Param("id")
	userID, _ := c.Get("userId")

	var notif models.Notification
	if err := database.DB.First(&notif, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Notification not found"})
		return
	}

	// Verify ownership
	if notif.UserID != userID.(uint) {
		c.JSON(http.StatusForbidden, gin.H{"success": false, "message": "Access denied"})
		return
	}

	notif.IsRead = true
	database.DB.Save(&notif)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Notification marked as read",
	})
}

// MarkAllAsRead marks all notifications for user as read
func MarkAllAsRead(c *gin.Context) {
	userID, _ := c.Get("userId")

	err := database.DB.Model(&models.Notification{}).
		Where("user_id = ? AND is_read = ?", userID.(uint), false).
		Update("is_read", true).Error

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to update notifications"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "All notifications marked as read",
	})
}
