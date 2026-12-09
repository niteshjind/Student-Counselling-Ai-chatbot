@echo off
setlocal EnableExtensions
cd /d "%~dp0"

title CRSU Student Counselling AI - Launcher
echo ============================================================
echo   CRSU Student Counselling AI Chatbot - Project Launcher
echo ============================================================
echo.

REM --- 1. Pre-flight checks ---
if not exist ".venv\Scripts\python.exe" (
    echo [ERROR] Python virtual environment not found at .venv\Scripts\python.exe
    echo Please create it first: python -m venv .venv ^&^& pip install -r requirements.txt
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist "frontend\node_modules" (
    echo [INFO] Installing frontend dependencies...
    call npm --prefix frontend install
    if errorlevel 1 (
        echo [ERROR] Failed to install frontend dependencies.
        pause
        exit /b 1
    )
)

REM --- 2. Start Ollama Server on port 11434 ---
netstat -ano | findstr ":11434 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    where ollama >nul 2>&1
    if errorlevel 1 (
        echo [WARNING] Ollama not found in PATH. LLM responses may fail.
    ) else (
        echo [1/3] Starting Ollama server on port 11434...
        start "CRSU AI - Ollama Server" cmd /k "ollama serve"
        timeout /t 3 /nobreak >nul
    )
) else (
    echo [1/3] Ollama server is already running on port 11434.
)

REM --- 3. Start FastAPI Backend on port 8000 ---
netstat -ano | findstr ":8000 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [2/3] Starting FastAPI backend on http://127.0.0.1:8000 ...
    set "PYTHONUTF8=1"
    set "PYTHONIOENCODING=utf-8"
    start "CRSU AI - FastAPI Backend" /D "%~dp0" cmd /k "chcp 65001 >nul && .venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload"
) else (
    echo [2/3] Backend server is already running on port 8000.
)

REM --- 4. Start React + Vite Frontend on port 5173 ---
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [3/3] Starting React frontend on http://localhost:5173 ...
    start "CRSU AI - React Frontend" /D "%~dp0frontend" cmd /k "npm run dev"
) else (
    echo [3/3] Frontend server is already running on port 5173.
)

echo.
echo Waiting for servers to initialize...
timeout /t 4 /nobreak >nul

echo Opening http://localhost:5173 in your default browser...
start "" "http://localhost:5173"

echo.
echo ============================================================
echo   All services launched!
echo   - Ollama LLM : http://127.0.0.1:11434
echo   - Backend API: http://127.0.0.1:8000
echo   - Frontend UI: http://localhost:5173
echo.
echo   Close the individual service windows to stop them.
echo ============================================================
pause
