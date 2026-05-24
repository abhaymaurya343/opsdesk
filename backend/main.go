package main

import (
	"log"

	"c-project/backend/config"
	"c-project/backend/database"
	"c-project/backend/routes"
	"c-project/backend/utils"
	"c-project/backend/websocket"
)

func main() {
	log.Println("Starting Realtime Complaint & Operations Management Backend...")

	// 1. Load system config
	config.LoadConfig()

	// 2. Initialize PostgreSQL connection
	database.InitDB()

	// 3. Start background WebSocket Hub
	go websocket.HubInstance.Run()
	log.Println("WebSocket Hub initialized successfully.")

	// 4. Start background SLA breach inspector
	utils.StartSLAChecker()

	// 5. Setup web routing
	router := routes.SetupRouter()

	// 6. Listen and serve
	port := config.AppConfig.Port
	log.Printf("Server listening on port %s...", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}
