@echo off
echo ==========================================
echo ContractGuard AI Server
echo ==========================================
echo.

REM Get the directory where this script is located
cd /d "%~dp0"

REM Check if we're in the right directory
if not exist "backend\app_ml.py" (
    echo [ERROR] Cannot find backend folder!
    echo Please run this script from the contractguard-ai folder
    pause
    exit /b 1
)

REM Navigate to backend
cd backend

REM Check Python installation
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found!
    echo Please install Python 3.8 or higher from python.org
    pause
    exit /b 1
)

echo Checking Python installation...
python --version

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    echo.
    echo Creating virtual environment...
    python -m venv venv
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to create virtual environment
        pause
        exit /b 1
    )
    echo Virtual environment created!
)

REM Activate virtual environment
echo.
echo Activating virtual environment...
call venv\Scripts\activate.bat

if %errorlevel% neq 0 (
    echo [ERROR] Failed to activate virtual environment
    pause
    exit /b 1
)

REM Install/update dependencies
echo.
echo Installing dependencies...
python -m pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet

if %errorlevel% neq 0 (
    echo [WARNING] Some packages may have failed to install
    echo Trying essential packages only...
    pip install flask flask-cors scikit-learn pandas numpy
)

REM Check if model exists
if not exist "models\privacy_classifier.pkl" (
    echo.
    echo ==========================================
    echo WARNING: AI Model Not Found!
    echo ==========================================
    echo.
    echo The AI model hasn't been trained yet.
    echo.
    choice /C YN /M "Do you want to train the model now (takes 30 seconds)"
    
    if errorlevel 2 (
        echo.
        echo Starting in Pattern Matching mode...
        echo To train the model later, run: python train_model.py
        timeout /t 3 >nul
    ) else (
        echo.
        echo Training AI model...
        python train_model.py
        
        if %errorlevel% neq 0 (
            echo [ERROR] Training failed! Starting in Pattern Matching mode...
            timeout /t 3 >nul
        ) else (
            echo.
            echo ✓ Training complete!
            timeout /t 2 >nul
        )
    )
)

REM Start the server
echo.
echo ==========================================
echo Starting ContractGuard AI Server
echo ==========================================
echo.
echo Server URL: http://127.0.0.1:5000
echo.
echo Keep this window open while using the extension
echo Press Ctrl+C to stop the server
echo.
echo ==========================================
echo.

python app_ml.py

REM If the server stops
echo.
echo ==========================================
echo Server stopped
echo ==========================================
pause
