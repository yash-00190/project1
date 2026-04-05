// ContractGuard Background Service Worker
let scanCache = new Map();

chrome.runtime.onInstalled.addListener(() => {
  console.log('ContractGuard v2.1 installed');
  
  // Set default settings
  chrome.storage.local.get(['contractguard_settings'], (result) => {
    if (!result.contractguard_settings) {
      chrome.storage.local.set({
        contractguard_settings: {
          notifications: true,
          autoScan: false,
          riskThreshold: 'medium',
          saveHistory: true
        }
      });
    }
  });
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'HEALTH_CHECK') {
    fetch('http://127.0.0.1:5000/health')
      .then(response => response.json())
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'openPopup') {
    chrome.action.openPopup();
  }
  
  if (message.type === 'CACHE_RESULT') {
    scanCache.set(message.url, {
      data: message.data,
      timestamp: Date.now()
    });
  }
  
  if (message.type === 'GET_CACHE') {
    const cached = scanCache.get(message.url);
    if (cached && (Date.now() - cached.timestamp < 3600000)) { // 1 hour cache
      sendResponse({ success: true, data: cached.data });
    } else {
      sendResponse({ success: false });
    }
    return true;
  }
  
  // Handle auto-scan results from content script
  if (message.type === 'AUTO_SCAN_RESULT') {
    chrome.storage.local.get(['contractguard_settings'], (result) => {
      const settings = result.contractguard_settings || {};
      
      if (settings.notifications) {
        const riskLevel = message.riskLevel.toLowerCase();
        const threshold = settings.riskThreshold || 'medium';
        
        const riskLevels = { 'low risk': 1, 'medium risk': 2, 'high risk': 3 };
        const thresholds = { 'low': 1, 'medium': 2, 'high': 3 };
        
        if ((riskLevels[riskLevel] || 0) >= thresholds[threshold]) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icon.png',
            title: 'ContractGuard Alert',
            message: `${message.riskLevel.toUpperCase()} detected on ${message.title} (Score: ${message.score}/100)`
          });
        }
      }
    });
  }
});

// Monitor tab updates for auto-scan
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    chrome.storage.local.get(['contractguard_settings'], (result) => {
      const settings = result.contractguard_settings || {};
      if (settings.autoScan) {
        // Trigger content script check
        chrome.tabs.sendMessage(tabId, { action: 'checkPage' });
      }
    });
  }
});

// Clean up old cache entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [url, cache] of scanCache.entries()) {
    if (now - cache.timestamp > 3600000) {
      scanCache.delete(url);
    }
  }
}, 600000); // Clean every 10 minutes