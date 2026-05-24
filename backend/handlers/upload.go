package handlers

import (
	"fmt"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"c-project/backend/database"
	"c-project/backend/models"

	"github.com/gin-gonic/gin"
)

const MaxUploadSize = 5 * 1024 * 1024 // 5 MB

var AllowedExtensions = map[string]bool{
	".jpg":  true,
	".jpeg": true,
	".png":  true,
	".pdf":  true,
	".doc":  true,
	".docx": true,
	".txt":  true,
}

func UploadAttachment(c *gin.Context) {
	complaintIDStr := c.PostForm("complaintId")
	if complaintIDStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "complaintId is required"})
		return
	}

	complaintID, err := strconv.ParseUint(complaintIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid complaintId format"})
		return
	}

	// Verify complaint exists
	var complaint models.Complaint
	if err := database.DB.First(&complaint, complaintID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Associated complaint not found"})
		return
	}

	// Check role authorization for upload
	userID, _ := c.Get("userId")
	userRole, _ := c.Get("userRole")
	role := userRole.(models.UserRole)

	if role == models.RoleUser && complaint.CreatedByID != userID.(uint) {
		c.JSON(http.StatusForbidden, gin.H{"success": false, "message": "Forbidden: you do not own this complaint"})
		return
	}

	// Get file
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "No file uploaded under key 'file'"})
		return
	}

	// Validate size
	if file.Size > MaxUploadSize {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "File exceeds maximum size limit of 5MB"})
		return
	}

	// Validate extension
	ext := strings.ToLower(filepath.Ext(file.Filename))
	if !AllowedExtensions[ext] {
		c.JSON(http.StatusBadRequest, gin.H{"success": false, "message": "Invalid file type. Only JPG, PNG, PDF, and DOC files are allowed"})
		return
	}

	// Generate safe, unique name
	filename := fmt.Sprintf("%d-%s", time.Now().UnixNano(), filepath.Base(file.Filename))
	dst := filepath.Join("uploads", filename)

	// Save file locally
	if err := c.SaveUploadedFile(file, dst); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to save file"})
		return
	}

	// Create attachment record
	fileURL := fmt.Sprintf("/uploads/%s", filename)
	attachment := models.Attachment{
		ComplaintID: uint(complaintID),
		FileURL:     fileURL,
	}

	if err := database.DB.Create(&attachment).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"success": false, "message": "Failed to log attachment to database"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "File uploaded and attached successfully",
		"data":    attachment,
	})
}
