let scanHistory = JSON.parse(localStorage.getItem('contractguard_history') || '[]');
let isScanning = false;
let currentView = 'scan';
let settings = JSON.parse(localStorage.getItem('contractguard_settings') || '{}');
let serverOnline = false;
let lastScannedContent = ''; // Store last scanned content for dark pattern detection
let lastScannedUrl = ''; // Store last scanned URL for trust signal detection

// Default settings
const defaultSettings = {
  notifications: true,
  autoScan: false,
  riskThreshold: 'medium',
  saveHistory: true,
  darkMode: true
};

settings = { ...defaultSettings, ...settings };

// Initialize UI
document.addEventListener('DOMContentLoaded', () => {
  checkServerStatus();
  updateQuickStats();
  setupEventListeners();
  loadSettings();
  updateFooterTime();
  
  // Check server every 30 seconds
  setInterval(checkServerStatus, 30000);
  // Update footer time every minute
  setInterval(updateFooterTime, 60000);
  
  // Auto-scan if enabled and server is online
  if (settings.autoScan) {
    setTimeout(() => {
      if (serverOnline && !isScanning) {
        performAnalysis();
      }
    }, 1500);
  }
});

function setupEventListeners() {
  document.getElementById('scanBtn').addEventListener('click', performAnalysis);
  document.getElementById('historyBtn').addEventListener('click', () => showPanel('history'));
  document.getElementById('settingsBtn').addEventListener('click', () => showPanel('settings'));
  document.getElementById('exportBtn').addEventListener('click', exportData);
  
  // Close panel buttons
  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', closeAllPanels);
  });
}

function updateFooterTime() {
  const footerTime = document.querySelector('.footer-time');
  if (footerTime) {
    const now = new Date();
    footerTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

async function checkServerStatus() {
  const statusIndicator = document.getElementById('serverStatus');
  const statusDot = statusIndicator?.querySelector('.status-dot');
  const statusText = statusIndicator?.querySelector('.status-text');
  
  if (!statusIndicator) return;
  
  try {
    const response = await fetch('http://127.0.0.1:5000/health', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (response.ok) {
      const data = await response.json();
      serverOnline = true;
      statusDot.classList.add('online');
      statusDot.classList.remove('offline');
      statusText.textContent = `AI Engine Online (${data.mode || 'Ready'})`;
    } else {
      throw new Error('Server responded with error');
    }
  } catch (error) {
    serverOnline = false;
    statusDot.classList.add('offline');
    statusDot.classList.remove('online');
    statusText.textContent = 'AI Engine Offline';
    console.error('Server check failed:', error);
  }
}

function showPanel(panel) {
  closeAllPanels();
  
  if (panel === 'history') {
    showHistory();
    document.getElementById('historyPanel').classList.add('active');
  } else if (panel === 'settings') {
    showSettings();
    document.getElementById('settingsPanel').classList.add('active');
  }
}

function closeAllPanels() {
  document.getElementById('historyPanel')?.classList.remove('active');
  document.getElementById('settingsPanel')?.classList.remove('active');
  currentView = 'scan';
}

function showHistory() {
  const historyList = document.getElementById('historyList');
  
  if (!historyList) return;
  
  if (scanHistory.length === 0) {
    historyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">ðŸ“Š</div>
        <div class="empty-title">No scan history yet</div>
        <div class="empty-text">Start analyzing pages to build your history</div>
      </div>
    `;
  } else {
    const historyHtml = scanHistory.slice(-15).reverse().map(item => {
      const riskClass = (item.risk_assessment?.level || item.level || 'unknown').toLowerCase().replace(' ', '-');
      const score = item.risk_assessment?.privacy_score || item.privacy_score || 0;
      const time = new Date(item.timestamp).toLocaleDateString();
      
      return `
        <div class="history-item">
          <div class="history-meta">
            <div class="history-title">${(item.page_title || 'Unknown Page').substring(0, 35)}${(item.page_title || '').length > 35 ? '...' : ''}</div>
            <div class="history-time">${time}</div>
          </div>
          <div class="history-stats">
            <span class="risk-badge ${riskClass}">${riskClass.replace('-', ' ')}</span>
            <span class="history-score">${score}/100</span>
          </div>
        </div>
      `;
    }).join('');
    
    historyList.innerHTML = historyHtml;
  }
  
  currentView = 'history';
}

function showSettings() {
  const settingsList = document.getElementById('settingsList');
  
  if (!settingsList) return;
  
  settingsList.innerHTML = `
    <div class="setting-item">
      <div class="setting-info">
        <div class="setting-label">Enable Notifications</div>
        <div class="setting-desc">Get alerts for high-risk content</div>
      </div>
      <label class="toggle-switch">
        <input type="checkbox" id="notificationsSetting" ${settings.notifications ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    </div>
    
    <div class="setting-item">
      <div class="setting-info">
        <div class="setting-label">Auto-scan Pages</div>
        <div class="setting-desc">Automatically analyze new pages</div>
      </div>
      <label class="toggle-switch">
        <input type="checkbox" id="autoScanSetting" ${settings.autoScan ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    </div>
    
    <div class="setting-item">
      <div class="setting-info">
        <div class="setting-label">Save History</div>
        <div class="setting-desc">Keep record of analyzed pages</div>
      </div>
      <label class="toggle-switch">
        <input type="checkbox" id="saveHistorySetting" ${settings.saveHistory ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    </div>
    
    <div class="setting-item">
      <div class="setting-info">
        <div class="setting-label">Risk Threshold</div>
        <div class="setting-desc">Minimum risk level for alerts</div>
      </div>
      <select id="riskThresholdSetting" class="setting-select">
        <option value="low" ${settings.riskThreshold === 'low' ? 'selected' : ''}>Low</option>
        <option value="medium" ${settings.riskThreshold === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="high" ${settings.riskThreshold === 'high' ? 'selected' : ''}>High</option>
      </select>
    </div>
    
    <div class="settings-actions">
      <button class="action-btn danger" id="clearHistoryBtn">
        <span>ðŸ—‘ï¸</span> Clear History
      </button>
      <button class="action-btn secondary" id="resetSettingsBtn">
        <span>â†º</span> Reset Settings
      </button>
    </div>
  `;
  
  // Add event listeners for settings
  setTimeout(() => {
    document.getElementById('notificationsSetting')?.addEventListener('change', saveSettings);
    document.getElementById('autoScanSetting')?.addEventListener('change', saveSettings);
    document.getElementById('saveHistorySetting')?.addEventListener('change', saveSettings);
    document.getElementById('riskThresholdSetting')?.addEventListener('change', saveSettings);
    
    // Action buttons
    document.getElementById('clearHistoryBtn')?.addEventListener('click', clearHistory);
    document.getElementById('resetSettingsBtn')?.addEventListener('click', resetSettings);
  }, 50);
  
  currentView = 'settings';
}

function saveSettings() {
  settings.notifications = document.getElementById('notificationsSetting')?.checked ?? true;
  settings.autoScan = document.getElementById('autoScanSetting')?.checked ?? false;
  settings.saveHistory = document.getElementById('saveHistorySetting')?.checked ?? true;
  settings.riskThreshold = document.getElementById('riskThresholdSetting')?.value ?? 'medium';
  
  localStorage.setItem('contractguard_settings', JSON.stringify(settings));
  
  // Also save to chrome.storage for background script access
  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.set({ contractguard_settings: settings });
  }
}

function loadSettings() {
  // Apply saved settings if needed
}

function clearHistory() {
  if (confirm('Are you sure you want to clear all scan history?')) {
    scanHistory = [];
    localStorage.removeItem('contractguard_history');
    updateQuickStats();
    
    // Show confirmation
    const historyList = document.getElementById('historyList');
    if (historyList) {
      historyList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">âœ…</div>
          <div class="empty-title">History Cleared</div>
          <div class="empty-text">All scan history has been removed</div>
        </div>
      `;
    }
  }
}

function resetSettings() {
  if (confirm('Reset all settings to default?')) {
    settings = { ...defaultSettings };
    localStorage.setItem('contractguard_settings', JSON.stringify(settings));
    
    // Also save to chrome.storage for background script access
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ contractguard_settings: settings });
    }
    
    // Refresh settings panel to show defaults
    showSettings();
    
    // Brief confirmation
    alert('Settings have been reset to defaults.');
  }
}

function exportData() {
  const data = {
    history: scanHistory,
    settings: settings,
    exported_at: new Date().toISOString(),
    version: '2.1'
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `contractguard-export-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function updateQuickStats() {
  const totalScans = document.getElementById('totalScans');
  const avgScore = document.getElementById('avgScore');
  const lastScan = document.getElementById('lastScan');
  
  if (!totalScans || !avgScore || !lastScan) return;
  
  if (scanHistory.length > 0) {
    const avgScoreValue = Math.round(
      scanHistory.reduce((sum, item) => sum + (item.risk_assessment?.privacy_score || item.privacy_score || 0), 0) / scanHistory.length
    );
    
    const lastScanTime = new Date(scanHistory[scanHistory.length - 1].timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now - lastScanTime) / 60000);
    
    let timeAgo = 'Just now';
    if (diffMinutes > 1440) {
      timeAgo = `${Math.floor(diffMinutes / 1440)}d ago`;
    } else if (diffMinutes > 60) {
      timeAgo = `${Math.floor(diffMinutes / 60)}h ago`;
    } else if (diffMinutes > 0) {
      timeAgo = `${diffMinutes}m ago`;
    }
    
    totalScans.textContent = scanHistory.length;
    avgScore.textContent = avgScoreValue;
    lastScan.textContent = timeAgo;
  } else {
    totalScans.textContent = '0';
    avgScore.textContent = '--';
    lastScan.textContent = 'Never';
  }
}

async function performAnalysis() {
  if (isScanning) return;
  
  // Check if server is online
  if (!serverOnline) {
    showError('AI Engine is not running. Please start the backend server first.', true);
    return;
  }
  
  isScanning = true;
  
  const scanBtn = document.getElementById('scanBtn');
  const btnProgress = document.getElementById('btnProgress');
  
  // UI updates - CSS will handle showing loader when .loading is added
  scanBtn.classList.add('loading');
  scanBtn.disabled = true;
  
  // Progress animation
  let progress = 0;
  const progressInterval = setInterval(() => {
    progress += 2;
    if (progress <= 90 && btnProgress) {
      btnProgress.style.width = `${progress}%`;
    }
  }, 100);
  
  const startTime = Date.now();
  
  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab || !tab.id) {
      throw new Error('Cannot access current tab');
    }
    
    // Extract page content
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        return {
          text: document.body.innerText || document.body.textContent || '',
          title: document.title,
          url: window.location.href
        };
      }
    });
    
    const pageData = results[0].result;
    
    if (!pageData.text || pageData.text.length < 50) {
      throw new Error('Page content is too short or empty. Please navigate to a page with privacy policy or terms.');
    }
    
    // Store content for dark pattern detection
    lastScannedContent = pageData.text;
    lastScannedUrl = pageData.url;
    
    // Get scan options
    const deepScan = document.getElementById('deepScan')?.checked || false;
    const autoHighlight = document.getElementById('autoHighlight')?.checked || false;
    
    // Send to backend for analysis
    const response = await fetch('http://127.0.0.1:5000/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: pageData.text.substring(0, 10000), // Limit to 10k chars
        deep_scan: deepScan,
        page_title: pageData.title,
        page_url: pageData.url
      })
    });
    
    clearInterval(progressInterval);
    if (btnProgress) btnProgress.style.width = '100%';
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Analysis failed');
    }
    
    const analysisData = await response.json();
    
    if (!analysisData.success) {
      throw new Error(analysisData.error || 'Analysis returned no results');
    }
    
    // Display results
    displayResults(analysisData, Date.now() - startTime);
    
    // Auto-highlight if enabled
    if (autoHighlight && analysisData.findings?.concerning_clauses?.length > 0) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'highlightContent',
          clauses: analysisData.findings.concerning_clauses
        });
      } catch (e) {
        console.warn('Could not highlight content:', e);
      }
    }
    
    // Save to history
    if (settings.saveHistory) {
      const historyItem = {
        timestamp: Date.now(),
        page_title: pageData.title,
        page_url: pageData.url,
        risk_assessment: analysisData.risk_assessment,
        findings: analysisData.findings
      };
      
      scanHistory.push(historyItem);
      
      // Keep only last 100
      if (scanHistory.length > 100) {
        scanHistory = scanHistory.slice(-100);
      }
      
      localStorage.setItem('contractguard_history', JSON.stringify(scanHistory));
    }
    
    // Show notification if enabled
    if (settings.notifications) {
      const riskLevel = analysisData.risk_assessment?.level || 'unknown';
      if (shouldShowNotification(riskLevel)) {
        showNotification(riskLevel, pageData.title);
      }
    }
    
    updateQuickStats();
    
  } catch (error) {
    console.error('Analysis error:', error);
    clearInterval(progressInterval);
    
    if (error.message.includes('Cannot access')) {
      showError('Cannot access this page. Try refreshing and scanning again.', false);
    } else if (error.message.includes('too short')) {
      showError(error.message, false);
    } else {
      showError('Analysis failed. Please ensure the AI engine is running.', true);
    }
  } finally {
    resetScanButton();
    isScanning = false;
  }
}

function shouldShowNotification(riskLevel) {
  const riskLevels = { 'low risk': 1, 'medium risk': 2, 'high risk': 3 };
  const thresholds = { 'low': 1, 'medium': 2, 'high': 3 };
  
  return (riskLevels[riskLevel.toLowerCase()] || 0) >= thresholds[settings.riskThreshold];
}

function showNotification(riskLevel, pageTitle) {
  if (chrome.notifications) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icon.png',
      title: 'ContractGuard Alert',
      message: `${riskLevel.toUpperCase()} risk detected on ${pageTitle}`
    });
  }
}

function resetScanButton() {
  const scanBtn = document.getElementById('scanBtn');
  const btnProgress = document.getElementById('btnProgress');
  
  if (scanBtn) {
    scanBtn.classList.remove('loading');
    scanBtn.disabled = false;
  }
  
  setTimeout(() => {
    if (btnProgress) btnProgress.style.width = '0%';
  }, 500);
}

function displayResults(data, processingTime) {
  const resultContainer = document.getElementById('result');
  const riskAssessment = data.risk_assessment || {};
  const analysisDetails = data.analysis_details || {};
  const findings = data.findings || {};
  
  const level = (riskAssessment.level || 'Unknown').toLowerCase().replace(' ', '-');
  const privacyScore = riskAssessment.privacy_score || 0;
  const confidence = riskAssessment.confidence || 0;
  const riskFactors = riskAssessment.risk_factors || 0;
  
  const riskEmojis = {
    'low-risk': 'âœ…',
    'medium-risk': 'âš ï¸',
    'high-risk': 'ðŸš¨',
    'unknown': 'â“'
  };
  
  const riskClasses = {
    'low-risk': 'low',
    'medium-risk': 'medium',
    'high-risk': 'high',
    'unknown': 'medium'
  };
  
  // Generate Risk Summary from analysis
  const riskSummary = generateRiskSummary(data);
  
  // Generate Login Safety Indicator
  const loginSafety = getLoginSafetyIndicator(privacyScore);
  
  // ============================================================
  // ADDITIONAL INSIGHTS (Informational only - do NOT affect risk score)
  // These features provide context but the final risk classification
  // is determined ONLY by the AI analysis of privacy policy content.
  // ============================================================
  
  // Detect Dark Patterns - INFORMATIONAL ONLY
  const darkPatterns = detectDarkPatterns(lastScannedContent);
  
  // Check User Rights - INFORMATIONAL ONLY
  const userRights = checkUserRights(lastScannedContent);
  
  // Scan Trust Signals - INFORMATIONAL ONLY
  const trustSignals = scanTrustSignals(lastScannedContent, lastScannedUrl);
  
  let findingsHtml = '';
  if (findings.detailed_findings && findings.detailed_findings.length > 0) {
    findingsHtml = `
      <div class="findings-section">
        <h4 class="section-title">
          <span>ðŸ”</span> Detected Issues (${findings.total_issues || findings.detailed_findings.length})
        </h4>
        <div class="findings-list">
          ${findings.detailed_findings.map(finding => `
            <div class="finding-item ${finding.severity.toLowerCase()}">
              <div class="finding-content">
                <div class="finding-title">${finding.description}</div>
                <div class="finding-context">${finding.context}</div>
              </div>
              <span class="severity-badge ${finding.severity.toLowerCase()}">${finding.severity}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }
  
  let recommendationsHtml = '';
  if (data.recommendations && data.recommendations.length > 0) {
    recommendationsHtml = `
      <div class="recommendations-section">
        <h4 class="section-title">
          <span>ðŸ’¡</span> Recommendations
        </h4>
        <ul class="recommendations-list">
          ${data.recommendations.map(rec => `<li>${rec}</li>`).join('')}
        </ul>
      </div>
    `;
  }
  
  const scoreOffset = 157 - (privacyScore * 157 / 100);
  
  resultContainer.innerHTML = `
    <div class="result-header">
      <div class="risk-level ${riskClasses[level]}">
        <span class="risk-emoji">${riskEmojis[level]}</span>
        <span class="risk-text">${(riskAssessment.level || 'UNKNOWN').toUpperCase()}</span>
      </div>
    </div>
    
    <!-- PRIMARY ANALYSIS SECTION - This determines the final risk score -->
    <div class="section-divider primary">
      <span class="section-divider-icon">�</span>
      <span class="section-divider-text">Final Privacy Risk</span>
      <span class="section-divider-note">AI Based</span>
    </div>
    
    <div class="score-grid">
      <div class="score-card main">
        <div class="score-ring">
          <svg width="80" height="80">
            <circle class="ring-bg" cx="40" cy="40" r="32"></circle>
            <circle class="ring-progress ${riskClasses[level]}" cx="40" cy="40" r="32" 
              style="stroke-dashoffset: ${scoreOffset};"></circle>
          </svg>
          <div class="score-value">${privacyScore}</div>
        </div>
        <div class="score-label">Privacy Score</div>
      </div>
      
      <div class="score-card">
        <div class="score-number">${confidence}%</div>
        <div class="score-label">Confidence</div>
      </div>
      
      <div class="score-card">
        <div class="score-number">${riskFactors}</div>
        <div class="score-label">Risk Factors</div>
      </div>
    </div>
    
    <!-- Login Safety Indicator -->
    <div class="login-safety-indicator ${loginSafety.class}">
      <div class="safety-icon-wrapper">
        <span class="safety-icon">${loginSafety.icon}</span>
      </div>
      <div class="safety-content">
        <div class="safety-status">${loginSafety.status}</div>
        <div class="safety-message">${loginSafety.message}</div>
      </div>
      <div class="safety-badge ${loginSafety.class}">${loginSafety.badge}</div>
    </div>
    
    <!-- Risk Summary Card -->
    <div class="risk-summary-card">
      <h4 class="summary-title">
        <span>ðŸ“Š</span> Risk Summary
      </h4>
      <div class="summary-grid">
        <div class="summary-item">
          <div class="summary-icon ${riskSummary.dataSharing.status}">${riskSummary.dataSharing.icon}</div>
          <div class="summary-info">
            <div class="summary-label">Data Sharing</div>
            <div class="summary-value ${riskSummary.dataSharing.status}">${riskSummary.dataSharing.text}</div>
          </div>
        </div>
        <div class="summary-item">
          <div class="summary-icon ${riskSummary.tracking.status}">${riskSummary.tracking.icon}</div>
          <div class="summary-info">
            <div class="summary-label">Tracking</div>
            <div class="summary-value ${riskSummary.tracking.status}">${riskSummary.tracking.text}</div>
          </div>
        </div>
        <div class="summary-item">
          <div class="summary-icon ${riskSummary.thirdParty.status}">${riskSummary.thirdParty.icon}</div>
          <div class="summary-info">
            <div class="summary-label">Third-Party Access</div>
            <div class="summary-value ${riskSummary.thirdParty.status}">${riskSummary.thirdParty.text}</div>
          </div>
        </div>
        <div class="summary-item">
          <div class="summary-icon ${riskSummary.accountSafety.status}">${riskSummary.accountSafety.icon}</div>
          <div class="summary-info">
            <div class="summary-label">Account Safety</div>
            <div class="summary-value ${riskSummary.accountSafety.status}">${riskSummary.accountSafety.text}</div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- User Rights Checker Card -->
    <div class="user-rights-card">
      <div class="user-rights-header">
        <div class="user-rights-title">
          <span class="user-rights-icon">âš–ï¸</span>
          <span>Your Rights</span>
        </div>
        <div class="user-rights-summary">${userRights.totalRights}/3 Found</div>
      </div>
      <div class="user-rights-description">
        Does this policy mention your key privacy rights?
      </div>
      <div class="user-rights-list">
        <div class="user-right-item ${userRights.accessData.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.accessData.found ? 'âœ“' : 'âœ—'}</span>
          <div class="right-info">
            <div class="right-label">Access Your Data</div>
            <div class="right-desc">${userRights.accessData.found ? 'You can request a copy of your data' : 'No mention of data access rights'}</div>
          </div>
        </div>
        <div class="user-right-item ${userRights.deleteData.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.deleteData.found ? 'âœ“' : 'âœ—'}</span>
          <div class="right-info">
            <div class="right-label">Delete Your Data</div>
            <div class="right-desc">${userRights.deleteData.found ? 'You can request deletion of your data' : 'No mention of data deletion rights'}</div>
          </div>
        </div>
        <div class="user-right-item ${userRights.optOutTracking.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.optOutTracking.found ? 'âœ“' : 'âœ—'}</span>
          <div class="right-info">
            <div class="right-label">Opt-Out of Tracking</div>
            <div class="right-desc">${userRights.optOutTracking.found ? 'You can opt out of tracking and marketing' : 'No mention of opt-out options'}</div>
          </div>
        </div>
      </div>
    </div>
    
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
    
    <div class="result-content">
      ${findingsHtml}
      ${recommendationsHtml}
      
      <div class="analysis-meta">
        ðŸ¤– ${analysisDetails.mode || 'AI Analysis'} â€¢ ${processingTime}ms
      </div>
    </div>
  `;
  
  resultContainer.style.display = 'block';
  
  // Animate the progress ring
  setTimeout(() => {
    const progressRing = resultContainer.querySelector('.ring-progress');
    if (progressRing) {
      progressRing.style.transition = 'stroke-dashoffset 1s ease-out';
    }
  }, 50);
}

// Generate risk summary from analysis data
function generateRiskSummary(data) {
  const findings = data.findings || {};
  const riskAssessment = data.risk_assessment || {};
  const detailedFindings = findings.detailed_findings || [];
  const concerningClauses = findings.concerning_clauses || [];
  
  // Combine all text to check for keywords
  const allText = [
    ...detailedFindings.map(f => `${f.description} ${f.context}`),
    ...concerningClauses
  ].join(' ').toLowerCase();
  
  const privacyScore = riskAssessment.privacy_score || 50;
  const level = (riskAssessment.level || 'medium').toLowerCase();
  
  // Data Sharing Analysis
  const dataSharingKeywords = ['share', 'sell', 'transfer', 'disclose', 'provide to', 'third party', 'partners', 'affiliates', 'advertisers'];
  const dataSharingFound = dataSharingKeywords.filter(kw => allText.includes(kw)).length;
  const dataSharing = {
    icon: dataSharingFound > 2 ? 'ðŸ”´' : dataSharingFound > 0 ? 'ðŸŸ¡' : 'ðŸŸ¢',
    status: dataSharingFound > 2 ? 'danger' : dataSharingFound > 0 ? 'warning' : 'safe',
    text: dataSharingFound > 2 ? 'High Risk' : dataSharingFound > 0 ? 'Some Sharing' : 'Minimal'
  };
  
  // Tracking Analysis
  const trackingKeywords = ['track', 'cookie', 'analytics', 'monitor', 'behavioral', 'location', 'device', 'fingerprint', 'pixel'];
  const trackingFound = trackingKeywords.filter(kw => allText.includes(kw)).length;
  const tracking = {
    icon: trackingFound > 2 ? 'ðŸ”´' : trackingFound > 0 ? 'ðŸŸ¡' : 'ðŸŸ¢',
    status: trackingFound > 2 ? 'danger' : trackingFound > 0 ? 'warning' : 'safe',
    text: trackingFound > 2 ? 'Extensive' : trackingFound > 0 ? 'Present' : 'Limited'
  };
  
  // Third-Party Access Analysis
  const thirdPartyKeywords = ['third party', 'third-party', 'external', 'vendor', 'partner', 'service provider', 'subprocessor', 'contractor'];
  const thirdPartyFound = thirdPartyKeywords.filter(kw => allText.includes(kw)).length;
  const thirdParty = {
    icon: thirdPartyFound > 2 ? 'ðŸ”´' : thirdPartyFound > 0 ? 'ðŸŸ¡' : 'ðŸŸ¢',
    status: thirdPartyFound > 2 ? 'danger' : thirdPartyFound > 0 ? 'warning' : 'safe',
    text: thirdPartyFound > 2 ? 'Multiple' : thirdPartyFound > 0 ? 'Some' : 'None Found'
  };
  
  // Account Safety (based on overall score and compliance)
  const safetyLevel = privacyScore >= 70 ? 'safe' : privacyScore >= 40 ? 'warning' : 'danger';
  const safeToLogin = riskAssessment.safe_to_login || 'unknown';
  const accountSafety = {
    icon: safetyLevel === 'safe' ? 'ðŸŸ¢' : safetyLevel === 'warning' ? 'ðŸŸ¡' : 'ðŸ”´',
    status: safetyLevel,
    text: safeToLogin === 'yes' ? 'Safe' : safeToLogin === 'use_caution' ? 'Use Caution' : safeToLogin === 'no' ? 'Avoid' : (safetyLevel === 'safe' ? 'Good' : safetyLevel === 'warning' ? 'Moderate' : 'Risky')
  };
  
  return { dataSharing, tracking, thirdParty, accountSafety };
}

// Generate Login Safety Indicator based on privacy score
function getLoginSafetyIndicator(score) {
  if (score > 80) {
    return {
      class: 'safe',
      icon: 'ðŸ›¡ï¸',
      status: 'SAFE TO LOGIN',
      message: 'This service has good privacy practices. You can create an account with confidence.',
      badge: 'SAFE'
    };
  } else if (score >= 50) {
    return {
      class: 'caution',
      icon: 'âš ï¸',
      status: 'PROCEED WITH CAUTION',
      message: 'This service has some privacy concerns. Consider limiting personal information shared.',
      badge: 'CAUTION'
    };
  } else {
    return {
      class: 'unsafe',
      icon: 'ðŸš«',
      status: 'NOT SAFE TO LOGIN',
      message: 'This service has serious privacy issues. We recommend avoiding account creation.',
      badge: 'UNSAFE'
    };
  }
}

/**
 * Dark Pattern Detector - INFORMATIONAL ONLY
 * 
 * Scans page content for manipulative language patterns.
 * 
 * IMPORTANT: This feature is for user awareness only.
 * It does NOT affect the main risk score or classification.
 * The final risk level (LOW/MEDIUM/HIGH) is determined solely
 * by the AI analysis of privacy policy content.
 */
function detectDarkPatterns(content) {
  if (!content) {
    return {
      totalCount: 0,
      riskLevel: 'Low',
      riskClass: 'low',
      categories: [],
      examples: []
    };
  }
  
  const lowerContent = content.toLowerCase();
  
  // Dark pattern phrases organized by category
  const darkPatternCategories = {
    'Vague Language': [
      'may', 'might', 'could', 'possibly', 'potentially',
      'from time to time', 'occasionally', 'sometimes',
      'in some cases', 'under certain circumstances'
    ],
    'Unlimited Scope': [
      'including but not limited to', 'without limitation',
      'and other', 'among other things', 'such as',
      'for example', 'including without limitation',
      'any and all', 'and/or'
    ],
    'Discretionary Power': [
      'at our discretion', 'at our sole discretion',
      'we reserve the right', 'we may choose',
      'in our judgment', 'as we see fit',
      'at any time', 'without notice', 'without prior notice'
    ],
    'Forced Consent': [
      'by using this', 'by accessing', 'you agree to',
      'you consent to', 'deemed to accept',
      'continued use constitutes', 'your acceptance of'
    ],
    'Data Exploitation': [
      'sell your', 'share your information with',
      'provide your data to', 'transfer your information',
      'disclose your personal', 'monetize',
      'commercial purposes', 'marketing purposes'
    ],
    'Hidden Terms': [
      'subject to change', 'we may modify',
      'without prior notification', 'at our convenience',
      'binding arbitration', 'waive your right',
      'class action waiver', 'limitation of liability'
    ],
    'Perpetual Rights': [
      'perpetual', 'irrevocable', 'worldwide',
      'royalty-free', 'sublicensable', 'transferable',
      'indefinitely', 'in perpetuity'
    ],
    'Pressure Tactics': [
      'limited time', 'act now', 'expires soon',
      'don\'t miss', 'last chance', 'hurry',
      'only available', 'exclusive offer'
    ]
  };
  
  const foundPatterns = [];
  const categoriesFound = new Set();
  
  // Scan for each pattern
  for (const [category, patterns] of Object.entries(darkPatternCategories)) {
    for (const pattern of patterns) {
      // Count occurrences
      const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const matches = lowerContent.match(regex);
      
      if (matches && matches.length > 0) {
        categoriesFound.add(category);
        foundPatterns.push({
          phrase: pattern,
          category: category,
          count: matches.length
        });
      }
    }
  }
  
  // Calculate totals
  const totalCount = foundPatterns.reduce((sum, p) => sum + p.count, 0);
  
  // Determine risk level
  let riskLevel, riskClass;
  if (totalCount === 0) {
    riskLevel = 'Low';
    riskClass = 'low';
  } else if (totalCount <= 5) {
    riskLevel = 'Low';
    riskClass = 'low';
  } else if (totalCount <= 15) {
    riskLevel = 'Medium';
    riskClass = 'medium';
  } else {
    riskLevel = 'High';
    riskClass = 'high';
  }
  
  // Sort examples by count (most frequent first)
  const sortedExamples = foundPatterns.sort((a, b) => b.count - a.count);
  
  return {
    totalCount,
    riskLevel,
    riskClass,
    categories: Array.from(categoriesFound),
    examples: sortedExamples
  };
}

// User Rights Checker - detects mentions of user rights in content
function checkUserRights(content) {
  if (!content) {
    return {
      accessData: { found: false, mentions: [] },
      deleteData: { found: false, mentions: [] },
      optOutTracking: { found: false, mentions: [] },
      totalRights: 0
    };
  }
  
  const lowerContent = content.toLowerCase();
  
  // Keywords for each user right (simple, user-friendly detection)
  const rightsKeywords = {
    accessData: [
      'access your data', 'access your information', 'access your personal',
      'right to access', 'request access', 'data access', 'view your data',
      'see your data', 'obtain a copy', 'request a copy', 'access rights',
      'data portability', 'download your data', 'export your data',
      'access the information', 'review your information'
    ],
    deleteData: [
      'delete your data', 'delete your information', 'delete your account',
      'right to delete', 'request deletion', 'data deletion', 'erase your',
      'remove your data', 'right to erasure', 'be forgotten', 'right to be forgotten',
      'deletion request', 'delete personal information', 'remove your information',
      'delete or remove', 'request removal'
    ],
    optOutTracking: [
      'opt out', 'opt-out', 'unsubscribe', 'do not track', 'disable tracking',
      'stop tracking', 'turn off tracking', 'manage preferences', 'cookie preferences',
      'decline cookies', 'reject cookies', 'withdraw consent', 'revoke consent',
      'tracking preferences', 'do not sell', 'limit tracking', 'disable cookies',
      'opt-out of sale', 'opt out of tracking'
    ]
  };
  
  const results = {};
  let totalRights = 0;
  
  for (const [rightType, keywords] of Object.entries(rightsKeywords)) {
    const foundMentions = [];
    
    for (const keyword of keywords) {
      if (lowerContent.includes(keyword)) {
        foundMentions.push(keyword);
      }
    }
    
    const found = foundMentions.length > 0;
    if (found) totalRights++;
    
    results[rightType] = {
      found: found,
      mentions: [...new Set(foundMentions)] // Remove duplicates
    };
  }
  
  return {
    ...results,
    totalRights
  };
}

/**
 * Trust Signal Scanner - INFORMATIONAL ONLY
 * 
 * Checks for trust indicators like HTTPS, contact info, etc.
 * 
 * IMPORTANT: This feature is for user awareness only.
 * It does NOT affect the main risk score or classification.
 * The final risk level (LOW/MEDIUM/HIGH) is determined solely
 * by the AI analysis of privacy policy content.
 */
function scanTrustSignals(content, url) {
  const signals = {
    https: { found: false, label: 'Secure Connection (HTTPS)', icon: 'ðŸ”’' },
    contactInfo: { found: false, label: 'Contact Information', icon: 'ðŸ“ž' },
    privacyPolicy: { found: false, label: 'Privacy Policy Link', icon: 'ðŸ“œ' },
    dataProtectionEmail: { found: false, label: 'Data Protection Contact', icon: 'ðŸ“§' }
  };
  
  let score = 0;
  
  // Check 1: HTTPS usage
  if (url && url.toLowerCase().startsWith('https://')) {
    signals.https.found = true;
    score++;
  }
  
  const lowerContent = (content || '').toLowerCase();
  
  // Check 2: Contact Information
  const contactKeywords = [
    'contact us', 'contact information', 'get in touch',
    'customer support', 'customer service', 'help desk',
    'support@', 'info@', 'contact@', 'help@',
    'phone:', 'tel:', 'telephone:', 'call us',
    'mailing address', 'postal address', 'our address',
    '+1', '+44', '+91', '1-800', '1-888'
  ];
  signals.contactInfo.found = contactKeywords.some(kw => lowerContent.includes(kw));
  if (signals.contactInfo.found) score++;
  
  // Check 3: Privacy Policy Link
  const privacyKeywords = [
    'privacy policy', 'privacy notice', 'privacy statement',
    'data privacy', 'your privacy', 'privacy rights',
    'privacy practices', 'information we collect'
  ];
  signals.privacyPolicy.found = privacyKeywords.some(kw => lowerContent.includes(kw));
  if (signals.privacyPolicy.found) score++;
  
  // Check 4: Data Protection Email/Contact
  const dpoKeywords = [
    'dpo@', 'privacy@', 'dataprotection@', 'gdpr@',
    'data protection officer', 'privacy officer',
    'data controller', 'data processor',
    'privacy team', 'privacy department',
    'ccpa@', 'legal@privacy', 'privacyofficer@'
  ];
  signals.dataProtectionEmail.found = dpoKeywords.some(kw => lowerContent.includes(kw));
  if (signals.dataProtectionEmail.found) score++;
  
  // Calculate trust level
  let trustLevel, trustClass;
  if (score === 4) {
    trustLevel = 'High Trust';
    trustClass = 'high';
  } else if (score >= 2) {
    trustLevel = 'Medium Trust';
    trustClass = 'medium';
  } else {
    trustLevel = 'Low Trust';
    trustClass = 'low';
  }
  
  return {
    signals,
    score,
    maxScore: 4,
    trustLevel,
    trustClass
  };
}

function showError(message, showServerInstructions) {
  const resultContainer = document.getElementById('result');
  
  let instructionsHtml = '';
  if (showServerInstructions) {
    instructionsHtml = `
      <div class="error-instructions">
        <div class="instructions-title">To start the AI engine:</div>
        <ol class="instructions-list">
          <li>Navigate to the backend folder</li>
          <li>Run: <code>python app.py</code></li>
          <li>Wait for "Running on http://127.0.0.1:5000"</li>
          <li>Click the scan button again</li>
        </ol>
      </div>
    `;
  }
  
  resultContainer.innerHTML = `
    <div class="error-state">
      <div class="error-icon">âš ï¸</div>
      <div class="error-message">${message}</div>
      ${instructionsHtml}
    </div>
  `;
  resultContainer.style.display = 'block';
}

// Make functions globally available for onclick handlers
window.clearHistory = clearHistory;
window.resetSettings = resetSettings;



