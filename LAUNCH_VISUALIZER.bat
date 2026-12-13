@echo off
title FERRO // TELEMETRY - Industrial Beat Visualizer
cd /d "%~dp0"
echo Starting FERRO // TELEMETRY Visualizer...
start "" "http://127.0.0.1:4173"
node server.js
pause
