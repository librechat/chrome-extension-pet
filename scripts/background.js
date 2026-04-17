// background.js

chrome.runtime.onInstalled.addListener(() => {
  console.log('ChromePluginPet extension installed');
});

// Example listener for messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'popupClicked') {
    console.log('Message received from popup');
    sendResponse({ reply: 'Message received by background script' });
  }
  return true; // Keeps the message channel open for async responses
});
