#!/usr/bin/env python3
"""
Quick Test Script for ContractGuard Backend
"""

import requests
import json

def test_backend():
    """Test if backend is running and working"""
    BASE_URL = "http://127.0.0.1:5000"
    
    print("=" * 50)
    print("ContractGuard Backend Test")
    print("=" * 50)
    print()
    
    # Test 1: Health Check
    print("1. Testing health endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=5)
        if response.ok:
            data = response.json()
            print(f"   ✅ Server is online!")
            print(f"   Status: {data.get('status')}")
            print(f"   Mode: {data.get('mode')}")
            print(f"   Version: {data.get('version')}")
        else:
            print(f"   ❌ Server returned error: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("   ❌ Server is not running!")
        print("   Please start the server with: python app.py")
        return False
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False
    
    print()
    
    # Test 2: Analyze Sample Text
    print("2. Testing analysis endpoint...")
    sample_text = """
    Privacy Policy
    
    We collect and share your personal data with third parties for marketing purposes.
    We may sell your information to advertisers. You cannot opt out of data collection.
    We track your location and browsing activity across multiple websites.
    Your data may be stored indefinitely without your consent.
    """
    
    try:
        response = requests.post(
            f"{BASE_URL}/analyze",
            json={
                "content": sample_text,
                "deep_scan": False,
                "page_title": "Test Privacy Policy",
                "page_url": "http://test.com"
            },
            timeout=10
        )
        
        if response.ok:
            data = response.json()
            if data.get('success'):
                print("   ✅ Analysis successful!")
                risk = data.get('risk_assessment', {})
                print(f"   Risk Level: {risk.get('level', 'Unknown')}")
                print(f"   Privacy Score: {risk.get('privacy_score', 0)}/100")
                print(f"   Confidence: {risk.get('confidence', 0)}%")
                
                findings = data.get('findings', {})
                print(f"   Issues Found: {findings.get('total_issues', 0)}")
                print(f"   Critical: {findings.get('critical_issues', 0)}")
                print(f"   High: {findings.get('high_issues', 0)}")
                print(f"   Medium: {findings.get('medium_issues', 0)}")
            else:
                print(f"   ❌ Analysis failed: {data.get('error')}")
                return False
        else:
            print(f"   ❌ Server returned error: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return False
    
    print()
    print("=" * 50)
    print("✅ All tests passed! Backend is working correctly.")
    print("=" * 50)
    return True

if __name__ == "__main__":
    success = test_backend()
    if not success:
        print()
        print("💡 Tip: Make sure to start the backend server first:")
        print("   cd backend")
        print("   python app.py")
