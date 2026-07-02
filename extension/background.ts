/**
 * Background service worker for the Strand Social extension.
 *
 * Handles:
 * - Extension lifecycle events
 * - Message passing between popup and content scripts
 * - Storage operations
 */

// Extension installed/updated
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[Strand Social] Extension installed');
  } else if (details.reason === 'update') {
    console.log('[Strand Social] Extension updated');
  }
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'strand:get-version') {
    sendResponse({ version: chrome.runtime.getManifest().version });
    return true;
  }

  if (message.type === 'strand:storage-get') {
    chrome.storage.local.get(message.key, (result) => {
      sendResponse({ data: result });
    });
    return true;
  }

  if (message.type === 'strand:storage-set') {
    chrome.storage.local.set(message.data, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  return false;
});