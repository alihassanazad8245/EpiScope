@echo off
setlocal
cd /d "%~dp0"
set "PY=python"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
echo Open the local URL printed below. Press Ctrl+C to stop EpiScope.
"%PY%" -B -m streamlit run app.py --server.address 127.0.0.1 --server.port 8502 --server.headless false
if errorlevel 1 (
  echo Check the README for setup instructions or open the running app.
  pause
)
endlocal
