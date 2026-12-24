FROM golang:1.27.5-bookworm AS builder

WORKDIR /app

COPY apps/engine/go.mod ./
COPY apps/engine/ ./

RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -o /buildmind-engine ./cmd/server

FROM debian:bookworm-slim

WORKDIR /app

COPY --from=builder /buildmind-engine ./buildmind-engine

EXPOSE 4100

CMD ["./buildmind-engine"]