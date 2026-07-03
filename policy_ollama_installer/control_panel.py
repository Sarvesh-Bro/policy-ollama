"""
Policy Ollama — Control Panel GUI
Production-ready Windows launcher built with Tkinter only.
"""

import tkinter as tk
from tkinter import ttk, messagebox, scrolledtext
import threading
import subprocess
import os
import sys
import json
import socket
import time
import webbrowser
import signal
from pathlib import Path

# ─────────────────────────── CONSTANTS ──────────────────────────────────────
APP_NAME    = "Policy Ollama"
APP_VERSION = "v1.0.0"
WINDOW_W    = 980
WINDOW_H    = 680
CONFIG_FILE = "policy_ollama.json"

DEFAULT_BACKEND_PORT  = 8000
DEFAULT_FRONTEND_PORT = 5173

# ─────────────────────────── COLOUR PALETTE ─────────────────────────────────
DARK = {
    "bg":         "#0f1117",
    "panel":      "#1a1d27",
    "border":     "#2a2d3e",
    "accent":     "#00e5a0",
    "accent2":    "#00bfff",
    "text":       "#e8eaf6",
    "subtext":    "#8892b0",
    "warn":       "#ffb347",
    "error":      "#ff4c4c",
    "red":        "#ff4c4c",
    "green":      "#00e5a0",
    "orange":     "#ffb347",
    "btn_start":  "#00e5a0",
    "btn_stop":   "#ff4c4c",
    "btn_open":   "#00bfff",
    "btn_restart":"#ffb347",
    "btn_exit":   "#2a2d3e",
    "status_bar": "#0a0d14",
}

LIGHT = {
    "bg":         "#f0f2f5",
    "panel":      "#ffffff",
    "border":     "#d0d4e8",
    "accent":     "#008060",
    "accent2":    "#0070cc",
    "text":       "#1a1d27",
    "subtext":    "#555f7a",
    "warn":       "#b35900",
    "error":      "#cc0000",
    "red":        "#cc0000",
    "green":      "#008060",
    "orange":     "#b35900",
    "btn_start":  "#008060",
    "btn_stop":   "#cc0000",
    "btn_open":   "#0070cc",
    "btn_restart":"#b35900",
    "btn_exit":   "#c0c4d0",
    "status_bar": "#d0d4e8",
}

C = DARK


# ─────────────────────────── HELPERS ────────────────────────────────────────
def is_port_free(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) != 0


def find_free_port(start: int) -> int:
    port = start
    while not is_port_free(port):
        port += 1
    return port


def port_pid(port: int):
    """Return PID using given port (Windows netstat)."""
    try:
        out = subprocess.check_output(
            f'netstat -ano | findstr ":{port} "',
            shell=True, text=True, stderr=subprocess.DEVNULL
        )
        for line in out.strip().splitlines():
            parts = line.split()
            if len(parts) >= 5 and f":{port}" in parts[1] and parts[3] == "LISTENING":
                return int(parts[-1])
    except Exception:
        pass
    return None


def kill_pid(pid: int):
    try:
        subprocess.run(f"taskkill /F /PID {pid}", shell=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception:
        pass


def run_cmd_bg(cmd, cwd=None, shell=True, env=None):
    """Launch a background process, return Popen handle."""
    return subprocess.Popen(
        cmd, cwd=cwd, shell=shell, env=env,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace",
        creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
    )


def load_config(root: Path = None) -> dict:
    """Load policy_ollama.json from several candidate locations."""
    candidates = []
    if root:
        candidates.append(root / CONFIG_FILE)
    candidates += [
        Path(sys.executable).parent / CONFIG_FILE,
        Path(__file__).parent / CONFIG_FILE,
        Path.cwd() / CONFIG_FILE,
    ]
    for p in candidates:
        if p.exists():
            try:
                return json.loads(p.read_text(encoding="utf-8"))
            except Exception:
                pass
    return {}


# ─────────────────────────── MAIN APP ────────────────────────────────────────
class ControlPanelApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title(f"{APP_NAME} — Control Panel")
        self.geometry(f"{WINDOW_W}x{WINDOW_H}")
        self.resizable(True, True)
        self.minsize(860, 580)
        self.configure(bg=C["bg"])
        self.protocol("WM_DELETE_WINDOW", self._on_exit)

        self._center_window()
        self.theme = "dark"

        # Config
        self.config = load_config()
        self.backend_dir  = Path(self.config.get("backend_dir",  ""))
        self.frontend_dir = Path(self.config.get("frontend_dir", ""))
        self.venv_python  = Path(self.config.get("venv_python",  ""))
        self.backend_port  = int(self.config.get("backend_port",  DEFAULT_BACKEND_PORT))
        self.frontend_port = int(self.config.get("frontend_port", DEFAULT_FRONTEND_PORT))

        # Process handles
        self._backend_proc  = None
        self._frontend_proc = None
        self._running       = False

        # Status dot variables
        self._backend_status  = "stopped"
        self._frontend_status = "stopped"
        self._ollama_status   = "stopped"

        self._build_ui()
        self.after(500, self._recheck_ports)
        self.after(1000, self._poll_services)

    def _center_window(self):
        self.update_idletasks()
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        x = (sw - WINDOW_W) // 2
        y = (sh - WINDOW_H) // 2
        self.geometry(f"{WINDOW_W}x{WINDOW_H}+{x}+{y}")

    # ── UI BUILD ─────────────────────────────────────────────────────────────
    def _build_ui(self):
        self._build_header()
        self._build_info_bar()
        self._build_service_panel()
        self._build_port_check_row()
        self._build_action_bar()
        self._build_log()
        self._build_status_bar()

    def _build_header(self):
        hdr = tk.Frame(self, bg=C["panel"], height=64)
        hdr.pack(fill="x")
        hdr.pack_propagate(False)

        tk.Label(hdr, text="⚡", font=("Segoe UI", 22),
                 bg=C["panel"], fg=C["accent"]).pack(side="left", padx=(18, 4), pady=12)
        tk.Label(hdr, text=APP_NAME, font=("Segoe UI", 18, "bold"),
                 bg=C["panel"], fg=C["text"]).pack(side="left", pady=12)

        tk.Label(hdr, text=f"Control Panel {APP_VERSION}",
                 font=("Segoe UI", 11), bg=C["panel"], fg=C["subtext"]).pack(side="right", padx=18)

        self.theme_btn = tk.Button(
            hdr, text="☀ Light", font=("Segoe UI", 9),
            bg=C["border"], fg=C["subtext"], relief="flat",
            cursor="hand2", command=self._toggle_theme, padx=8, pady=3
        )
        self.theme_btn.pack(side="right", padx=(0, 10))

    def _build_info_bar(self):
        frm = tk.Frame(self, bg=C["panel"], pady=8)
        frm.pack(fill="x")

        row = tk.Frame(frm, bg=C["panel"])
        row.pack(fill="x", padx=18)

        be_name = self.backend_dir.name  if self.backend_dir.name  else "—"
        fe_name = self.frontend_dir.name if self.frontend_dir.name else "—"

        tk.Label(row, text=f"Backend: {be_name}", font=("Consolas", 9),
                 bg=C["panel"], fg=C["subtext"]).pack(side="left")
        tk.Label(row, text="  |  ", font=("Consolas", 9),
                 bg=C["panel"], fg=C["border"]).pack(side="left")
        tk.Label(row, text=f"Frontend: {fe_name}", font=("Consolas", 9),
                 bg=C["panel"], fg=C["subtext"]).pack(side="left")

        self.port_info_var = tk.StringVar(value="Checking ports…")
        tk.Label(row, textvariable=self.port_info_var, font=("Consolas", 9),
                 bg=C["panel"], fg=C["warn"]).pack(side="right")

    def _build_service_panel(self):
        outer = tk.Frame(self, bg=C["border"], pady=1)
        outer.pack(fill="x", padx=18, pady=(10, 0))

        inner = tk.Frame(outer, bg=C["panel"])
        inner.pack(fill="x")

        self._svc_rows = {}
        services = [
            ("backend",  "FastAPI Backend",  f"Port {self.backend_port}"),
            ("frontend", "Vite Frontend",    f"Port {self.frontend_port}"),
            ("ollama",   "Ollama AI",        "Background service"),
        ]
        for key, label, hint in services:
            row = tk.Frame(inner, bg=C["panel"])
            row.pack(fill="x", padx=14, pady=8)

            dot = tk.Label(row, text="●", font=("Segoe UI", 14),
                           bg=C["panel"], fg=C["red"])
            dot.pack(side="left", padx=(0, 10))

            tk.Label(row, text=label, font=("Segoe UI", 11, "bold"),
                     bg=C["panel"], fg=C["text"]).pack(side="left")

            hint_lbl = tk.Label(row, text=hint, font=("Segoe UI", 10),
                                bg=C["panel"], fg=C["subtext"])
            hint_lbl.pack(side="left", padx=(18, 0))

            self._svc_rows[key] = {"dot": dot, "hint": hint_lbl}

    def _build_port_check_row(self):
        frm = tk.Frame(self, bg=C["bg"])
        frm.pack(fill="x", padx=18, pady=(8, 0))

        btn = tk.Button(
            frm, text="⟳  Re-check Ports", font=("Segoe UI", 9),
            bg=C["border"], fg=C["text"], relief="flat",
            cursor="hand2", command=self._recheck_ports, padx=10, pady=4
        )
        btn.pack(side="left")
        tk.Label(frm, text="  Checks which ports are free before starting",
                 font=("Segoe UI", 9), bg=C["bg"], fg=C["subtext"]).pack(side="left")

    def _build_action_bar(self):
        frm = tk.Frame(self, bg=C["bg"])
        frm.pack(fill="x", padx=18, pady=12)

        self.start_btn = tk.Button(
            frm, text="▶  START PLATFORM", font=("Segoe UI", 12, "bold"),
            bg=C["btn_start"], fg="#000", relief="flat",
            activebackground=C["accent2"],
            cursor="hand2", command=self._start_platform, padx=20, pady=10
        )
        self.start_btn.pack(side="left", padx=(0, 6))

        self.stop_btn = tk.Button(
            frm, text="■  STOP PLATFORM", font=("Segoe UI", 12, "bold"),
            bg=C["btn_stop"], fg="#fff", relief="flat",
            activebackground="#cc0000",
            cursor="hand2", command=self._stop_platform, padx=20, pady=10,
            state="disabled"
        )
        self.stop_btn.pack(side="left", padx=6)

        self.open_btn = tk.Button(
            frm, text="🌐  Open Dashboard", font=("Segoe UI", 11),
            bg=C["btn_open"], fg="#000", relief="flat",
            cursor="hand2", command=self._open_dashboard, padx=16, pady=10
        )
        self.open_btn.pack(side="left", padx=6)

        self.restart_btn = tk.Button(
            frm, text="⟳  Restart", font=("Segoe UI", 11),
            bg=C["btn_restart"], fg="#000", relief="flat",
            cursor="hand2", command=self._restart_platform, padx=16, pady=10
        )
        self.restart_btn.pack(side="left", padx=6)

    def _build_log(self):
        lf = tk.Frame(self, bg=C["bg"])
        lf.pack(fill="both", expand=True, padx=18, pady=(0, 4))

        tk.Label(lf, text="Live Logs", font=("Segoe UI", 10, "bold"),
                 bg=C["bg"], fg=C["subtext"]).pack(anchor="w", pady=(0, 4))

        self.log = scrolledtext.ScrolledText(
            lf, font=("Consolas", 9),
            bg=C["panel"], fg=C["text"],
            insertbackground=C["accent"],
            relief="flat", wrap="word", state="disabled",
            highlightthickness=1, highlightbackground=C["border"]
        )
        self.log.pack(fill="both", expand=True)
        self.log.tag_config("ok",    foreground=C["accent"])
        self.log.tag_config("warn",  foreground=C["warn"])
        self.log.tag_config("error", foreground=C["error"])
        self.log.tag_config("info",  foreground=C["subtext"])
        self.log.tag_config("head",  foreground=C["accent2"])
        self.log.tag_config("be",    foreground="#aaffcc")
        self.log.tag_config("fe",    foreground="#aaddff")

    def _build_status_bar(self):
        sb = tk.Frame(self, bg=C["status_bar"], height=32)
        sb.pack(fill="x", side="bottom")
        sb.pack_propagate(False)

        self.state_dot  = tk.Label(sb, text="●", font=("Segoe UI", 10),
                                   bg=C["status_bar"], fg=C["red"])
        self.state_dot.pack(side="left", padx=(12, 2), pady=6)

        self.state_lbl  = tk.Label(sb, text="Stopped", font=("Segoe UI", 9, "bold"),
                                   bg=C["status_bar"], fg=C["red"])
        self.state_lbl.pack(side="left")

        self.be_url_lbl = tk.Label(
            sb, text=f"Backend: http://localhost:{self.backend_port}",
            font=("Segoe UI", 9), bg=C["status_bar"], fg=C["subtext"],
            cursor="hand2"
        )
        self.be_url_lbl.pack(side="right", padx=(0, 12))
        self.be_url_lbl.bind("<Button-1>",
                             lambda e: webbrowser.open(f"http://localhost:{self.backend_port}/docs"))

        self.fe_url_lbl = tk.Label(
            sb, text=f"Dashboard: http://localhost:{self.frontend_port}",
            font=("Segoe UI", 9), bg=C["status_bar"], fg=C["subtext"],
            cursor="hand2"
        )
        self.fe_url_lbl.pack(side="right", padx=(0, 16))
        self.fe_url_lbl.bind("<Button-1>",
                             lambda e: webbrowser.open(f"http://localhost:{self.frontend_port}"))

    # ── THEME ─────────────────────────────────────────────────────────────────
    def _toggle_theme(self):
        global C
        if self.theme == "dark":
            self.theme = "light"
            C = LIGHT
            self.theme_btn.config(text="🌙 Dark")
        else:
            self.theme = "dark"
            C = DARK
            self.theme_btn.config(text="☀ Light")
        # Quick refresh
        self.configure(bg=C["bg"])

    # ── PORT CHECK ────────────────────────────────────────────────────────────
    def _recheck_ports(self):
        threading.Thread(target=self._do_port_check, daemon=True).start()

    def _do_port_check(self):
        lines = []
        for port in [self.backend_port, self.frontend_port, 11434]:
            pid = port_pid(port)
            if pid:
                lines.append(f"Port {port} → PID {pid}")
            else:
                lines.append(f"Port {port} → free")
        self.after(0, lambda: self.port_info_var.set("  ".join(lines)))
        self._check_ollama()

    def _check_ollama(self):
        out, code = self._quick_cmd("ollama list")
        status = "running" if code == 0 else "stopped"
        self.after(0, lambda: self._set_dot("ollama", status))

    # ── SERVICE STATUS ────────────────────────────────────────────────────────
    def _set_dot(self, key: str, status: str):
        """status: 'running' | 'stopped' | 'warn'"""
        color = {"running": C["green"], "stopped": C["red"], "warn": C["orange"]}.get(status, C["red"])
        row = self._svc_rows.get(key)
        if row:
            row["dot"].config(fg=color)

    def _poll_services(self):
        """Periodic service health check."""
        if self._backend_proc:
            if self._backend_proc.poll() is not None:
                self._set_dot("backend", "stopped")
                self.log_write("  ⚠ Backend process exited unexpectedly.", "warn")
                self._backend_proc = None
            else:
                self._set_dot("backend", "running")
                # drain stdout
                try:
                    line = self._backend_proc.stdout.readline()
                    if line.strip():
                        self.log_write(f"  [BE] {line.rstrip()}", "be")
                except Exception:
                    pass

        if self._frontend_proc:
            if self._frontend_proc.poll() is not None:
                self._set_dot("frontend", "stopped")
                self.log_write("  ⚠ Frontend process exited unexpectedly.", "warn")
                self._frontend_proc = None
            else:
                self._set_dot("frontend", "running")
                try:
                    line = self._frontend_proc.stdout.readline()
                    if line.strip():
                        self.log_write(f"  [FE] {line.rstrip()}", "fe")
                except Exception:
                    pass

        self.after(500, self._poll_services)

    # ── START / STOP / RESTART ────────────────────────────────────────────────
    def _start_platform(self):
        if self._running:
            self.log_write("  Platform already running.", "warn")
            return

        if not self.backend_dir.exists():
            messagebox.showerror("Config Missing",
                                 "Backend directory not found.\nRun the installer first.")
            return

        self.start_btn.config(state="disabled")
        threading.Thread(target=self._do_start, daemon=True).start()

    def _do_start(self):
        self.log_write("\n" + "─" * 60, "head")
        self.log_write("  Starting Policy Ollama Platform…", "head")
        self.log_write("─" * 60, "head")

        # ── Port conflict detection ──────────────────────────────────────────
        if not is_port_free(self.backend_port):
            new_port = find_free_port(self.backend_port + 1)
            self.log_write(
                f"  ⚠ Port {self.backend_port} in use — switching backend to {new_port}",
                "warn"
            )
            self.backend_port = new_port

        if not is_port_free(self.frontend_port):
            new_port = find_free_port(self.frontend_port + 1)
            self.log_write(
                f"  ⚠ Port {self.frontend_port} in use — switching frontend to {new_port}",
                "warn"
            )
            self._update_vite_port(new_port)
            self.frontend_port = new_port

        # Update URL labels
        self.after(0, self._refresh_url_labels)

        # ── Start Backend ────────────────────────────────────────────────────
        self.log_write(f"  Starting FastAPI backend on port {self.backend_port}…", "info")
        python = str(self.venv_python) if self.venv_python.exists() else sys.executable
        env = os.environ.copy()
        env["PORT"] = str(self.backend_port)

        try:
            self._backend_proc = run_cmd_bg(
                f'"{python}" -m uvicorn main:app --host 127.0.0.1 --port {self.backend_port}',
                cwd=str(self.backend_dir), env=env
            )
            self.log_write(f"  ✅ Backend started (PID {self._backend_proc.pid})", "ok")
            self._set_dot("backend", "running")
        except Exception as e:
            self.log_write(f"  ❌ Backend failed: {e}", "error")

        time.sleep(2)

        # ── Start Frontend ───────────────────────────────────────────────────
        self.log_write(f"  Starting Vite frontend on port {self.frontend_port}…", "info")
        npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
        try:
            self._frontend_proc = run_cmd_bg(
                f"{npm_cmd} run dev -- --port {self.frontend_port}",
                cwd=str(self.frontend_dir)
            )
            self.log_write(f"  ✅ Frontend started (PID {self._frontend_proc.pid})", "ok")
            self._set_dot("frontend", "running")
        except Exception as e:
            self.log_write(f"  ❌ Frontend failed: {e}", "error")

        time.sleep(2)

        # ── Check Ollama ─────────────────────────────────────────────────────
        self._check_ollama()

        self._running = True
        self.after(0, self._on_started)

        # Auto-open browser after 4 seconds
        time.sleep(4)
        self.after(0, self._open_dashboard)

    def _on_started(self):
        self.stop_btn.config(state="normal")
        self.state_dot.config(fg=C["green"])
        self.state_lbl.config(text="Running", fg=C["green"])
        self.log_write("  Platform is live. Opening dashboard…", "ok")

    def _stop_platform(self):
        if not self._running and not self._backend_proc and not self._frontend_proc:
            return
        threading.Thread(target=self._do_stop, daemon=True).start()

    def _do_stop(self):
        self.log_write("\n" + "─" * 60, "head")
        self.log_write("  Stopping platform…", "head")
        self.log_write("─" * 60, "head")

        for proc, name in [(self._backend_proc, "Backend"), (self._frontend_proc, "Frontend")]:
            if proc and proc.poll() is None:
                try:
                    proc.terminate()
                    proc.wait(timeout=5)
                    self.log_write(f"  ✅ {name} stopped.", "ok")
                except subprocess.TimeoutExpired:
                    proc.kill()
                    self.log_write(f"  ⚠ {name} force-killed.", "warn")
                except Exception as e:
                    self.log_write(f"  ❌ {name} stop error: {e}", "error")

        self._backend_proc  = None
        self._frontend_proc = None
        self._running       = False

        self.after(0, self._on_stopped)

    def _on_stopped(self):
        self.start_btn.config(state="normal")
        self.stop_btn.config(state="disabled")
        self.state_dot.config(fg=C["red"])
        self.state_lbl.config(text="Stopped", fg=C["red"])
        self._set_dot("backend",  "stopped")
        self._set_dot("frontend", "stopped")
        self.log_write("  Platform stopped.", "ok")

    def _restart_platform(self):
        self.log_write("  Restarting platform…", "warn")
        self._do_stop()
        time.sleep(1)
        self._do_start()

    # ── VITE CONFIG UPDATE ────────────────────────────────────────────────────
    def _update_vite_port(self, port: int):
        vite_cfg = self.frontend_dir / "vite.config.js"
        if not vite_cfg.exists():
            return
        try:
            content = vite_cfg.read_text(encoding="utf-8")
            import re
            new_content = re.sub(
                r"port\s*:\s*\d+",
                f"port: {port}",
                content
            )
            vite_cfg.write_text(new_content, encoding="utf-8")
            self.log_write(f"  Updated vite.config.js port to {port}", "ok")
        except Exception as e:
            self.log_write(f"  ⚠ Could not update vite.config.js: {e}", "warn")

    def _refresh_url_labels(self):
        self.be_url_lbl.config(text=f"Backend: http://localhost:{self.backend_port}")
        self.fe_url_lbl.config(text=f"Dashboard: http://localhost:{self.frontend_port}")

    # ── DASHBOARD ─────────────────────────────────────────────────────────────
    def _open_dashboard(self):
        url = f"http://localhost:{self.frontend_port}"
        webbrowser.open(url)
        self.log_write(f"  🌐 Opening dashboard: {url}", "ok")

    # ── LOG ───────────────────────────────────────────────────────────────────
    def log_write(self, msg: str, tag: str = ""):
        def _write():
            self.log.config(state="normal")
            self.log.insert("end", msg + "\n", tag)
            self.log.see("end")
            self.log.config(state="disabled")
        self.after(0, _write)

    # ── MISC ──────────────────────────────────────────────────────────────────
    def _quick_cmd(self, cmd: str):
        try:
            result = subprocess.run(
                cmd, shell=True,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                text=True, encoding="utf-8", errors="replace", timeout=10
            )
            return result.stdout, result.returncode
        except Exception:
            return "", 1

    def _on_exit(self):
        if self._running:
            if messagebox.askyesno("Stop & Exit",
                                   "Platform is running.\nStop it and exit?"):
                self._do_stop()
                time.sleep(1)
                self.destroy()
        else:
            self.destroy()


# ─────────────────────────── ENTRY POINT ────────────────────────────────────
if __name__ == "__main__":
    app = ControlPanelApp()
    app.mainloop()
