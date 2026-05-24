package handlers

import (
	"net/http"

	"c-project/backend/database"
	"c-project/backend/models"

	"github.com/gin-gonic/gin"
)

type AnalyticsSummary struct {
	Total     int64 `json:"total"`
	Resolved  int64 `json:"resolved"`
	Pending   int64 `json:"pending"`
	Escalated int64 `json:"escalated"`
}

type DeptDistribution struct {
	Department string `json:"department"`
	Count      int64  `json:"count"`
}

type PriorityDistribution struct {
	Priority string `json:"priority"`
	Count    int64  `json:"count"`
}

type TrendDistribution struct {
	Month string `json:"month"`
	Count int64  `json:"count"`
}

func GetDashboardAnalytics(c *gin.Context) {
	userID, _ := c.Get("userId")
	userRole, _ := c.Get("userRole")
	role := userRole.(models.UserRole)

	// Filter queries based on role
	var totalQ, resolvedQ, pendingQ, escalatedQ *gormQueryHelper
	totalQ = newQueryHelper()
	resolvedQ = newQueryHelper()
	pendingQ = newQueryHelper()
	escalatedQ = newQueryHelper()

	if role == models.RoleUser {
		totalQ.where("created_by_id = ?", userID.(uint))
		resolvedQ.where("created_by_id = ?", userID.(uint))
		pendingQ.where("created_by_id = ?", userID.(uint))
		escalatedQ.where("created_by_id = ?", userID.(uint))
	} else if role == models.RoleStaff {
		totalQ.where("assigned_to_id = ?", userID.(uint))
		resolvedQ.where("assigned_to_id = ?", userID.(uint))
		pendingQ.where("assigned_to_id = ?", userID.(uint))
		escalatedQ.where("assigned_to_id = ?", userID.(uint))
	}

	var total, resolved, pending, escalated int64

	// Compile stats
	tQuery := database.DB.Model(&models.Complaint{})
	for _, w := range totalQ.wheres {
		tQuery = tQuery.Where(w.query, w.args...)
	}
	tQuery.Count(&total)

	rQuery := database.DB.Model(&models.Complaint{}).Where("status = ?", models.StatusResolved)
	for _, w := range resolvedQ.wheres {
		rQuery = rQuery.Where(w.query, w.args...)
	}
	rQuery.Count(&resolved)

	pQuery := database.DB.Model(&models.Complaint{}).Where("status IN (?)", []models.ComplaintStatus{
		models.StatusOpen,
		models.StatusAssigned,
		models.StatusInProgress,
	})
	for _, w := range pendingQ.wheres {
		pQuery = pQuery.Where(w.query, w.args...)
	}
	pQuery.Count(&pending)

	eQuery := database.DB.Model(&models.Complaint{}).Where("status = ?", models.StatusEscalated)
	for _, w := range escalatedQ.wheres {
		eQuery = eQuery.Where(w.query, w.args...)
	}
	eQuery.Count(&escalated)

	// Aggregate charts: (Admins see system-wide, staff and users see their scoped versions)
	// 1. Department counts
	var deptDistribution []DeptDistribution
	deptQuery := database.DB.Model(&models.Complaint{}).
		Select("departments.name as department, count(complaints.id) as count").
		Joins("left join departments on departments.id = complaints.department_id")

	if role == models.RoleUser {
		deptQuery = deptQuery.Where("complaints.created_by_id = ?", userID.(uint))
	} else if role == models.RoleStaff {
		deptQuery = deptQuery.Where("complaints.assigned_to_id = ?", userID.(uint))
	}
	deptQuery.Group("departments.name").Scan(&deptDistribution)

	// 2. Priority counts
	var priorityDistribution []PriorityDistribution
	priorityQuery := database.DB.Model(&models.Complaint{}).
		Select("priority, count(id) as count")

	if role == models.RoleUser {
		priorityQuery = priorityQuery.Where("created_by_id = ?", userID.(uint))
	} else if role == models.RoleStaff {
		priorityQuery = priorityQuery.Where("assigned_to_id = ?", userID.(uint))
	}
	priorityQuery.Group("priority").Scan(&priorityDistribution)

	// 3. Trends counts (grouped by YYYY-MM)
	var trendDistribution []TrendDistribution
	// Using generic SQLite / PG functions that are standard or postgres specific
	trendQuery := database.DB.Model(&models.Complaint{}).
		Select("to_char(created_at, 'YYYY-MM') as month, count(id) as count")

	if role == models.RoleUser {
		trendQuery = trendQuery.Where("created_by_id = ?", userID.(uint))
	} else if role == models.RoleStaff {
		trendQuery = trendQuery.Where("assigned_to_id = ?", userID.(uint))
	}
	trendQuery.Group("to_char(created_at, 'YYYY-MM')").Order("month ASC").Scan(&trendDistribution)

	// In case of SQLite (for local fallback development without postgres docker context)
	if len(trendDistribution) == 0 {
		trendQuery = database.DB.Model(&models.Complaint{}).
			Select("strftime('%Y-%m', created_at) as month, count(id) as count")
		if role == models.RoleUser {
			trendQuery = trendQuery.Where("created_by_id = ?", userID.(uint))
		} else if role == models.RoleStaff {
			trendQuery = trendQuery.Where("assigned_to_id = ?", userID.(uint))
		}
		trendQuery.Group("strftime('%Y-%m', created_at)").Order("month ASC").Scan(&trendDistribution)
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"summary": AnalyticsSummary{
				Total:     total,
				Resolved:  resolved,
				Pending:   pending,
				Escalated: escalated,
			},
			"byDepartment": deptDistribution,
			"byPriority":   priorityDistribution,
			"trends":       trendDistribution,
		},
	})
}

// Helpers for GORM query conditions without code duplication
type queryClause struct {
	query string
	args  []interface{}
}

type gormQueryHelper struct {
	wheres []queryClause
}

func newQueryHelper() *gormQueryHelper {
	return &gormQueryHelper{wheres: make([]queryClause, 0)}
}

func (q *gormQueryHelper) where(query string, args ...interface{}) {
	q.wheres = append(q.wheres, queryClause{query: query, args: args})
}
