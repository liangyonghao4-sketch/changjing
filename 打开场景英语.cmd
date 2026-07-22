@echo off
chcp 65001 >nul
cd /d "%~dp0"
title AI English Learning Engine

if not exist "node_modules\vite\bin\vite.js" (
  echo 首次运行，正在安装项目依赖...
  call npm.cmd install
  if errorlevel 1 (
    echo 依赖安装失败，请检查 Node.js 和网络连接。
    pause
    exit /b 1
  )
)

call npm.cmd run start:mvp
if errorlevel 1 pause
