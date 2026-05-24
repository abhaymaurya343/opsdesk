# Stage 1: Build
FROM golang:1.22-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache gcc musl-dev

# Copy go.mod and go.sum first (Docker cache optimization)
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o opsdesk-backend .

# Stage 2: Minimal runtime image
FROM alpine:3.19

WORKDIR /app

# Install CA certificates for HTTPS support
RUN apk --no-cache add ca-certificates tzdata

# Copy binary from builder
COPY --from=builder /app/opsdesk-backend .

# Ensure uploads directory exists at runtime
RUN mkdir -p /app/uploads

EXPOSE 8080

ENTRYPOINT ["./opsdesk-backend"]
