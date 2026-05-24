package config

import (
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Port        string
	DatabaseURL string
	JWTSecret   string
	ClientURL   string
}

var AppConfig *Config

func LoadConfig() {
	// Try loading .env file (ignore error if not present, as environment variables might be set via Docker)
	_ = godotenv.Load()

	AppConfig = &Config{
		Port:        getEnv("PORT", "8080"),
		DatabaseURL: getEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/complaints?sslmode=disable"),
		JWTSecret:   getEnv("JWT_SECRET", "default_complaint_management_platform_secret_key_2026"),
		ClientURL:   getEnv("CLIENT_URL", "http://localhost:3000"),
	}
}

func getEnv(key, defaultValue string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return defaultValue
}
