@echo off
chcp 65001 >nul
echo.
echo   正在关闭小工具，恢复电脑网络…
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-Command','Get-Process WssBarrage* -ErrorAction SilentlyContinue | Stop-Process -Force'"
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings" /v ProxyEnable /t REG_DWORD /d 0 /f >nul
echo   好了。如果还是不能上网，把浏览器关掉重开。
echo.
pause
