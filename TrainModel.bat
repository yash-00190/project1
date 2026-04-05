@echo off
echo ==========================================
echo ContractGuard AI Model Trainer
echo ==========================================
echo.

cd /d "%~dp0"

if not exist "training_data.csv" (
    echo [ERROR] training_data.csv not found!
    pause
    exit /b 1
)

echo Checking Python...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found!
    pause
    exit /b 1
)

echo.
echo Installing packages...
pip install scikit-learn pandas numpy --quiet

echo.
echo ==========================================
echo Training AI Model...
echo This will take about 30 seconds
echo ==========================================
echo.

python train_model.py

if %errorlevel% equ 0 (
    echo.
    echo ==========================================
    echo SUCCESS! Model trained!
    echo ==========================================
    echo.
    echo Next step: Run "python app_ml.py"
    echo.
) else (
    echo.
    echo [ERROR] Training failed!
    echo.
)

pause
