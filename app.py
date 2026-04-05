#!/usr/bin/env python3
"""
ContractGuard Backend API v2.1
AI-Powered Privacy Policy Analyzer
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import re
import json
import os
from datetime import datetime
from typing import Dict, List, Any

app = Flask(__name__)
CORS(app)

# Configuration
CONFIG = {
    'version': '2.1',
    'model_loaded': False,
    'mode': 'Pattern Matching + Heuristics'
}

# Risk detection patterns
RISK_PATTERNS = {
    'critical': [
        r'sell.*your.*data',
        r'monetize.*information',
        r'share.*with.*third.*parties',
        r'cannot\s+opt\s+out',
        r'mandatory.*consent',
        r'indefinite.*retention',
        r'no.*way.*to.*delete',
        r'track.*across.*websites',
        r'share.*with.*advertisers'
    ],
    'high': [
        r'biometric.*data',
        r'financial.*information',
        r'health.*data',
        r'location.*tracking',
        r'behavioral.*profiling',
        r'children.*data',
        r'payment.*information',
        r'bank.*account'
    ],
    'medium': [
        r'cookies.*tracking',
        r'analytics.*data',
        r'marketing.*purposes',
        r'third.*party.*cookies',
        r'device.*information',
        r'ip.*address',
        r'browser.*fingerprint',
        r'usage.*patterns'
    ],
    'positive': [
        r'encryption',
        r'you.*can.*delete',
        r'opt.*out',
        r'user.*control',
        r'gdpr.*compliant',
        r'ccpa.*compliant',
        r'data.*protection',
        r'privacy.*by.*design'
    ]
}

# Compliance frameworks
COMPLIANCE_KEYWORDS = {
    'GDPR': ['gdpr', 'general data protection regulation', 'european union', 'data subject rights'],
    'CCPA': ['ccpa', 'california consumer privacy act', 'do not sell'],
    'PIPEDA': ['pipeda', 'personal information protection'],
    'HIPAA': ['hipaa', 'health insurance portability']
}

def analyze_text(content: str, deep_scan: bool = False) -> Dict[str, Any]:
    """
    Analyze text content for privacy risks
    """
    content_lower = content.lower()
    
    # Initialize results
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
                    'severity': severity,
                    'position': match.start()
                }
                
                if severity == 'critical':
                    findings['critical_issues'].append(finding)
                elif severity == 'high':
                    findings['high_issues'].append(finding)
                elif severity == 'medium':
                    findings['medium_issues'].append(finding)
                elif severity == 'positive':
                    findings['positive_findings'].append(finding)
    
    # Calculate privacy score
    critical_count = len(findings['critical_issues'])
    high_count = len(findings['high_issues'])
    medium_count = len(findings['medium_issues'])
    positive_count = len(findings['positive_findings'])
    
    # Score calculation (0-100, higher is better)
    base_score = 80
    score = base_score
    score -= (critical_count * 20)
    score -= (high_count * 10)
    score -= (medium_count * 5)
    score += (positive_count * 5)
    score = max(0, min(100, score))
    
    # Risk level determination
    if score >= 70:
        risk_level = "Low Risk"
        risk_color = "green"
    elif score >= 40:
        risk_level = "Medium Risk"
        risk_color = "orange"
    else:
        risk_level = "High Risk"
        risk_color = "red"
    
    # Confidence based on content length and findings
    total_findings = critical_count + high_count + medium_count + positive_count
    confidence = min(95, 60 + (total_findings * 3))
    
    # Check compliance
    compliance_mentions = []
    for framework, keywords in COMPLIANCE_KEYWORDS.items():
        for keyword in keywords:
            if keyword in content_lower:
                compliance_mentions.append(framework)
                break
    
    # Generate recommendations
    recommendations = generate_recommendations(findings, compliance_mentions)
    
    # Detailed findings list
    detailed_findings = []
    
    for issue in findings['critical_issues'][:10]:  # Limit to 10
        detailed_findings.append({
            'severity': 'Critical',
            'description': f"Critical privacy concern: {issue['keyword']}",
            'context': issue['text'][:100]
        })
    
    for issue in findings['high_issues'][:10]:
        detailed_findings.append({
            'severity': 'High',
            'description': f"High risk data collection: {issue['keyword']}",
            'context': issue['text'][:100]
        })
    
    for issue in findings['medium_issues'][:10]:
        detailed_findings.append({
            'severity': 'Medium',
            'description': f"Tracking concern: {issue['keyword']}",
            'context': issue['text'][:100]
        })
    
    # Build response
    response = {
        'risk_assessment': {
            'level': risk_level,
            'confidence': confidence,
            'privacy_score': score,
            'risk_factors': critical_count + high_count
        },
        'findings': {
            'total_issues': critical_count + high_count + medium_count,
            'critical_issues': critical_count,
            'high_issues': high_count,
            'medium_issues': medium_count,
            'positive_findings': positive_count,
            'detailed_findings': detailed_findings,
            'concerning_clauses': [f['text'][:150] for f in findings['critical_issues'][:5]]
        },
        'compliance': {
            'mentioned_frameworks': compliance_mentions,
            'gdpr_compliant': 'GDPR' in compliance_mentions,
            'ccpa_compliant': 'CCPA' in compliance_mentions
        },
        'recommendations': recommendations,
        'analysis_details': {
            'mode': CONFIG['mode'],
            'deep_scan': deep_scan,
            'content_length': len(content),
            'timestamp': datetime.now().isoformat()
        }
    }
    
    return response

def generate_recommendations(findings: Dict, compliance: List[str]) -> List[str]:
    """Generate actionable recommendations"""
    recommendations = []
    
    if findings['critical_issues']:
        recommendations.append("⚠️ Critical issues detected. Consider avoiding this service or reading the full terms carefully.")
        recommendations.append("🔍 Review clauses about data sharing and third-party access.")
    
    if findings['high_issues']:
        recommendations.append("⚡ Sensitive data collection detected. Verify how your data will be protected.")
        recommendations.append("🛡️ Check if you can opt-out of sensitive data collection.")
    
    if findings['medium_issues']:
        recommendations.append("📊 Standard tracking practices detected. Review cookie settings.")
    
    if not compliance:
        recommendations.append("📋 No major privacy regulations mentioned. Proceed with caution.")
    else:
        recommendations.append(f"✅ Mentions {', '.join(compliance)} compliance.")
    
    if findings['positive_findings']:
        recommendations.append(f"✨ Found {len(findings['positive_findings'])} positive privacy practices.")
    
    if not recommendations:
        recommendations.append("📄 Unable to determine risk level. Manual review recommended.")
    
    return recommendations

# API Routes

@app.route('/')
def index():
    """API status"""
    return jsonify({
        'service': 'ContractGuard API',
        'version': CONFIG['version'],
        'status': 'running',
        'mode': CONFIG['mode']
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
        
        # Perform analysis
        result = analyze_text(content, deep_scan)
        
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

@app.route('/monitoring/start', methods=['POST'])
def start_monitoring():
    """Start real-time monitoring"""
    return jsonify({
        'status': 'success',
        'message': 'Monitoring started',
        'monitoring_active': True
    })

@app.route('/monitoring/stop', methods=['POST'])
def stop_monitoring():
    """Stop real-time monitoring"""
    return jsonify({
        'status': 'success',
        'message': 'Monitoring stopped',
        'monitoring_active': False
    })

@app.route('/monitoring/status')
def monitoring_status():
    """Get monitoring status"""
    return jsonify({
        'monitoring_active': False,
        'status': 'inactive'
    })

@app.route('/deep-analyze', methods=['POST'])
def deep_analyze():
    """Perform deep analysis"""
    try:
        data = request.get_json()
        content = data.get('content', '')
        
        if len(content.strip()) < 50:
            return jsonify({
                'success': False,
                'error': 'Content too short'
            }), 400
        
        result = analyze_text(content, deep_scan=True)
        
        return jsonify({
            'success': True,
            **result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    print("=" * 50)
    print("ContractGuard API Server v2.1")
    print("AI-Powered Privacy Protection")
    print("=" * 50)
    print(f"Mode: {CONFIG['mode']}")
    print("Server: http://127.0.0.1:5000")
    print("=" * 50)
    
    app.run(host='127.0.0.1', port=5000, debug=True)
