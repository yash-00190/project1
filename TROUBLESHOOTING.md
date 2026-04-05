# Troubleshooting Guide - ContractGuard AI

## Common Issues and Solutions

---

## Issue 1: "The term '/usr/bin/env' is not recognized"

**Error Message:**
```
/usr/bin/env : The term '/usr/bin/env' is not recognized as the name of a cmdlet...
```

**Cause:** You're trying to run the Python file directly from Windows PowerShell/CMD without proper setup.

**Solution - Option 1 (Recommended): Use the Batch File**
1. Double-click `StartServer.bat` from the main folder
2. It will automatically set everything up

**Solution - Option 2: Use Python Launcher**
1. Double-click `start_server.py` from the main folder
2. It will guide you through setup

**Solution - Option 3: Manual Command Line**
```bash
# Navigate to backend folder
cd contractguard-ai\backend

# Create virtual environment (first time only)
python -m venv venv

# Activate it
venv\Scripts\activate

# Install packages (first time only)
pip install -r requirements.txt

# Train model (first time only)
python train_model.py

# Start server
python app_ml.py
```

---

## Issue 2: "Python not found"

**Error Message:**
```
'python' is not recognized as an internal or external command
```

**Solution:**

1. **Install Python:**
   - Download from: https://python.org/downloads/
   - Version 3.8 or higher required

2. **During Installation:**
   - ✅ CHECK "Add Python to PATH" (IMPORTANT!)
   - Click "Install Now"

3. **Verify Installation:**
   - Open new CMD/PowerShell
   - Type: `python --version`
   - Should show: `Python 3.x.x`

4. **If Still Not Working:**
   - Restart your computer
   - Try `python3` instead of `python`
   - Reinstall Python with PATH option checked

---

## Issue 3: "Module not found" or "ImportError"

**Error Message:**
```
ModuleNotFoundError: No module named 'flask'
ModuleNotFoundError: No module named 'sklearn'
```

**Solution:**

```bash
# Make sure you're in the backend folder
cd contractguard-ai\backend

# Install all required packages
pip install -r requirements.txt

# If that fails, install individually:
pip install flask
pip install flask-cors
pip install scikit-learn
pip install pandas
pip install numpy
```

**Alternative:**
```bash
# Use Python's module installer directly
python -m pip install -r requirements.txt
```

---

## Issue 4: "Model not found" when starting server

**Error Message:**
```
⚠️ ML model not found. Using pattern matching fallback.
```

**This is OK!** The server will still work, but you should train the model for better accuracy.

**Solution:**

**Option 1: Train via menu**
- Start `StartServer.bat`
- When asked "Train the model now?", choose Yes

**Option 2: Manual training**
```bash
cd contractguard-ai\backend
python train_model.py
```

**Training takes 30 seconds and creates:**
- `models/privacy_classifier.pkl`
- `models/vectorizer.pkl`
- `models/label_encoder.pkl`
- `models/metadata.json`

---

## Issue 5: Port 5000 already in use

**Error Message:**
```
Address already in use
OSError: [Errno 48] Address already in use
```

**Solution:**

**Windows:**
```bash
# Find what's using port 5000
netstat -ano | findstr :5000

# Kill that process (replace PID with the number you found)
taskkill /PID <PID> /F
```

**Mac/Linux:**
```bash
# Find and kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

**Alternative:** Change the port in `backend/app_ml.py`:
```python
# Line at the end of app_ml.py
app.run(host='127.0.0.1', port=5001, debug=True)  # Changed from 5000 to 5001
```

---

## Issue 6: Extension shows "AI Engine Offline"

**Possible Causes & Solutions:**

**1. Backend not running**
- Solution: Start the backend with `StartServer.bat`
- Check for "Running on http://127.0.0.1:5000" message

**2. Wrong port**
- Check backend is on port 5000
- Check extension is looking at 127.0.0.1:5000

**3. Firewall blocking**
- Allow Python through Windows Firewall
- Allow localhost connections

**4. Server crashed**
- Check the terminal for error messages
- Restart the server

**Verification:**
- Open browser: http://127.0.0.1:5000/health
- Should see: `{"status": "healthy"}`

---

## Issue 7: Chrome Extension not loading

**Solution:**

1. **Check Developer Mode:**
   - Go to `chrome://extensions/`
   - Toggle "Developer mode" ON (top right)

2. **Remove and Reload:**
   - Click "Remove" on ContractGuard
   - Click "Load unpacked"
   - Select `contractguard-ai` folder

3. **Check for errors:**
   - Look for red error messages
   - Click "Errors" button to see details

4. **Common fixes:**
   - Make sure all files are present
   - Check manifest.json is valid
   - Verify folder structure is correct

---

## Issue 8: "Permission denied" errors

**Windows:**
- Run CMD as Administrator
- Right-click → "Run as administrator"

**Mac/Linux:**
```bash
# Use sudo for installation
sudo pip install -r requirements.txt

# Or use user installation
pip install --user -r requirements.txt
```

---

## Issue 9: Training fails

**Error during training:**

**Solution 1: Check CSV file**
```bash
# Make sure training_data.csv exists
cd backend
dir training_data.csv  # Windows
ls training_data.csv   # Mac/Linux
```

**Solution 2: Install scikit-learn**
```bash
pip install scikit-learn pandas numpy
```

**Solution 3: Check Python version**
```bash
python --version
# Need 3.8 or higher
```

---

## Issue 10: Low accuracy after training

**If model shows < 80% accuracy:**

1. **Check training data:**
   - Should have 100+ examples
   - Balanced classes (equal safe/medium/unsafe)

2. **Retrain:**
   ```bash
   python train_model.py
   ```

3. **Add more data:**
   - Edit `training_data.csv`
   - Add more examples
   - Retrain

---

## Quick Diagnostics Checklist

Run through this checklist:

```
[ ] Python installed (python --version works)
[ ] In correct folder (contractguard-ai/backend/)
[ ] Packages installed (pip install -r requirements.txt)
[ ] Model trained (models/ folder exists)
[ ] Server running (see "Running on..." message)
[ ] http://127.0.0.1:5000/health works in browser
[ ] Extension loaded in Chrome
[ ] Extension shows green dot
```

---

## Getting Help

**If problems persist:**

1. **Check terminal output** - Look for specific error messages
2. **Check browser console** - Right-click extension → Inspect → Console
3. **Verify files** - Make sure all files are present
4. **Try test script:**
   ```bash
   cd backend
   python test_backend.py
   ```

---

## Alternative: Run Without Virtual Environment

If virtual environment causes issues:

```bash
cd contractguard-ai\backend

# Install globally
pip install flask flask-cors scikit-learn pandas numpy

# Train
python train_model.py

# Run
python app_ml.py
```

---

## Windows-Specific Issues

**PowerShell Execution Policy:**

If scripts won't run:
```powershell
# Run PowerShell as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Path Issues:**

If Python not found after installation:
1. Search "Environment Variables" in Windows
2. Edit PATH
3. Add: `C:\Users\<YourName>\AppData\Local\Programs\Python\Python3X`
4. Restart terminal

---

## Mac/Linux-Specific Issues

**Use python3 instead of python:**
```bash
python3 -m venv venv
source venv/bin/activate
python3 train_model.py
python3 app_ml.py
```

**Permission issues:**
```bash
chmod +x start_server.py
./start_server.py
```

---

## Still Having Issues?

**Best approach:**

1. Delete the `venv` folder if it exists
2. Use `StartServer.bat` (Windows) or `start_server.py` (any OS)
3. Let it install everything fresh
4. Train the model when prompted

**Minimal working command:**
```bash
cd contractguard-ai/backend
pip install flask flask-cors
python app.py  # Pattern matching mode (no ML)
```

This will at least get the basic version running!

---

*Last Updated: February 2026*
