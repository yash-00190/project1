#!/usr/bin/env python3
"""Fix corrupted User Rights card section in popup.js."""

with open('popup.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find and replace the User Rights card section
old_user_rights = '''    <!-- User Rights Checker Card -->
    <div class="user-rights-card">
      <div class="user-rights-header">
        <div class="user-rights-title">
          <span class="user-rights-icon">âš–ï¸</span>
          <span>Your Rights</span>
        </div>
        <div class="user-rights-summary">${userRights.totalRights}/3 Found</div>
      </div>
      <div class="user-rights-description">
        Does this policy mention your key privacy rights?
      </div>
      <div class="user-rights-list">
        <div class="user-right-item ${userRights.accessData.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.accessData.found ? 'âœ"' : 'âœ—'}</span>
          <div class="right-info">
            <div class="right-label">Access Your Data</div>
            <div class="right-desc">${userRights.accessData.found ? 'You can request a copy of your data' : 'No mention of data access rights'}</div>
          </div>
        </div>
        <div class="user-right-item ${userRights.deleteData.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.deleteData.found ? 'âœ"' : 'âœ—'}</span>
          <div class="right-info">
            <div class="right-label">Delete Your Data</div>
            <div class="right-desc">${userRights.deleteData.found ? 'You can request deletion of your data' : 'No mention of data deletion rights'}</div>
          </div>
        </div>
        <div class="user-right-item ${userRights.optOutTracking.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.optOutTracking.found ? 'âœ"' : 'âœ—'}</span>
          <div class="right-info">
            <div class="right-label">Opt-Out of Tracking</div>
            <div class="right-desc">${userRights.optOutTracking.found ? 'You can opt out of tracking and marketing' : 'No mention of opt-out options'}</div>
          </div>
        </div>
      </div>
    </div>'''

new_user_rights = '''    <!-- User Rights Checker Card -->
    <div class="user-rights-card">
      <div class="user-rights-header">
        <div class="user-rights-title">
          <span class="user-rights-icon">⚖️</span>
          <span>Your Rights</span>
        </div>
        <div class="user-rights-summary">${userRights.totalRights}/3 Found</div>
      </div>
      <div class="user-rights-description">
        Does this policy mention your key privacy rights?
      </div>
      <div class="user-rights-list">
        <div class="user-right-item ${userRights.accessData.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.accessData.found ? '✓' : '✗'}</span>
          <div class="right-info">
            <div class="right-label">Access Your Data</div>
            <div class="right-desc">${userRights.accessData.found ? 'You can request a copy of your data' : 'No mention of data access rights'}</div>
          </div>
        </div>
        <div class="user-right-item ${userRights.deleteData.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.deleteData.found ? '✓' : '✗'}</span>
          <div class="right-info">
            <div class="right-label">Delete Your Data</div>
            <div class="right-desc">${userRights.deleteData.found ? 'You can request deletion of your data' : 'No mention of data deletion rights'}</div>
          </div>
        </div>
        <div class="user-right-item ${userRights.optOutTracking.found ? 'found' : 'not-found'}">
          <span class="right-icon">${userRights.optOutTracking.found ? '✓' : '✗'}</span>
          <div class="right-info">
            <div class="right-label">Opt-Out of Tracking</div>
            <div class="right-desc">${userRights.optOutTracking.found ? 'You can opt out of tracking and marketing' : 'No mention of opt-out options'}</div>
          </div>
        </div>
      </div>
    </div>'''

if old_user_rights in content:
    content = content.replace(old_user_rights, new_user_rights)
    print("User Rights section fixed!")
else:
    print("Could not find User Rights section to replace")

# Write back
with open('popup.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done!")

