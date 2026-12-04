package main

import (
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

const address = "127.0.0.1:32188"

func run(openBrowser bool) error {
	executable, err := os.Executable()
	if err != nil {
		return err
	}
	site := filepath.Join(filepath.Dir(executable), "docs")
	if _, err := os.Stat(filepath.Join(site, "index.html")); err != nil {
		return fmt.Errorf("cannot find docs/index.html beside this executable: %w", err)
	}

	listener, err := net.Listen("tcp4", address)
	if err != nil {
		return err
	}
	defer listener.Close()

	url := "http://" + address + "/"
	fmt.Printf("Offline Paipan: %s\nPress Ctrl+C to stop.\n", url)
	if openBrowser {
		if err := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start(); err != nil {
			log.Printf("Open %s in your browser: %v", url, err)
		}
	}

	files := http.FileServer(http.Dir(site))
	server := &http.Server{
		ReadHeaderTimeout: 5 * time.Second,
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Host != address {
				http.Error(w, "This server only accepts the displayed local address.", http.StatusForbidden)
				return
			}
			w.Header().Set("X-Content-Type-Options", "nosniff")
			files.ServeHTTP(w, r)
		}),
	}
	return server.Serve(listener)
}

func main() {
	noBrowser := flag.Bool("no-browser", false, "do not open the default browser")
	flag.Parse()
	if err := run(!*noBrowser); err != nil {
		log.Print(err)
		if !*noBrowser {
			fmt.Print("Press Enter to close.")
			fmt.Scanln()
		}
		os.Exit(1)
	}
}
