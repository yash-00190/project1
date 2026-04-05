// Monitoring Control Functions
let monitoringStatus = false;

async function toggleMonitoring() {
  try {
    const endpoint = monitoringStatus ? '/monitoring/stop' : '/monitoring/start';
    const response = await fetch(`http://127.0.0.1:5000${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    
    const data = await response.json();
    
    if (data.status === 'success') {
      monitoringStatus = !monitoringStatus;
      updateMonitoringUI();
      showNotification(monitoringStatus ? 'Monitoring Started' : 'Monitoring Stopped');
    }
  } catch (error) {
    console.error('Monitoring toggle failed:', error);
    showNotification('Monitoring control failed');
  }
}

function updateMonitoringUI() {
  const monitorBtn = document.getElementById('monitoringBtn');
  if (monitorBtn) {
    monitorBtn.textContent = monitoringStatus ? '⏹️ Stop Monitor' : '▶️ Start Monitor';
    monitorBtn.style.background = monitoringStatus ? '#e74c3c' : '#27ae60';
  }
}

async function checkMonitoringStatus() {
  try {
    const response = await fetch('http://127.0.0.1:5000/monitoring/status');
    const data = await response.json();
    monitoringStatus = data.monitoring_active || false;
    updateMonitoringUI();
  } catch (error) {
    console.warn('Could not check monitoring status:', error);
  }
}

async function performDeepAnalysis(content) {
  try {
    const response = await fetch('http://127.0.0.1:5000/deep-analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content })
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Deep analysis failed:', error);
    return null;
  }
}

function showNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    background: #2c3e50;
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    z-index: 10000;
    font-size: 14px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  `;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// Initialize monitoring on load
document.addEventListener('DOMContentLoaded', () => {
  checkMonitoringStatus();
});