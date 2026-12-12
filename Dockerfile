# Stage 1: Build (Go + Node + just)
FROM node:24-alpine3.25 AS node
FROM golang:1.27-alpine3.25 AS builder

ENV DEBIAN_FRONTEND=noninteractive

# Install node's build dependencies
RUN apk add --no-cache \
    libstdc++ \
    libgcc \
    libuv \
    ca-certificates

COPY --from=ghcr.io/casey/just:latest /just /usr/local/bin/
COPY --from=node /usr/local/ /usr/local/

ENV PATH="/usr/local/bin:${PATH}"
# Required for go-sqlite
ENV CGO_ENABLED=1
# Need gcc now
RUN apk add --no-cache gcc musl-dev

RUN just --version
RUN node --version
RUN npm --version



WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .

# Install npm deps
WORKDIR /src/web
RUN npm ci

WORKDIR /src
RUN just build
# Stage 2: Runtime
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata libgcc

COPY --from=builder /src/bin/app /app
EXPOSE 8080
ENTRYPOINT ["/app"]