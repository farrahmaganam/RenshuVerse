@echo off
setlocal

echo Starting RenshuVerse...

start "RenshuVerse Backend" cmd /k "backend\venv\Scripts\activate.bat && cd backend && uvicorn main:app --reload --host 127.0.0.1 --port 8000"
start "RenshuVerse Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Backend:  http://127.0.0.1:8000
echo API docs: http://127.0.0.1:8000/docs
echo Frontend: http://localhost:5173
endlocal
