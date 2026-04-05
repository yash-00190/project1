#!/usr/bin/env python3
"""
Simple launcher for ContractGuard AI
Double-click this file to start the server
"""

import os
import sys
import subprocess

def main():
    print("=" * 60)
    print("ContractGuard AI - Simple Launcher")
    print("=" * 60)
    print()
    
    # Get the directory of this script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(script_dir, 'backend')
    
    # Check if backend exists
    if not os.path.exists(backend_dir):
        print("[ERROR] Backend folder not found!")
        input("Press Enter to exit...")
        sys.exit(1)
    
    # Change to backend directory
    os.chdir(backend_dir)
    
    # Check if packages are installed
    print("Checking dependencies...")
    try:
        import flask
        import flask_cors
        import sklearn
        import pandas
        import numpy
        print("✓ All packages installed!")
    except ImportError as e:
        print(f"\n[WARNING] Missing package: {e}")
        print("\nInstalling packages...")
        subprocess.run([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
    
    print()
    
    # Check if model exists
    model_path = os.path.join(backend_dir, 'models', 'privacy_classifier.pkl')
    if not os.path.exists(model_path):
        print("=" * 60)
        print("AI Model Not Found!")
        print("=" * 60)
        print()
        print("The AI model needs to be trained first.")
        print("This will take about 30 seconds.")
        print()
        
        choice = input("Train the model now? (y/n): ").lower()
        
        if choice == 'y':
            print("\nTraining AI model...")
            subprocess.run([sys.executable, "train_model.py"])
        else:
            print("\nStarting in Pattern Matching mode...")
            print("(You can train the model later by running train_model.py)")
    
    print()
    print("=" * 60)
    print("Starting ContractGuard AI Server")
    print("=" * 60)
    print()
    print("Server will run on: http://127.0.0.1:5000")
    print()
    print("Keep this window open while using the extension.")
    print("Press Ctrl+C to stop the server.")
    print()
    print("=" * 60)
    print()
    
    # Start the server
    try:
        subprocess.run([sys.executable, "app_ml.py"])
    except KeyboardInterrupt:
        print("\n\nServer stopped by user.")
    except Exception as e:
        print(f"\n\n[ERROR] Server failed to start: {e}")
    
    print()
    input("Press Enter to exit...")

if __name__ == "__main__":
    main()
