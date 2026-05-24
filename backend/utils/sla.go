package utils

import (
	"fmt"
	"log"
	"time"

	"c-project/backend/database"
	"c-project/backend/models"
	"c-project/backend/websocket"
)

func StartSLAChecker() {
	// For production: check every hour.
	// For testing/demonstration: check every 15 seconds to show real-time SLA action.
	ticker := time.NewTicker(15 * time.Second)
	go func() {
		for range ticker.C {
			if database.DB == nil {
				continue
			}
			runSLACheck()
		}
	}()
	log.Println("SLA monitoring service started in background.")
}

func runSLACheck() {
	var complaints []models.Complaint
	// Find open/assigned/in-progress complaints
	err := database.DB.Where("status IN (?)", []models.ComplaintStatus{
		models.StatusOpen,
		models.StatusAssigned,
		models.StatusInProgress,
	}).Find(&complaints).Error

	if err != nil {
		return
	}

	now := time.Now()
	for _, comp := range complaints {
		age := now.Sub(comp.CreatedAt)

		// SLA thresholds for demo purposes:
		// 1 minute (60s) -> SLA Warning
		// 2 minutes (120s) -> Auto Escalation
		warningThreshold := 1 * time.Minute
		escalationThreshold := 2 * time.Minute

		// 1. Check for Auto-Escalation (older than 2 minutes)
		if age >= escalationThreshold {
			// Update status to ESCALATED
			comp.Status = models.StatusEscalated
			database.DB.Save(&comp)

			// Log action in timeline
			logEntry := models.ComplaintLog{
				ComplaintID:   comp.ID,
				Action:        "System Auto-Escalated: Ticket unresolved after 48 hours (SLA Breach)",
				PerformedByID: 1, // System admin
			}
			database.DB.Create(&logEntry)

			// Add system notification for admins
			var admins []models.User
			database.DB.Where("role = ?", models.RoleAdmin).Find(&admins)
			for _, admin := range admins {
				notif := models.Notification{
					UserID:  admin.ID,
					Message: fmt.Sprintf("CRITICAL SLA BREACH: Ticket %s has been automatically escalated.", comp.TicketID),
					IsRead:  false,
				}
				database.DB.Create(&notif)
				
				// Realtime notify admin
				websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
					Type: "NOTIFICATION",
					Payload: ginH{
						"id":        notif.ID,
						"message":   notif.Message,
						"isRead":    notif.IsRead,
						"createdAt": notif.CreatedAt,
					},
				}, admin.ID)
			}

			// Broadcast complaint update
			websocket.HubInstance.Broadcast(websocket.WsMessage{
				Type:    "STATUS_UPDATED",
				Payload: comp,
			})

			log.Printf("SLA SLA Breach: Ticket %s auto-escalated.", comp.TicketID)

		} else if age >= warningThreshold {
			// 2. Check for SLA Warning (older than 1 minute)
			// Ensure we don't spam the warning log: check if warning log already exists
			var warningCount int64
			database.DB.Model(&models.ComplaintLog{}).
				Where("complaint_id = ? AND action LIKE ?", comp.ID, "%SLA Warning%").
				Count(&warningCount)

			if warningCount == 0 {
				// Log SLA warning
				logEntry := models.ComplaintLog{
					ComplaintID:   comp.ID,
					Action:        "SLA Warning: Ticket unresolved after 24 hours",
					PerformedByID: 1, // System admin
				}
				database.DB.Create(&logEntry)

				// Notify creator and assignee (if assigned)
				messages := []struct {
					uid uint
					msg string
				}{
					{comp.CreatedByID, fmt.Sprintf("SLA Warning: Your ticket %s is taking longer than 24 hours.", comp.TicketID)},
				}
				if comp.AssignedToID != nil {
					messages = append(messages, struct {
						uid uint
						msg string
					}{*comp.AssignedToID, fmt.Sprintf("SLA Warning: Assigned ticket %s has been pending for over 24 hours.", comp.TicketID)})
				}

				for _, m := range messages {
					notif := models.Notification{
						UserID:  m.uid,
						Message: m.msg,
						IsRead:  false,
					}
					database.DB.Create(&notif)

					websocket.HubInstance.BroadcastToUser(websocket.WsMessage{
						Type: "NOTIFICATION",
						Payload: ginH{
							"id":        notif.ID,
							"message":   notif.Message,
							"isRead":    notif.IsRead,
							"createdAt": notif.CreatedAt,
						},
					}, m.uid)
				}

				// Broadcast status update
				websocket.HubInstance.Broadcast(websocket.WsMessage{
					Type:    "STATUS_UPDATED",
					Payload: comp,
				})

				log.Printf("SLA Warning triggered for ticket %s.", comp.TicketID)
			}
		}
	}
}

// Simple type helper to avoid circular dependency with gin
type ginH map[string]interface{}
