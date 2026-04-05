// Content script for real-time monitoring and auto-highlighting
let isMonitoring = false;
let observer = null;

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'startMonitoring') {
    startRealTimeMonitoring();
    sendResponse({ status: 'monitoring_started' });
  } else if (request.action === 'stopMonitoring') {
    stopRealTimeMonitoring();
    sendResponse({ status: 'monitoring_stopped' });
  } else if (request.action === 'highlightContent') {
    highlightRiskyContent(request.clauses);
    sendResponse({ status: 'content_highlighted' });
  } else if (request.action === 'checkPage') {
    // Auto-scan triggered by background script
    autoScanPage();
    sendResponse({ status: 'auto_scan_started' });
  }
  return true;
});

// Auto-scan page content
async function autoScanPage() {
  const pageText = document.body.innerText || document.body.textContent || '';
  
  // Only scan if page has substantial content
  if (pageText.length < 100) return;
  
  // Check if page looks like a privacy policy or terms page
  const keywords = ['privacy', 'policy', 'terms', 'conditions', 'agreement', 'cookie', 'data'];
  const lowerText = pageText.toLowerCase();
  const title = document.title.toLowerCase();
  
  const isRelevantPage = keywords.some(kw => title.includes(kw) || lowerText.includes(kw));
  
  if (!isRelevantPage) return;
  
  try {
    const response = await fetch('http://127.0.0.1:5000/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: pageText.substring(0, 10000),
        page_title: document.title,
        page_url: window.location.href
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.success && data.risk_assessment) {
        const level = data.risk_assessment.level || 'Unknown';
        
        // Notify background for notification
        chrome.runtime.sendMessage({
          type: 'AUTO_SCAN_RESULT',
          url: window.location.href,
          title: document.title,
          riskLevel: level,
          score: data.risk_assessment.privacy_score
        });
        
        // Auto-highlight risky content
        if (data.findings?.concerning_clauses?.length > 0) {
          highlightRiskyContent(data.findings.concerning_clauses);
        }
      }
    }
  } catch (error) {
    console.warn('ContractGuard auto-scan failed:', error);
  }
}

function startRealTimeMonitoring() {
  if (isMonitoring) return;
  
  isMonitoring = true;
  
  // Monitor for dynamic content changes
  observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        // Check if new content contains privacy-related terms
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE) {
            checkForPrivacyTerms(node);
          }
        });
      }
    });
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
  
  // Initial scan of existing content
  checkForPrivacyTerms(document.body);
}

function stopRealTimeMonitoring() {
  if (!isMonitoring) return;
  
  isMonitoring = false;
  
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  
  // Remove existing highlights
  removeHighlights();
}

function checkForPrivacyTerms(node) {
  const riskyTerms = [
    'sell your data', 'share with third parties', 'track your activity',
    'collect personal information', 'store indefinitely', 'cannot opt out',
    'mandatory consent', 'biometric data', 'financial information',
    'location tracking', 'behavioral profiling'
  ];
  
  const text = node.textContent || node.innerText || '';
  const lowerText = text.toLowerCase();
  
  riskyTerms.forEach(term => {
    if (lowerText.includes(term)) {
      highlightTerm(node, term);
      
      // Notify background script about risky content
      chrome.runtime.sendMessage({
        action: 'riskyContentDetected',
        term: term,
        url: window.location.href,
        title: document.title
      });
    }
  });
}

function highlightTerm(node, term) {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentNode;
    if (parent && !parent.classList.contains('contractguard-highlight')) {
      const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      const highlightedHTML = node.textContent.replace(regex, 
        '<span class="contractguard-highlight" style="background: linear-gradient(45deg, #e74c3c, #c0392b); color: white; padding: 2px 6px; border-radius: 4px; font-weight: 600; box-shadow: 0 2px 8px rgba(231, 76, 60, 0.3); cursor: help;" title="Potentially risky privacy term detected">$1</span>'
      );
      
      if (highlightedHTML !== node.textContent) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = highlightedHTML;
        parent.replaceChild(wrapper.firstChild, node);
      }
    }
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    const walker = document.createTreeWalker(
      node,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );
    
    const textNodes = [];
    let textNode;
    while (textNode = walker.nextNode()) {
      textNodes.push(textNode);
    }
    
    textNodes.forEach(textNode => {
      if (textNode.textContent.toLowerCase().includes(term)) {
        highlightTerm(textNode, term);
      }
    });
  }
}

function highlightRiskyContent(clauses) {
  clauses.forEach(clause => {
    const text = clause.text || clause;
    if (text && text.length > 10) {
      const searchText = text.substring(0, 100);
      highlightTextInPage(searchText);
    }
  });
}

function highlightTextInPage(searchText) {
  const regex = new RegExp(searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );
  
  const textNodes = [];
  let node;
  while (node = walker.nextNode()) {
    if (regex.test(node.textContent)) {
      textNodes.push(node);
    }
  }
  
  textNodes.forEach(textNode => {
    const parent = textNode.parentNode;
    if (parent && !parent.classList.contains('contractguard-highlight')) {
      const highlightedHTML = textNode.textContent.replace(regex, 
        '<mark class="contractguard-highlight" style="background: linear-gradient(45deg, #e74c3c, #c0392b); color: white; padding: 2px 6px; border-radius: 4px; font-weight: 600; box-shadow: 0 2px 8px rgba(231, 76, 60, 0.3); animation: pulse 2s infinite;" title="Risky privacy clause detected by ContractGuard">$&</mark>'
      );
      
      if (highlightedHTML !== textNode.textContent) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = highlightedHTML;
        while (wrapper.firstChild) {
          parent.insertBefore(wrapper.firstChild, textNode);
        }
        parent.removeChild(textNode);
      }
    }
  });
}

function removeHighlights() {
  const highlights = document.querySelectorAll('.contractguard-highlight');
  highlights.forEach(highlight => {
    const parent = highlight.parentNode;
    if (parent) {
      parent.replaceChild(document.createTextNode(highlight.textContent), highlight);
      parent.normalize();
    }
  });
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
  @keyframes contractguard-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
  
  .contractguard-highlight {
    animation: contractguard-pulse 2s infinite;
    transition: all 0.3s ease;
  }
  
  .contractguard-highlight:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(231, 76, 60, 0.5) !important;
  }
`;
document.head.appendChild(style);

// Auto-start monitoring if setting is enabled
chrome.storage.local.get(['contractguard_settings'], (result) => {
  const settings = result.contractguard_settings || {};
  if (settings.autoScan) {
    startRealTimeMonitoring();
  }
});