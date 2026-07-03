"""
Policy Ollama — Installer GUI
Production-ready Windows installer built with Tkinter only.
"""

import tkinter as tk
from tkinter import ttk, filedialog, messagebox, scrolledtext
import threading
import subprocess
import os
import sys
import json
import secrets
import shutil
import urllib.request
import tempfile
import time
from pathlib import Path

# ─────────────────────────── CONSTANTS ──────────────────────────────────────
APP_NAME    = "Policy Ollama"
APP_VERSION = "v1.0.0"
WINDOW_W    = 860
WINDOW_H    = 680
CONFIG_FILE = "policy_ollama.json"
OLLAMA_URL  = "https://ollama.com/download/OllamaSetup.exe"
DEFAULT_MODEL = "qwen2.5:7b"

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
    "btn_start":  "#00e5a0",
    "btn_exit":   "#2a2d3e",
    "progress":   "#00e5a0",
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
    "btn_start":  "#008060",
    "btn_exit":   "#c0c4d0",
    "progress":   "#008060",
}

C = DARK   # active theme


# ─────────────────────────── HELPERS ────────────────────────────────────────
def run_cmd(cmd, cwd=None, shell=True):
    result = subprocess.run(
        cmd, cwd=cwd, shell=shell,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace"
    )
    return result.stdout, result.returncode


def find_subfolder(root: Path, marker_file: str):
    for child in root.iterdir():
        if child.is_dir() and (child / marker_file).exists():
            return child
    return None


def is_port_free(port: int) -> bool:
    import socket
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) != 0


# ─────────────────────────── DOWNLOAD LOCATION DIALOG ───────────────────────
class DownloadLocationDialog(tk.Toplevel):
    """
    First-run dialog: asks WHERE to install/download everything.
    User can type a path directly OR click Browse.
    Sets self.result = Path on confirm, None on cancel.
    """

    def __init__(self, parent):
        super().__init__(parent)
        self.title(f"{APP_NAME} — Choose Install Location")
        self.resizable(False, False)
        self.configure(bg=C["bg"])
        self.result = None
        self._build_ui()
        self.grab_set()
        self.protocol("WM_DELETE_WINDOW", self._on_cancel)
        self._center(parent)

    def _center(self, parent):
        self.update_idletasks()
        w, h = 580, 270
        px = parent.winfo_x() + (parent.winfo_width()  - w) // 2
        py = parent.winfo_y() + (parent.winfo_height() - h) // 2
        self.geometry(f"{w}x{h}+{px}+{py}")

    def _build_ui(self):
        # Header
        hdr = tk.Frame(self, bg=C["panel"], height=56)
        hdr.pack(fill="x")
        hdr.pack_propagate(False)
        tk.Label(hdr, text="📁  Choose Download / Install Location",
                 font=("Segoe UI", 13, "bold"),
                 bg=C["panel"], fg=C["text"]).pack(side="left", padx=18, pady=12)

        # Description
        tk.Label(self,
                 text="All downloaded files (Ollama installer, venv, models, config)\n"
                      "will be saved inside the folder you choose below.",
                 font=("Segoe UI", 10), bg=C["bg"], fg=C["subtext"],
                 justify="left").pack(anchor="w", padx=20, pady=(14, 0))

        # Path row — user can paste / type path directly
        frm = tk.Frame(self, bg=C["bg"])
        frm.pack(fill="x", padx=20, pady=(10, 0))

        self.path_var = tk.StringVar(
            value=str(Path.home() / "PolicyOllama")
        )

        self.path_entry = tk.Entry(
            frm, textvariable=self.path_var,
            font=("Consolas", 11), bg=C["panel"], fg=C["text"],
            insertbackground=C["accent"], relief="flat",
            highlightthickness=1, highlightcolor=C["accent"],
            highlightbackground=C["border"]
        )
        self.path_entry.pack(side="left", fill="x", expand=True, ipady=8)
        self.path_entry.bind("<Control-a>", lambda e: (self.path_entry.select_range(0, "end"), "break")[1])

        tk.Button(
            frm, text="Browse…", font=("Segoe UI", 10),
            bg=C["border"], fg=C["text"], relief="flat",
            activebackground=C["accent"], activeforeground="#000",
            cursor="hand2", command=self._browse,
            padx=12, pady=6
        ).pack(side="left", padx=(8, 0))

        # Live hint
        self.hint_lbl = tk.Label(
            self, text="",
            font=("Segoe UI", 9), bg=C["bg"], fg=C["subtext"]
        )
        self.hint_lbl.pack(anchor="w", padx=22, pady=(4, 0))
        self.path_var.trace_add("write", self._on_path_change)
        self._on_path_change()

        # Buttons
        btn_row = tk.Frame(self, bg=C["bg"])
        btn_row.pack(fill="x", padx=20, pady=14)

        tk.Button(
            btn_row, text="Cancel", font=("Segoe UI", 10),
            bg=C["btn_exit"], fg=C["text"], relief="flat",
            cursor="hand2", command=self._on_cancel,
            padx=18, pady=6
        ).pack(side="right", padx=(8, 0))

        tk.Button(
            btn_row, text="✔  Use This Location", font=("Segoe UI", 11, "bold"),
            bg=C["btn_start"], fg="#000", relief="flat",
            activebackground=C["accent2"], cursor="hand2",
            command=self._on_confirm,
            padx=20, pady=7
        ).pack(side="right")

    def _browse(self):
        path = filedialog.askdirectory(title="Select Install Location")
        if path:
            self.path_var.set(path)

    def _on_path_change(self, *_):
        p = self.path_var.get().strip()
        if not p:
            self.hint_lbl.config(text="", fg=C["subtext"])
            return
        target = Path(p)
        if target.exists():
            self.hint_lbl.config(
                text="⚠  Folder already exists — files will be added/updated inside it.",
                fg=C["warn"]
            )
        else:
            self.hint_lbl.config(
                text=f"✔  Folder will be created: {target}",
                fg=C["accent"]
            )

    def _on_confirm(self):
        p = self.path_var.get().strip()
        if not p:
            messagebox.showwarning("No Path",
                                   "Please enter or choose a location.", parent=self)
            return
        try:
            target = Path(p)
            target.mkdir(parents=True, exist_ok=True)
        except Exception as e:
            messagebox.showerror("Cannot Create Folder",
                                 f"Could not create:\n{p}\n\nError: {e}", parent=self)
            return
        self.result = target
        self.destroy()

    def _on_cancel(self):
        self.result = None
        self.destroy()


# ─────────────────────────── MAIN APP ────────────────────────────────────────
class InstallerApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title(f"{APP_NAME} — Setup")
        self.geometry(f"{WINDOW_W}x{WINDOW_H}")
        self.resizable(False, False)
        self.configure(bg=C["bg"])

        self._center_window()
        self._set_icon()

        self.root_var    = tk.StringVar()
        self.backend_dir  = None
        self.frontend_dir = None
        self.install_thread = None
        self._installing = False
        self.theme = "dark"
        self.chosen_install_dir: Path = None

        self._build_ui()
        self.after(100, self._ask_download_location)

    def _center_window(self):
        self.update_idletasks()
        sw = self.winfo_screenwidth()
        sh = self.winfo_screenheight()
        x = (sw - WINDOW_W) // 2
        y = (sh - WINDOW_H) // 2
        self.geometry(f"{WINDOW_W}x{WINDOW_H}+{x}+{y}")

    def _set_icon(self):
        try:
            self.iconbitmap(default="")
        except Exception:
            pass

    # ── ASK DOWNLOAD LOCATION ─────────────────────────────────────────────────
    def _ask_download_location(self):
        dlg = DownloadLocationDialog(self)
        self.wait_window(dlg)
        if dlg.result is None:
            self.destroy()
            return
        self.chosen_install_dir = dlg.result
        self.dl_lbl.config(
            text=f"  Install location: {dlg.result}",
            fg=C["accent"]
        )
        self.log_write(f"📁  Install location set to: {dlg.result}", "ok")

    # ── UI BUILD ─────────────────────────────────────────────────────────────
    def _build_ui(self):
        self._build_header()
        self._build_dl_location_bar()
        self._build_folder_row()
        self._build_detection_bar()
        self._build_status_label()
        self._build_progress()
        self._build_log()
        self._build_footer()

    def _build_header(self):
        hdr = tk.Frame(self, bg=C["panel"], height=64)
        hdr.pack(fill="x")
        hdr.pack_propagate(False)

        tk.Label(hdr, text="⚡", font=("Segoe UI", 22),
                 bg=C["panel"], fg=C["accent"]).pack(side="left", padx=(18, 4), pady=12)
        tk.Label(hdr, text=APP_NAME, font=("Segoe UI", 18, "bold"),
                 bg=C["panel"], fg=C["text"]).pack(side="left", pady=12)
        tk.Label(hdr, text=APP_VERSION, font=("Segoe UI", 11),
                 bg=C["panel"], fg=C["subtext"]).pack(side="right", padx=18)

        self.theme_btn = tk.Button(
            hdr, text="☀ Light", font=("Segoe UI", 9),
            bg=C["border"], fg=C["subtext"], relief="flat",
            cursor="hand2", command=self._toggle_theme,
            padx=8, pady=3
        )
        self.theme_btn.pack(side="right", padx=(0, 10))

    def _build_dl_location_bar(self):
        frm = tk.Frame(self, bg=C["panel"], height=36)
        frm.pack(fill="x")
        frm.pack_propagate(False)

        self.dl_lbl = tk.Label(
            frm, text="  Install location: (not yet chosen — click Change to set)",
            font=("Consolas", 9), bg=C["panel"], fg=C["warn"],
            anchor="w"
        )
        self.dl_lbl.pack(side="left", fill="x", expand=True, padx=(4, 0))

        tk.Button(
            frm, text="Change…", font=("Segoe UI", 8),
            bg=C["border"], fg=C["subtext"], relief="flat",
            cursor="hand2", command=self._ask_download_location,
            padx=8, pady=3
        ).pack(side="right", padx=10, pady=4)

    def _build_folder_row(self):
        frm = tk.Frame(self, bg=C["bg"])
        frm.pack(fill="x", padx=20, pady=(14, 0))

        tk.Label(frm,
                 text="Project source folder (contains your backend & frontend sub-folders):",
                 font=("Segoe UI", 10), bg=C["bg"], fg=C["subtext"]).pack(anchor="w")

        row = tk.Frame(frm, bg=C["bg"])
        row.pack(fill="x", pady=(6, 0))

        self.folder_entry = tk.Entry(
            row, textvariable=self.root_var,
            font=("Consolas", 11), bg=C["panel"], fg=C["text"],
            insertbackground=C["accent"], relief="flat",
            highlightthickness=1, highlightcolor=C["accent"],
            highlightbackground=C["border"]
        )
        self.folder_entry.pack(side="left", fill="x", expand=True, ipady=7)

        self.browse_btn = tk.Button(
            row, text="Browse…", font=("Segoe UI", 10),
            bg=C["border"], fg=C["text"], relief="flat",
            activebackground=C["accent"], activeforeground="#000",
            cursor="hand2", command=self._browse,
            padx=14, pady=6
        )
        self.browse_btn.pack(side="left", padx=(8, 0))

    def _build_detection_bar(self):
        self.det_frame = tk.Frame(self, bg=C["bg"])
        self.det_frame.pack(fill="x", padx=20, pady=(6, 0))
        self.det_label = tk.Label(
            self.det_frame, text="",
            font=("Consolas", 9), bg=C["bg"], fg=C["subtext"]
        )
        self.det_label.pack(anchor="w")

    def _build_status_label(self):
        frm = tk.Frame(self, bg=C["bg"])
        frm.pack(fill="x", padx=20, pady=(14, 0))
        self.status_var = tk.StringVar(value="Ready to install.")
        self.status_lbl = tk.Label(
            frm, textvariable=self.status_var,
            font=("Segoe UI", 10, "bold"), bg=C["bg"], fg=C["text"]
        )
        self.status_lbl.pack(anchor="w")

    def _build_progress(self):
        frm = tk.Frame(self, bg=C["bg"])
        frm.pack(fill="x", padx=20, pady=(6, 0))

        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure(
            "Green.Horizontal.TProgressbar",
            troughcolor=C["border"],
            background=C["progress"],
            thickness=18
        )
        self.progress = ttk.Progressbar(
            frm, style="Green.Horizontal.TProgressbar",
            orient="horizontal", mode="determinate", maximum=100
        )
        self.progress.pack(fill="x")
        self.pct_var = tk.StringVar(value="")
        tk.Label(frm, textvariable=self.pct_var,
                 font=("Segoe UI", 9), bg=C["bg"], fg=C["subtext"]).pack(anchor="e", pady=(2, 0))

    def _build_log(self):
        lf = tk.Frame(self, bg=C["bg"])
        lf.pack(fill="both", expand=True, padx=20, pady=(10, 0))

        self.log = scrolledtext.ScrolledText(
            lf, font=("Consolas", 9),
            bg=C["panel"], fg=C["text"],
            insertbackground=C["accent"],
            relief="flat", wrap="word",
            state="disabled",
            highlightthickness=1,
            highlightbackground=C["border"]
        )
        self.log.pack(fill="both", expand=True)

        self.log.tag_config("ok",    foreground=C["accent"])
        self.log.tag_config("warn",  foreground=C["warn"])
        self.log.tag_config("error", foreground=C["error"])
        self.log.tag_config("info",  foreground=C["subtext"])
        self.log.tag_config("head",  foreground=C["accent2"])

    def _build_footer(self):
        ft = tk.Frame(self, bg=C["panel"], height=60)
        ft.pack(fill="x", side="bottom")
        ft.pack_propagate(False)

        self.exit_btn = tk.Button(
            ft, text="Exit", font=("Segoe UI", 11),
            bg=C["btn_exit"], fg=C["text"], relief="flat",
            activebackground="#444", cursor="hand2",
            command=self._on_exit, padx=22, pady=8
        )
        self.exit_btn.pack(side="right", padx=18, pady=10)

        self.install_btn = tk.Button(
            ft, text="▶  INSTALL", font=("Segoe UI", 12, "bold"),
            bg=C["btn_start"], fg="#000", relief="flat",
            activebackground=C["accent2"], cursor="hand2",
            command=self._start_install, padx=28, pady=8
        )
        self.install_btn.pack(side="left", padx=18, pady=10)

        self.launch_btn = tk.Button(
            ft, text="🚀  Launch Control Panel", font=("Segoe UI", 11, "bold"),
            bg=C["accent2"], fg="#000", relief="flat",
            activebackground=C["accent"], cursor="hand2",
            command=self._launch_control_panel, padx=20, pady=8
        )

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
        self._apply_theme()

    def _apply_theme(self):
        self.configure(bg=C["bg"])
        for w in self.winfo_children():
            self._restyle(w)

    def _restyle(self, widget):
        try:
            cls = widget.__class__.__name__
            if cls in ("Frame",):
                widget.configure(bg=C["bg"] if widget.master == self else C["panel"])
            elif cls == "Label":
                widget.configure(bg=widget.master["bg"], fg=C["text"])
            elif cls == "Button":
                widget.configure(bg=C["border"], fg=C["text"])
            elif cls in ("Entry", "Text"):
                widget.configure(bg=C["panel"], fg=C["text"])
        except Exception:
            pass
        for child in widget.winfo_children():
            self._restyle(child)

    # ── BROWSE (source folder) ────────────────────────────────────────────────
    def _browse(self):
        path = filedialog.askdirectory(title="Select Project Source Folder")
        if path:
            self.root_var.set(path)
            self._detect_folders(Path(path))

    def _detect_folders(self, root: Path):
        self.backend_dir  = find_subfolder(root, "main.py") or find_subfolder(root, "app.py")
        self.frontend_dir = find_subfolder(root, "package.json")

        parts = []
        parts.append(f"Backend: {self.backend_dir.name}" if self.backend_dir else "Backend: ⚠ not found")
        parts.append(f"Frontend: {self.frontend_dir.name}" if self.frontend_dir else "Frontend: ⚠ not found")
        self.det_label.config(text="  |  ".join(parts),
                              fg=C["accent"] if (self.backend_dir and self.frontend_dir) else C["warn"])

    # ── LOGGING ──────────────────────────────────────────────────────────────
    def log_write(self, msg: str, tag: str = ""):
        def _write():
            self.log.config(state="normal")
            self.log.insert("end", msg + "\n", tag)
            self.log.see("end")
            self.log.config(state="disabled")
        self.after(0, _write)

    def set_status(self, msg: str, color: str = None):
        def _set():
            self.status_var.set(msg)
            if color:
                self.status_lbl.config(fg=color)
        self.after(0, _set)

    def set_progress(self, pct: int, label: str = ""):
        def _set():
            self.progress["value"] = pct
            self.pct_var.set(f"{label}  {pct}%" if label else f"{pct}%")
        self.after(0, _set)

    # ── INSTALL ───────────────────────────────────────────────────────────────
    def _start_install(self):
        if not self.chosen_install_dir:
            messagebox.showwarning(
                "No Install Location",
                "Please choose a download / install location first."
            )
            self._ask_download_location()
            return

        root_path = self.root_var.get().strip()
        if not root_path:
            messagebox.showwarning("No Source Folder",
                                   "Please select the project source folder.")
            return

        root = Path(root_path)
        if not root.exists():
            messagebox.showerror("Not Found", f"Folder not found:\n{root}")
            return

        self._detect_folders(root)

        if not self.backend_dir:
            messagebox.showerror("Backend Missing",
                                 "Could not find backend folder (needs main.py or app.py).")
            return
        if not self.frontend_dir:
            messagebox.showerror("Frontend Missing",
                                 "Could not find frontend folder (needs package.json).")
            return

        self.install_btn.config(state="disabled", text="Installing…")
        self.browse_btn.config(state="disabled")
        self._installing = True
        self.install_thread = threading.Thread(
            target=self._install_worker, args=(root,), daemon=True
        )
        self.install_thread.start()

    def _install_worker(self, root: Path):
        install_dir = self.chosen_install_dir
        try:
            self.log_write(f"\n{'─'*60}", "head")
            self.log_write(f"  Download / Install location : {install_dir}", "head")
            self.log_write(f"  Source project folder       : {root}", "head")
            self.log_write(f"{'─'*60}", "head")

            steps = [
                ("Creating virtual environment",   10,  self._step_venv),
                ("Installing Python requirements", 30,  self._step_pip),
                ("Generating .env file",           45,  self._step_env),
                ("Initialising project structure", 55,  self._step_init),
                ("Installing Ollama",              75,  self._step_ollama),
                ("Pulling AI model",               88,  self._step_pull_model),
                ("Saving configuration",           95,  self._step_save_config),
                ("Done",                           100, None),
            ]

            for label, pct, fn in steps:
                self.set_status(f"Step: {label}…")
                self.log_write(f"\n{'─'*60}", "head")
                self.log_write(f"  {label}", "head")
                self.log_write(f"{'─'*60}", "head")
                self.set_progress(pct - 5, label)
                if fn:
                    fn(root, install_dir)
                self.set_progress(pct, label)
                time.sleep(0.2)

            self.set_status("✅  Installation complete!", C["accent"])
            self.log_write("\n✅  All steps completed successfully.", "ok")
            self.log_write(f"    Files are in: {install_dir}", "ok")
            self._on_install_done()

        except Exception as e:
            self.set_status(f"❌  Error: {e}", C["error"])
            self.log_write(f"\n❌  FATAL ERROR: {e}", "error")
            self.after(0, lambda: self.install_btn.config(state="normal", text="▶  INSTALL"))

    # ── INSTALL STEPS ─────────────────────────────────────────────────────────
    def _step_venv(self, root: Path, install_dir: Path):
        venv_path = install_dir / "venv"
        if venv_path.exists():
            self.log_write("  Virtual environment already exists — skipping.", "warn")
            return
        self.log_write(f"  Creating venv at: {venv_path}", "info")
        out, code = run_cmd(f'python -m venv "{venv_path}"')
        self.log_write(out or "  Done.", "ok" if code == 0 else "error")
        if code != 0:
            raise RuntimeError("Failed to create virtual environment.")

    def _step_pip(self, root: Path, install_dir: Path):
        venv_python = self._get_venv_python(install_dir)
        req = self.backend_dir / "requirements.txt"
        if not req.exists():
            self.log_write("  requirements.txt not found — skipping pip install.", "warn")
            return
        self.log_write("  Upgrading pip…", "info")
        out, _ = run_cmd(f'"{venv_python}" -m pip install --upgrade pip')
        self.log_write(out[-2000:] if len(out) > 2000 else out, "info")
        self.log_write(f"  Installing: {req}", "info")
        out, code = run_cmd(f'"{venv_python}" -m pip install -r "{req}"')
        self.log_write(out[-3000:] if len(out) > 3000 else out,
                       "ok" if code == 0 else "error")
        if code != 0:
            raise RuntimeError("pip install failed — check requirements.txt.")

    def _step_env(self, root: Path, install_dir: Path):
        env_path = self.backend_dir / ".env"
        secret = secrets.token_hex(32)
        content = (
            f"JWT_SECRET_KEY={secret}\n"
            f"CORS_ORIGINS=http://localhost:5173,http://localhost:8080\n"
            f"ENV=production\n"
            f"HOST=127.0.0.1\n"
            f"PORT=8000\n"
            f"OLLAMA_URL=http://localhost:11434\n"
            f"DEFAULT_MODEL={DEFAULT_MODEL}\n"
            f"INSTALL_DIR={install_dir}\n"
        )
        if env_path.exists():
            self.log_write("  .env already exists — backing up & regenerating.", "warn")
            shutil.copy(env_path, env_path.with_suffix(".env.bak"))
        env_path.write_text(content, encoding="utf-8")
        self.log_write(f"  .env written to: {env_path}", "ok")

    def _step_init(self, root: Path, install_dir: Path):
        for d in ["projects", "logs"]:
            p = install_dir / d
            p.mkdir(exist_ok=True)
            self.log_write(f"  Ensured directory: {p}", "info")
        self.log_write("  Project structure OK.", "ok")

    def _step_ollama(self, root: Path, install_dir: Path):
        out, code = run_cmd("ollama --version")
        if code == 0:
            self.log_write(f"  Ollama already installed: {out.strip()}", "ok")
            return

        tmp = install_dir / "OllamaSetup.exe"
        self.log_write(f"  Downloading Ollama installer to: {tmp}", "info")

        def reporthook(count, block_size, total_size):
            if total_size > 0:
                pct = min(int(count * block_size * 100 / total_size), 100)
                self.set_progress(60 + pct // 5, "Downloading Ollama")

        try:
            urllib.request.urlretrieve(OLLAMA_URL, tmp, reporthook)
        except Exception as e:
            self.log_write(f"  ⚠ Download failed: {e}", "warn")
            self.log_write("  Please install Ollama manually from https://ollama.com", "warn")
            return

        self.log_write(f"  Downloaded to: {tmp}", "ok")
        self.log_write("  Running Ollama installer (UAC prompt may appear)…", "warn")
        out, code = run_cmd(f'"{tmp}" /S')
        self.log_write(out or "  Installer launched.", "ok" if code == 0 else "warn")
        time.sleep(5)
        self.log_write("  Ollama install step complete.", "ok")

    def _step_pull_model(self, root: Path, install_dir: Path):
        out, code = run_cmd("ollama --version")
        if code != 0:
            self.log_write("  Ollama not on PATH — skipping model pull.", "warn")
            self.log_write(f"  Run manually:  ollama pull {DEFAULT_MODEL}", "warn")
            return
        self.log_write(f"  Pulling model: {DEFAULT_MODEL} (may take a few minutes)…", "info")
        out, code = run_cmd(f"ollama pull {DEFAULT_MODEL}")
        self.log_write(out[-3000:] if len(out) > 3000 else out,
                       "ok" if code == 0 else "warn")

    def _step_save_config(self, root: Path, install_dir: Path):
        config = {
            "app_name":      APP_NAME,
            "version":       APP_VERSION,
            "install_dir":   str(install_dir),
            "source_dir":    str(root),
            "backend_dir":   str(self.backend_dir),
            "frontend_dir":  str(self.frontend_dir),
            "backend_port":  8000,
            "frontend_port": 5173,
            "ollama_url":    "http://localhost:11434",
            "default_model": DEFAULT_MODEL,
            "venv_python":   str(self._get_venv_python(install_dir)),
        }
        cfg_path = install_dir / CONFIG_FILE
        cfg_path.write_text(json.dumps(config, indent=2), encoding="utf-8")
        self.log_write(f"  Config saved: {cfg_path}", "ok")

    # ── HELPERS ───────────────────────────────────────────────────────────────
    def _get_venv_python(self, install_dir: Path) -> Path:
        return install_dir / "venv" / "Scripts" / "python.exe"

    # ── POST INSTALL ──────────────────────────────────────────────────────────
    def _on_install_done(self):
        def _show():
            self.install_btn.config(state="disabled", text="✔  Installed")
            self.launch_btn.pack(side="left", padx=(8, 0), pady=10)
        self.after(0, _show)

    def _launch_control_panel(self):
        cp = Path(sys.executable).parent / "control_panel.exe"
        if not cp.exists():
            cp = Path(__file__).parent / "control_panel.py"
        if cp.exists():
            subprocess.Popen([str(cp)], shell=False)
            self.destroy()
        else:
            messagebox.showinfo("Launch Manually",
                                "Run control_panel.exe (or control_panel.py) from the same folder.")

    # ── EXIT ──────────────────────────────────────────────────────────────────
    def _on_exit(self):
        if self._installing:
            if not messagebox.askyesno("Abort?",
                                       "Installation is running.\nAre you sure you want to quit?"):
                return
        self.destroy()


# ─────────────────────────── ENTRY POINT ────────────────────────────────────
if __name__ == "__main__":
    app = InstallerApp()
    app.mainloop()
