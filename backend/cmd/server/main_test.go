package main

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"net"
	"net/http"
	"testing"
	"time"
)

func TestInvalidPort(t *testing.T) {
	logger := slog.New(slog.DiscardHandler)
	for _, port := range []string{"0", "-1", "65536", "http", "localhost:8080"} {
		if err := run(t.Context(), logger, port); err == nil {
			t.Errorf("accepted invalid port %q", port)
		}
	}
}

func TestListenerFailure(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	ln.Close()
	if err := serve(t.Context(), ln, http.NotFoundHandler()); !errors.Is(err, net.ErrClosed) {
		t.Fatalf("expected a closed listener error, got %v", err)
	}
}

func TestShutdownDrainsActiveRequest(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	done := make(chan error, 1)
	// Trigger shutdown from an active handler, then wait until the server
	// has stopped accepting connections before allowing the response to finish.
	listener := &observedListener{Listener: ln, closed: make(chan struct{})}
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cancel()
		select {
		case <-listener.closed:
			io.WriteString(w, "finished")
		case <-r.Context().Done():
			t.Error("shutdown canceled the active request")
		}
	})
	go func() { done <- serve(ctx, listener, handler) }()

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Get("http://" + ln.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil || string(body) != "finished" {
		t.Fatalf("response %q, error %v", body, err)
	}
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("server did not shut down")
	}
}

type observedListener struct {
	net.Listener
	closed chan struct{}
}

func (ln *observedListener) Close() error {
	err := ln.Listener.Close()
	close(ln.closed)
	return err
}
