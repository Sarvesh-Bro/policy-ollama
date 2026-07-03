@echo off
:: ============================================================
:: Policy Ollama — EXE Builder Script
:: Run this from the installer folder on Windows
:: Requires: pip install pyinstaller
:: ============================================================

setlocal EnableDelayedExpansion
title Policy Ollama — Build EXEs

echo.
echo =====================================================
echo   Policy Ollama — EXE Builder
echo =====================================================
echo.

:: ── STEP 1: Ask where to save the built EXEs ─────────────
:ask_output_dir
echo Where do you want the built EXE files to be saved?
echo (Press ENTER to use the default: .\dist)
echo.
set "OUTPUT_DIR="
set /p "OUTPUT_DIR=  Paste or type the full path (or leave blank for .\dist): "

:: Use default if blank
if "!OUTPUT_DIR!"=="" (
    set "OUTPUT_DIR=%~dp0dist"
    echo.
    echo   [INFO] Using default output folder: !OUTPUT_DIR!
) else (
    echo.
    echo   [INFO] Output folder set to: !OUTPUT_DIR!
)

:: Strip trailing backslash if present (avoids issues)
if "!OUTPUT_DIR:~-1!"=="\" set "OUTPUT_DIR=!OUTPUT_DIR:~0,-1!"

:: Confirm with user
echo.
echo   Built EXEs will be placed in:
echo     !OUTPUT_DIR!
echo.
set /p "CONFIRM=  Confirm? (Y/N): "
if /i "!CONFIRM!" neq "Y" (
    echo.
    echo   Restarting path selection...
    echo.
    goto ask_output_dir
)

:: Create output folder if it doesn't exist
if not exist "!OUTPUT_DIR!" (
    echo.
    echo   [INFO] Creating folder: !OUTPUT_DIR!
    mkdir "!OUTPUT_DIR!" 2>nul
    if errorlevel 1 (
        echo   [ERROR] Could not create folder: !OUTPUT_DIR!
        echo           Check that the path is valid and you have write permission.
        pause
        exit /b 1
    )
    echo   [OK]   Folder created.
)

echo.
echo =====================================================
echo   Starting build...
echo =====================================================
echo.

:: ── STEP 2: Check Python ─────────────────────────────────
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found on PATH.
    echo         Install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

:: ── STEP 3: Check/install PyInstaller ────────────────────
python -c "import PyInstaller" >nul 2>&1
if errorlevel 1 (
    echo [INFO] Installing PyInstaller...
    pip install pyinstaller
)

:: ── STEP 4: Build setup.exe ──────────────────────────────
echo.
echo [1/2] Building setup.exe (Installer)...
echo.

pyinstaller ^
    --onefile ^
    --noconsole ^
    --name "setup" ^
    --distpath "!OUTPUT_DIR!" ^
    --add-data "policy_ollama.json;." ^
    --hidden-import tkinter ^
    --hidden-import tkinter.ttk ^
    --hidden-import tkinter.scrolledtext ^
    --hidden-import tkinter.filedialog ^
    --hidden-import tkinter.messagebox ^
    installer_gui.py

if errorlevel 1 (
    echo [ERROR] Failed to build setup.exe
    pause
    exit /b 1
)

echo.
echo [OK] setup.exe built successfully.

:: ── STEP 5: Build control_panel.exe ──────────────────────
echo.
echo [2/2] Building control_panel.exe (Launcher)...
echo.

pyinstaller ^
    --onefile ^
    --noconsole ^
    --name "control_panel" ^
    --distpath "!OUTPUT_DIR!" ^
    --add-data "policy_ollama.json;." ^
    --hidden-import tkinter ^
    --hidden-import tkinter.ttk ^
    --hidden-import tkinter.scrolledtext ^
    --hidden-import tkinter.messagebox ^
    control_panel.py

if errorlevel 1 (
    echo [ERROR] Failed to build control_panel.exe
    pause
    exit /b 1
)

echo.
echo =====================================================
echo   Build Complete!
echo.
echo   Output folder : !OUTPUT_DIR!
echo     - setup.exe
echo     - control_panel.exe
echo.
echo   Copy both EXE files to your project root folder
echo   alongside policy_ollama.json before distributing.
echo =====================================================
echo.

:: ── STEP 6: Show the output path for easy copy ───────────
echo   Full path to copy:
echo   !OUTPUT_DIR!
echo.

:: Optional: open the output folder in Explorer
set /p "OPEN=  Open output folder in Explorer? (Y/N): "
if /i "!OPEN!"=="Y" explorer "!OUTPUT_DIR!"

echo.
pause
