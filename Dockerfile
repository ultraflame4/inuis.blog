# Stage 1: Build (Go + Node + just)
FROM node:24-alpine AS node
FROM golang:1.27.3-alpine AS builder

ENV DEBIAN_FRONTEND=noninteractive

# Install build dependencies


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