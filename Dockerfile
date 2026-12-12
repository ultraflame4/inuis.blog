# Stage 1: Build (Go + Node + just)
FROM node:24-trixie AS node
FROM golang:1.27.3-trixie AS builder

ENV DEBIAN_FRONTEND=noninteractive

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    build-essential \
    pkg-config \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*


COPY --from=ghcr.io/casey/just:latest /just /usr/local/bin/
COPY --from=node /usr/local/ /usr/local/

ENV PATH="/usr/local/bin:${PATH}"

RUN just --version
RUN node --version
RUN npm --version



WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .

RUN just configure
RUN just build
# Stage 2: Runtime
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
COPY --from=builder /src/bin/app /app
EXPOSE 8080
ENTRYPOINT ["/app"]