# Stage 1: Build (Go + Node + just)
FROM golang:1.27.3-trixie AS builder

ENV DEBIAN_FRONTEND=noninteractive

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    nodejs \
    npm \
    just \
    git \
    build-essential \
    pkg-config \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*


WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN just build

# Stage 2: Runtime
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
COPY --from=builder /src/bin/app /app
EXPOSE 8080
ENTRYPOINT ["/app"]