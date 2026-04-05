#!/usr/bin/env python3
"""
ContractGuard Backend API v3.0 - AI-Powered Edition
Real ML model for privacy policy analysis with "Safe to Login" determination
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import re
import json
import os
import pickle
from datetime import datetime
from typing import Dict, List, Any

app = Flask(__name__)
CORS(app)

# Configuration
CONFIG = {
    'version': '3.0',
    'model_loaded': False,
    'mode': 'AI Model + Pattern Matching'
}

# ML Model components
model = None
vectorizer = None
label_encoder = None
model_metadata = None

def load_ml_model():
    """Load the trained ML model"""
    global model, vectorizer, label_encoder, model_metadata, CONFIG
    
    model_dir = 'models'
    
    try:
        # Load vectorizer
        with open(os.path.join(model_dir, 'vectorizer.pkl'), 'rb') as f:
            vectorizer = pickle.load(f)
        
        # Load model
        with open(os.path.join(model_dir, 'privacy_classifier.pkl'), 'rb') as f:
            model = pickle.load(f)
        
        # Load label encoder
        with open(os.path.join(model_dir, 'label_encoder.pkl'), 'rb') as f:
            label_encoder = pickle.load(f)
        
        # Load metadata
        with open(os.path.join(model_dir, 'metadata.json'), 'r') as f:
            model_metadata = json.load(f)
        
        CONFIG['model_loaded'] = True
        CONFIG['mode'] = f"AI Model ({model_metadata.get('model_name', 'Unknown')})"
        
        print("✅ ML Model loaded successfully!")
        print(f"   Model: {model_metadata.get('model_name')}")
        print(f"   Accuracy: {model_metadata.get('accuracy', 0) * 100:.2f}%")
        print(f"   Trained: {model_metadata.get('trained_at')}")
        
        return True
        
    except FileNotFoundError:
        print("⚠️  ML model not found. Using pattern matching fallback.")
        print("   Run 'python train_model.py' to train the model.")
        CONFIG['mode'] = 'Pattern Matching (Fallback)'
        return False
    except Exception as e:
        print(f"⚠️  Error loading model: {e}")
        CONFIG['mode'] = 'Pattern Matching (Fallback)'
        return False

# Risk detection patterns (fallback)
RISK_PATTERNS = {
    'critical': [
        r'sell.*your.*data',
        r'monetize.*information',
        r'share.*with.*third.*parties.*without.*consent',
        r'cannot\s+opt\s+out',
        r'mandatory.*consent',
        r'indefinite.*retention',
        r'no.*way.*to.*delete',
        r'track.*across.*websites',
        r'share.*with.*advertisers',
        r'irrevocable.*access',
        r'grant.*us.*rights.*to',
        r'waive.*class.*action',
        r'forced.*arbitration',
        r'no.*warrant.*require',
        r'sell.*personal.*information',
        r'share.*with.*government.*without.*consent',
        r'permanent.*data.*retention',
        r'circumvent.*do.*not.*track',
        r'keystroke.*logging',
        r'screen.*capture.*without.*consent'
    ],
    'high': [
        r'biometric.*data',
        r'financial.*information',
        r'health.*data',
        r'location.*tracking',
        r'behavioral.*profiling',
        r'children.*data',
        r'payment.*information',
        r'bank.*account',
        r'credit.*card',
        r'social.*security',
        r'voice.*recording',
        r'facial.*recognition',
        r'genetic.*information',
        r'medical.*records',
        r'psychological.*profiling',
        r'credit.*score.*sharing',
        r'background.*check.*without.*consent'
    ],
    'medium': [
        r'cookies.*tracking',
        r'analytics.*data',
        r'marketing.*purposes',
        r'third.*party.*cookies',
        r'device.*information',
        r'ip.*address',
        r'browser.*fingerprint',
        r'usage.*patterns',
        r'advertising.*partners',
        r'personalized.*ads',
        r'interest.*based.*advertising',
        r'cross.*device.*tracking',
        r'social.*media.*integration',
        r'third.*party.*analytics'
    ],
    'positive': [
        r'encryption',
        r'you.*can.*delete',
        r'opt.*out',
        r'user.*control',
        r'gdpr.*compliant',
        r'ccpa.*compliant',
        r'data.*protection',
        r'privacy.*by.*design',
        r'zero.*knowledge',
        r'end.*to.*end.*encrypted',
        r'soc.*2.*certified',
        r'iso.*27001',
        r'hipaa.*compliant',
        r'pci.*dss',
        r'data.*minimization',
        r'transparent',
        r'user.*rights',
        r'data.*subject.*rights',
        r'privacy.*shield',
        r'client.*confidentiality',
        r'professional.*confidentiality',
        r'fiduciary'
    ]
}

# Compliance frameworks
COMPLIANCE_KEYWORDS = {
    'GDPR': ['gdpr', 'general data protection regulation', 'data subject rights', 'right to erasure', 'data portability'],
    'CCPA': ['ccpa', 'california consumer privacy act', 'do not sell', 'california privacy'],
    'HIPAA': ['hipaa', 'health insurance portability', 'protected health information', 'phi'],
    'PCI-DSS': ['pci dss', 'pci-dss', 'payment card industry', 'cardholder data'],
    'SOC2': ['soc 2', 'soc2', 'soc 2 type ii', 'service organization control'],
    'ISO27001': ['iso 27001', 'iso27001', 'information security management'],
    'GLBA': ['glba', 'gramm-leach-bliley', 'financial privacy'],
    'FERPA': ['ferpa', 'family educational rights', 'student privacy'],
    'COPPA': ['coppa', 'children\'s online privacy', 'parental consent'],
    'Privacy Shield': ['privacy shield', 'eu-us privacy'],
    'PIPEDA': ['pipeda', 'personal information protection', 'canadian privacy'],
    'UK-GDPR': ['uk gdpr', 'data protection act 2018', 'ico'],
    'LGPD': ['lgpd', 'brazilian privacy', 'lei geral de proteção de dados']
}

def analyze_with_ml(content: str) -> Dict[str, Any]:
    """Analyze content using ML model"""
    if not CONFIG['model_loaded'] or model is None:
        return None
    
    try:
        # Vectorize input
        X = vectorizer.transform([content])
        
        # Predict
        pred_encoded = model.predict(X)[0]
        pred_proba = model.predict_proba(X)[0]
        pred_label = label_encoder.inverse_transform([pred_encoded])[0]
        
        # Get confidence
        confidence = max(pred_proba) * 100
        
        # Calculate risk score (0-100, higher is better)
        if pred_label == 'safe':
            risk_score = 70 + (confidence * 0.3)  # 70-100
            risk_level = "Low Risk"
            safe_to_login = "yes"
        elif pred_label == 'medium':
            risk_score = 40 + (confidence * 0.3)  # 40-70
            risk_level = "Medium Risk"
            safe_to_login = "use_caution"
        else:  # unsafe
            risk_score = max(0, 40 - (confidence * 0.4))  # 0-40
            risk_level = "High Risk"
            safe_to_login = "no"
        
        return {
            'risk_level': risk_level,
            'privacy_score': int(risk_score),
            'confidence': int(confidence),
            'safe_to_login': safe_to_login,
            'prediction': pred_label,
            'probabilities': {
                cls: float(prob * 100) 
                for cls, prob in zip(label_encoder.classes_, pred_proba)
            }
        }
        
    except Exception as e:
        print(f"ML prediction error: {e}")
        return None

def analyze_with_patterns(content: str) -> Dict[str, Any]:
    """Fallback pattern-based analysis"""
    content_lower = content.lower()
    
    findings = {
        'critical_issues': [],
        'high_issues': [],
        'medium_issues': [],
        'positive_findings': []
    }
    
    # Pattern matching
    for severity, patterns in RISK_PATTERNS.items():
        for pattern in patterns:
            matches = re.finditer(pattern, content_lower, re.IGNORECASE)
            for match in matches:
                start = max(0, match.start() - 50)
                end = min(len(content), match.end() + 50)
                context = content[start:end].strip()
                
                finding = {
                    'text': context,
                    'keyword': match.group(),
                    'severity': severity
                }
                
                if severity == 'critical':
                    findings['critical_issues'].append(finding)
                elif severity == 'high':
                    findings['high_issues'].append(finding)
                elif severity == 'medium':
                    findings['medium_issues'].append(finding)
                elif severity == 'positive':
                    findings['positive_findings'].append(finding)
    
    # Calculate score
    critical_count = len(findings['critical_issues'])
    high_count = len(findings['high_issues'])
    medium_count = len(findings['medium_issues'])
    positive_count = len(findings['positive_findings'])
    
    base_score = 80
    score = base_score
    score -= (critical_count * 20)
    score -= (high_count * 10)
    score -= (medium_count * 5)
    score += (positive_count * 5)
    score = max(0, min(100, score))
    
    # Determine risk and safety
    if score >= 70:
        risk_level = "Low Risk"
        safe_to_login = "yes"
    elif score >= 40:
        risk_level = "Medium Risk"
        safe_to_login = "use_caution"
    else:
        risk_level = "High Risk"
        safe_to_login = "no"
    
    confidence = min(95, 60 + (critical_count + high_count + medium_count + positive_count) * 3)
    
    return {
        'risk_level': risk_level,
        'privacy_score': score,
        'confidence': confidence,
        'safe_to_login': safe_to_login,
        'findings': findings,
        'critical_count': critical_count,
        'high_count': high_count,
        'medium_count': medium_count,
        'positive_count': positive_count
    }

def check_compliance(content: str) -> Dict[str, Any]:
    """Check for compliance framework mentions"""
    content_lower = content.lower()
    mentioned_frameworks = []
    
    for framework, keywords in COMPLIANCE_KEYWORDS.items():
        for keyword in keywords:
            if keyword in content_lower:
                mentioned_frameworks.append(framework)
                break
    
    return {
        'mentioned_frameworks': mentioned_frameworks,
        'gdpr_compliant': 'GDPR' in mentioned_frameworks or 'UK-GDPR' in mentioned_frameworks,
        'ccpa_compliant': 'CCPA' in mentioned_frameworks,
        'hipaa_compliant': 'HIPAA' in mentioned_frameworks,
        'pci_compliant': 'PCI-DSS' in mentioned_frameworks,
        'soc2_certified': 'SOC2' in mentioned_frameworks,
        'iso27001_certified': 'ISO27001' in mentioned_frameworks,
        'frameworks_count': len(mentioned_frameworks)
    }

def generate_recommendations(risk_level: str, safe_to_login: str, findings: Dict = None) -> List[str]:
    """Generate recommendations based on analysis"""
    recommendations = []
    
    if safe_to_login == "no":
        recommendations.append("🚨 HIGH RISK: We recommend NOT creating an account on this website.")
        recommendations.append("⚠️ This service has serious privacy concerns that could compromise your data.")
        recommendations.append("🔍 Consider using alternative services with better privacy practices.")
        recommendations.append("📧 If you must use this service, use a temporary email and minimal personal information.")
    
    elif safe_to_login == "use_caution":
        recommendations.append("⚠️ MODERATE RISK: Exercise caution when creating an account.")
        recommendations.append("🔒 Use strong, unique passwords and enable two-factor authentication if available.")
        recommendations.append("📋 Review what data they collect and consider opting out where possible.")
        recommendations.append("🔍 Read the full privacy policy before providing sensitive information.")
    
    else:  # yes
        recommendations.append("✅ SAFE: This website appears to have good privacy practices.")
        recommendations.append("🛡️ Standard security precautions still apply - use strong passwords.")
        recommendations.append("👍 This service respects user privacy and data protection.")
    
    # Add specific findings-based recommendations
    if findings:
        critical_count = findings.get('critical_count', 0)
        high_count = findings.get('high_count', 0)
        positive_count = findings.get('positive_count', 0)
        
        if critical_count > 0:
            recommendations.append(f"🔴 Found {critical_count} critical privacy issue(s).")
        if high_count > 0:
            recommendations.append(f"🟠 Found {high_count} high-severity issue(s).")
        if positive_count > 0:
            recommendations.append(f"✨ Found {positive_count} positive privacy practice(s).")
    
    return recommendations

def create_detailed_findings(result: Dict, findings: Dict = None) -> List[Dict]:
    """Create detailed findings list"""
    detailed = []
    
    if findings:
        # Critical issues
        for issue in findings.get('critical_issues', [])[:5]:
            detailed.append({
                'severity': 'Critical',
                'description': f"Critical privacy concern: {issue['keyword']}",
                'context': issue['text'][:100]
            })
        
        # High issues
        for issue in findings.get('high_issues', [])[:5]:
            detailed.append({
                'severity': 'High',
                'description': f"High risk data collection: {issue['keyword']}",
                'context': issue['text'][:100]
            })
        
        # Medium issues
        for issue in findings.get('medium_issues', [])[:5]:
            detailed.append({
                'severity': 'Medium',
                'description': f"Tracking concern: {issue['keyword']}",
                'context': issue['text'][:100]
            })
    
    return detailed

# API Routes

@app.route('/')
def index():
    """API status"""
    return jsonify({
        'service': 'ContractGuard AI API',
        'version': CONFIG['version'],
        'status': 'running',
        'mode': CONFIG['mode'],
        'ml_model_loaded': CONFIG['model_loaded']
    })

@app.route('/health')
def health():
    """Health check"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': CONFIG['model_loaded'],
        'mode': CONFIG['mode'],
        'version': CONFIG['version'],
        'timestamp': datetime.now().isoformat()
    })

@app.route('/analyze', methods=['POST'])
def analyze():
    """Analyze privacy policy content"""
    try:
        data = request.get_json()
        
        if not data or 'content' not in data:
            return jsonify({
                'success': False,
                'error': 'No content provided'
            }), 400
        
        content = data.get('content', '')
        deep_scan = data.get('deep_scan', False)
        page_title = data.get('page_title', 'Unknown Page')
        page_url = data.get('page_url', '')
        
        # Minimum content check
        if len(content.strip()) < 50:
            return jsonify({
                'success': False,
                'error': 'Content too short for analysis (minimum 50 characters)'
            }), 400
        
        # Try ML model first
        ml_result = analyze_with_ml(content)
        
        # Check compliance frameworks
        compliance = check_compliance(content)
        
        if ml_result:
            # ML model available
            pattern_result = analyze_with_patterns(content)
            
            result = {
                'risk_assessment': {
                    'level': ml_result['risk_level'],
                    'confidence': ml_result['confidence'],
                    'privacy_score': ml_result['privacy_score'],
                    'safe_to_login': ml_result['safe_to_login'],
                    'risk_factors': pattern_result.get('critical_count', 0) + pattern_result.get('high_count', 0)
                },
                'ml_analysis': {
                    'prediction': ml_result['prediction'],
                    'probabilities': ml_result['probabilities']
                },
                'findings': {
                    'total_issues': pattern_result.get('critical_count', 0) + 
                                  pattern_result.get('high_count', 0) + 
                                  pattern_result.get('medium_count', 0),
                    'critical_issues': pattern_result.get('critical_count', 0),
                    'high_issues': pattern_result.get('high_count', 0),
                    'medium_issues': pattern_result.get('medium_count', 0),
                    'positive_findings': pattern_result.get('positive_count', 0),
                    'detailed_findings': create_detailed_findings(ml_result, pattern_result.get('findings')),
                    'concerning_clauses': [f['text'][:150] for f in pattern_result.get('findings', {}).get('critical_issues', [])[:5]]
                },
                'compliance': compliance,
                'recommendations': generate_recommendations(
                    ml_result['risk_level'], 
                    ml_result['safe_to_login'],
                    pattern_result
                ),
                'analysis_details': {
                    'mode': CONFIG['mode'],
                    'deep_scan': deep_scan,
                    'content_length': len(content),
                    'timestamp': datetime.now().isoformat(),
                    'model_used': model_metadata.get('model_name') if model_metadata else 'Pattern Matching'
                }
            }
        else:
            # Fallback to pattern matching
            pattern_result = analyze_with_patterns(content)
            
            result = {
                'risk_assessment': {
                    'level': pattern_result['risk_level'],
                    'confidence': pattern_result['confidence'],
                    'privacy_score': pattern_result['privacy_score'],
                    'safe_to_login': pattern_result['safe_to_login'],
                    'risk_factors': pattern_result['critical_count'] + pattern_result['high_count']
                },
                'findings': {
                    'total_issues': pattern_result['critical_count'] + 
                                  pattern_result['high_count'] + 
                                  pattern_result['medium_count'],
                    'critical_issues': pattern_result['critical_count'],
                    'high_issues': pattern_result['high_count'],
                    'medium_issues': pattern_result['medium_count'],
                    'positive_findings': pattern_result['positive_count'],
                    'detailed_findings': create_detailed_findings(pattern_result, pattern_result['findings']),
                    'concerning_clauses': [f['text'][:150] for f in pattern_result['findings']['critical_issues'][:5]]
                },
                'compliance': compliance,
                'recommendations': generate_recommendations(
                    pattern_result['risk_level'],
                    pattern_result['safe_to_login'],
                    pattern_result
                ),
                'analysis_details': {
                    'mode': 'Pattern Matching (Fallback)',
                    'deep_scan': deep_scan,
                    'content_length': len(content),
                    'timestamp': datetime.now().isoformat()
                }
            }
        
        # Add metadata
        result['metadata'] = {
            'page_title': page_title,
            'page_url': page_url,
            'analyzed_at': datetime.now().isoformat(),
            'content_length': len(content)
        }
        
        return jsonify({
            'success': True,
            **result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/model/info')
def model_info():
    """Get information about the loaded model"""
    if CONFIG['model_loaded'] and model_metadata:
        return jsonify({
            'loaded': True,
            'metadata': model_metadata,
            'mode': CONFIG['mode']
        })
    else:
        return jsonify({
            'loaded': False,
            'message': 'ML model not loaded. Using pattern matching fallback.',
            'mode': CONFIG['mode']
        })

if __name__ == '__main__':
    print("=" * 60)
    print("ContractGuard AI API Server v3.0")
    print("AI-Powered Privacy Protection with Safe Login Detection")
    print("=" * 60)
    
    # Try to load ML model
    load_ml_model()
    
    print(f"\nMode: {CONFIG['mode']}")
    print("Server: http://127.0.0.1:5000")
    print("=" * 60)
    print("\n🚀 Server starting...\n")
    
    app.run(host='127.0.0.1', port=5000, debug=True)
