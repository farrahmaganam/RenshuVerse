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

node -e "const p=process.versions.node.split('.').map(Number); if (!(p[0]===20&&p[1]>=19 || p[0]===22&&p[1]>=12 || p[0]>=24)) process.exit(1)"
if errorlevel 1 (
    echo ERROR: Node.js 20.19 or newer is required. Node.js 22.12 or newer is recommended.
    echo Install the Node.js LTS release, reopen the terminal, and run setup.bat again.
    exit /b 1
)

for /f "tokens=1 delims=." %%v in ('npm.cmd --version 2^>nul') do set "NPM_MAJOR=%%v"
if not defined NPM_MAJOR (
    echo ERROR: npm 9 or newer is required. Upgrade npm with: npm install -g npm
    echo Reopen the terminal and run setup.bat again.
    exit /b 1
)
if %NPM_MAJOR% LSS 9 (
    echo ERROR: npm 9 or newer is required. Upgrade npm with: npm install -g npm
    echo Reopen the terminal and run setup.bat again.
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
