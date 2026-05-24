package database

import (
	"log"

	"c-project/backend/config"
	"c-project/backend/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func InitDB() {
	var err error
	DB, err = gorm.Open(postgres.Open(config.AppConfig.DatabaseURL), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}

	log.Println("Database connection established.")

	// Auto Migration
	err = DB.AutoMigrate(
		&models.User{},
		&models.Department{},
		&models.Complaint{},
		&models.ComplaintLog{},
		&models.Attachment{},
		&models.Notification{},
	)
	if err != nil {
		log.Fatalf("Failed to perform auto-migrations: %v", err)
	}

	log.Println("Database auto-migration completed.")

	// Seed database with initial departments and users
	SeedDatabase()
}

func SeedDatabase() {
	// Seed Departments
	var deptCount int64
	DB.Model(&models.Department{}).Count(&deptCount)
	if deptCount == 0 {
		departments := []models.Department{
			{Name: "IT & Network"},
			{Name: "Maintenance & Plumbing"},
			{Name: "Housekeeping"},
			{Name: "Security"},
			{Name: "Administrative"},
		}
		for _, dept := range departments {
			DB.Create(&dept)
		}
		log.Println("Database seeded with default departments.")
	}

	// Seed Users
	var userCount int64
	DB.Model(&models.User{}).Count(&userCount)
	if userCount == 0 {
		hashedPassword, _ := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.DefaultCost)
		
		users := []models.User{
			{
				Name:     "Admin System",
				Email:    "admin@platform.com",
				Password: string(hashedPassword),
				Role:     models.RoleAdmin,
			},
			{
				Name:     "Staff Operator",
				Email:    "staff@platform.com",
				Password: string(hashedPassword),
				Role:     models.RoleStaff,
			},
			{
				Name:     "Standard User",
				Email:    "user@platform.com",
				Password: string(hashedPassword),
				Role:     models.RoleUser,
			},
		}

		for _, user := range users {
			DB.Create(&user)
		}
		log.Println("Database seeded with seed users (admin@platform.com, staff@platform.com, user@platform.com with password 'password123').")
	}
}
