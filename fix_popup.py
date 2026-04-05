#!/usr/bin/env python3
"""Fix popup.js by replacing the corrupted Additional Insights section."""

import re

# Read the file
with open('popup.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Define the new clean section
new_section = '''    </div>
    
    <!-- ADDITIONAL INSIGHTS SECTION - Informational only, does NOT affect risk score -->
    <div class="section-divider secondary">
      <span class="section-divider-icon">📊</span>
      <span class="section-divider-text">Additional Insights</span>
      <span class="section-divider-note">Informational Only</span>
    </div>
    
    <!-- Trust Signal Scanner Card - INFORMATIONAL ONLY -->
    <div class="trust-signal-card ${trustSignals.trustClass}">
      <div class="trust-signal-header">
        <div class="trust-signal-title">
          <span class="trust-signal-icon">🛡️</span>
          <span>Trust Signals</span>
        </div>
        <div class="trust-signal-badge ${trustSignals.trustClass}">${trustSignals.trustLevel}</div>
      </div>
      <div class="info-disclaimer">ℹ️ Does not affect risk score</div>
      <div class="trust-score-bar">
        <div class="trust-score-fill ${trustSignals.trustClass}" style="width: ${(trustSignals.score / trustSignals.maxScore) * 100}%"></div>
        <div class="trust-score-label">${trustSignals.score}/${trustSignals.maxScore} signals detected</div>
      </div>
      <div class="trust-signal-list">
        <div class="trust-signal-item ${trustSignals.signals.https.found ? 'found' : 'not-found'}">
          <span class="signal-icon">${trustSignals.signals.https.found ? '✓' : '✗'}</span>
          <span class="signal-emoji">${trustSignals.signals.https.icon}</span>
          <span class="signal-label">${trustSignals.signals.https.label}</span>
        </div>
        <div class="trust-signal-item ${trustSignals.signals.contactInfo.found ? 'found' : 'not-found'}">
          <span class="signal-icon">${trustSignals.signals.contactInfo.found ? '✓' : '✗'}</span>
          <span class="signal-emoji">${trustSignals.signals.contactInfo.icon}</span>
          <span class="signal-label">${trustSignals.signals.contactInfo.label}</span>
        </div>
        <div class="trust-signal-item ${trustSignals.signals.privacyPolicy.found ? 'found' : 'not-found'}">
          <span class="signal-icon">${trustSignals.signals.privacyPolicy.found ? '✓' : '✗'}</span>
          <span class="signal-emoji">${trustSignals.signals.privacyPolicy.icon}</span>
          <span class="signal-label">${trustSignals.signals.privacyPolicy.label}</span>
        </div>
        <div class="trust-signal-item ${trustSignals.signals.dataProtectionEmail.found ? 'found' : 'not-found'}">
          <span class="signal-icon">${trustSignals.signals.dataProtectionEmail.found ? '✓' : '✗'}</span>
          <span class="signal-emoji">${trustSignals.signals.dataProtectionEmail.icon}</span>
          <span class="signal-label">${trustSignals.signals.dataProtectionEmail.label}</span>
        </div>
      </div>
    </div>
    
    <!-- Dark Pattern Detector Card - INFORMATIONAL ONLY -->
    <div class="dark-pattern-card ${darkPatterns.riskClass}">
      <div class="dark-pattern-header">
        <div class="dark-pattern-title">
          <span class="dark-pattern-icon">🕵️</span>
          <span>Dark Pattern Detector</span>
        </div>
        <div class="dark-pattern-badge ${darkPatterns.riskClass}">${darkPatterns.riskLevel}</div>
      </div>
      <div class="info-disclaimer">ℹ️ Does not affect risk score</div>
      <div class="dark-pattern-stats">
        <div class="pattern-stat">
          <div class="pattern-count">${darkPatterns.totalCount}</div>
          <div class="pattern-label">Patterns Found</div>
        </div>
        <div class="pattern-stat">
          <div class="pattern-count">${darkPatterns.categories.length}</div>
          <div class="pattern-label">Categories</div>
        </div>
      </div>
      ${darkPatterns.totalCount > 0 ? `
        <div class="dark-pattern-examples">
          <div class="examples-title">Detected Phrases:</div>
          <div class="examples-list">
            ${darkPatterns.examples.slice(0, 5).map(ex => `
              <div class="example-item">
                <span class="example-phrase">"${ex.phrase}"</span>
                <span class="example-category">${ex.category}</span>
              </div>
            `).join('')}
            ${darkPatterns.examples.length > 5 ? `<div class="example-more">+${darkPatterns.examples.length - 5} more...</div>` : ''}
          </div>
        </div>
      ` : `
        <div class="dark-pattern-clean">
          <span>✓</span> No manipulative patterns detected
        </div>
      `}
    </div>
    
    <div class="result-content">'''

# Find the pattern to replace - from after user-rights-card to result-content
# Use regex to match the section
pattern = r'(    </div>\s*\n    <div class="section-divider secondary">.*?)(    <div class="result-content">)'

# Check if we have a match
if re.search(pattern, content, re.DOTALL):
    # Replace the section
    content = re.sub(pattern, new_section, content, count=1, flags=re.DOTALL)
    print("Replacement successful using pattern match")
else:
    # Alternative: find by markers
    start_marker = '    </div>\n    <div class="section-divider secondary">'
    end_marker = '    <div class="result-content">'
    
    start_idx = content.find(start_marker)
    end_idx = content.find(end_marker)
    
    if start_idx != -1 and end_idx != -1:
        content = content[:start_idx] + new_section + content[end_idx + len(end_marker):]
        print(f"Replacement successful using markers. Start: {start_idx}, End: {end_idx}")
    else:
        print(f"Could not find markers. Start: {start_idx}, End: {end_idx}")

# Write the file
with open('popup.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done!")
