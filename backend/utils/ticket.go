package utils

import (
	"fmt"
	"math/rand"
	"time"
)

func init() {
	// Seed random generator
	rand.Seed(time.Now().UnixNano())
}

func GenerateTicketID() string {
	year := time.Now().Year()
	// Generate random 4-digit number between 1000 and 9999
	randomNum := rand.Intn(9000) + 1000
	return fmt.Sprintf("CMP-%d-%04d", year, randomNum)
}
