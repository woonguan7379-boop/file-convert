@echo off
chcp 65001 >nul
echo.
echo   这会把小工具装进电脑的安全证书移除。以后要再用，小工具会重新问你安装。
echo   Windows 会问你要不要允许和删除，请按「是」。
echo.
pause
powershell -NoProfile -Command "Get-ChildItem Cert:\CurrentUser\Root,Cert:\CurrentUser\My | Where-Object { $_.Subject -like '*Titanium*' -or $_.FriendlyName -like '*Titanium*' } | Remove-Item"
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile','-Command','Get-ChildItem Cert:\LocalMachine\Root,Cert:\LocalMachine\My | Where-Object { $_.Subject -like ''*Titanium*'' -or $_.FriendlyName -like ''*Titanium*'' } | Remove-Item'"
echo   完成。
pause
