@echo off
setlocal

echo RenshuVerse setup
echo =================

python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python was not found. Install Python 3.10 or newer and enable "Add Python to PATH".
    exit /b 1
)

node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js was not found. Install the LTS version of Node.js.
    exit /b 1
)

echo.
echo Setting up the Python backend...
if not exist "backend\venv" (
    python -m venv backend\venv
)
call backend\venv\Scripts\activate.bat
python -m pip install --upgrade pip
python -m pip install -r backend\requirements.txt
call backend\venv\Scripts\deactivate.bat

echo.
echo Setting up the React frontend...
cd frontend
call npm ci --no-audit --no-fund
if errorlevel 1 (
    echo ERROR: Frontend dependencies could not be installed.
    cd ..
    exit /b 1
)
cd ..

echo.
echo Setup complete.
echo Run "start.bat" to start both servers.
endlocal
