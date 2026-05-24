package websocket

import (
	"encoding/json"
	"log"
	"net/http"
	"sync"

	"c-project/backend/models"
	"c-project/backend/authutils"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

type WsMessage struct {
	Type    string      `json:"type"`    // e.g. "NOTIFICATION", "COMPLAINT_CREATED", "STATUS_UPDATED", "ASSIGNED"
	Payload interface{} `json:"payload"`
}

type Client struct {
	UserID uint
	Role   models.UserRole
	Conn   *websocket.Conn
	Send   chan []byte
}

type Hub struct {
	Clients    map[*Client]bool
	Register   chan *Client
	Unregister chan *Client
	mu         sync.Mutex
}

var HubInstance = &Hub{
	Clients:    make(map[*Client]bool),
	Register:   make(chan *Client),
	Unregister: make(chan *Client),
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.Register:
			h.mu.Lock()
			h.Clients[client] = true
			h.mu.Unlock()
			log.Printf("WebSocket client registered: User %d (%s)", client.UserID, client.Role)

		case client := <-h.Unregister:
			h.mu.Lock()
			if _, ok := h.Clients[client]; ok {
				delete(h.Clients, client)
				close(client.Send)
				client.Conn.Close()
				log.Printf("WebSocket client unregistered: User %d (%s)", client.UserID, client.Role)
			}
			h.mu.Unlock()
		}
	}
}

// Broadcast sends a message to all connected clients
func (h *Hub) Broadcast(msg WsMessage) {
	bytes, err := json.Marshal(msg)
	if err != nil {
		log.Printf("Failed to marshal WebSocket broadcast message: %v", err)
		return
	}

	h.mu.Lock()
	defer h.mu.Unlock()
	for client := range h.Clients {
		select {
		case client.Send <- bytes:
		default:
			close(client.Send)
			delete(h.Clients, client)
			client.Conn.Close()
		}
	}
}

// BroadcastToRole sends a message to clients with specific roles
func (h *Hub) BroadcastToRole(msg WsMessage, roles ...models.UserRole) {
	bytes, err := json.Marshal(msg)
	if err != nil {
		log.Printf("Failed to marshal WebSocket role-specific broadcast: %v", err)
		return
	}

	roleMap := make(map[models.UserRole]bool)
	for _, r := range roles {
		roleMap[r] = true
	}

	h.mu.Lock()
	defer h.mu.Unlock()
	for client := range h.Clients {
		if roleMap[client.Role] {
			select {
			case client.Send <- bytes:
			default:
				close(client.Send)
				delete(h.Clients, client)
				client.Conn.Close()
			}
		}
	}
}

// BroadcastToUser sends a message to a specific user
func (h *Hub) BroadcastToUser(msg WsMessage, userID uint) {
	bytes, err := json.Marshal(msg)
	if err != nil {
		log.Printf("Failed to marshal WebSocket user-specific broadcast: %v", err)
		return
	}

	h.mu.Lock()
	defer h.mu.Unlock()
	for client := range h.Clients {
		if client.UserID == userID {
			select {
			case client.Send <- bytes:
			default:
				close(client.Send)
				delete(h.Clients, client)
				client.Conn.Close()
			}
		}
	}
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		// Allow all origins for simplicity in development
		return true
	},
}

func ServeWs(c *gin.Context) {
	token := c.Query("token")
	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication token query parameter is required"})
		return
	}

	claims, err := authutils.ValidateToken(token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("Failed to upgrade connection to WebSocket: %v", err)
		return
	}

	client := &Client{
		UserID: claims.UserID,
		Role:   models.UserRole(claims.Role),
		Conn:   conn,
		Send:   make(chan []byte, 256),
	}

	HubInstance.Register <- client

	// Start reading and writing goroutines
	go client.writePump()
	go client.readPump()
}

func (c *Client) readPump() {
	defer func() {
		HubInstance.Unregister <- c
		c.Conn.Close()
	}()

	for {
		_, _, err := c.Conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("WebSocket error: %v", err)
			}
			break
		}
	}
}

func (c *Client) writePump() {
	defer func() {
		c.Conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.Send:
			if !ok {
				_ = c.Conn.WriteMessage(websocket.CloseMessage, []uint8{})
				return
			}

			w, err := c.Conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			_, _ = w.Write(message)

			// Add queued chat messages to the current websocket message
			n := len(c.Send)
			for i := 0; i < n; i++ {
				_, _ = w.Write(<-c.Send)
			}

			if err := w.Close(); err != nil {
				return
			}
		}
	}
}
