import { isDefaultSensitiveHost } from '../../../packages/editor-adapters/index';

const hostTitle = document.getElementById('hostTitle')!;
const siteStatus = document.getElementById('siteStatus')!;
const siteSub = document.getElementById('siteSub')!;
const toggleBtn = document.getElementById('toggleSiteBtn') as HTMLButtonElement;
const openDashBtn = document.getElementById('openDashboardBtn') as HTMLButtonElement;

let currentHost = '';
let isAllowed = true;

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    currentHost = tab?.url ? new URL(tab.url).hostname.toLowerCase() : '';
  } catch {
    currentHost = '';
  }

  hostTitle.textContent = currentHost || 'Browser Tab';

  if (!currentHost || isDefaultSensitiveHost(currentHost)) {
    siteStatus.textContent = 'Protected Site';
    siteSub.textContent = 'Blocked automatically for your safety';
    toggleBtn.textContent = 'Blocked';
    toggleBtn.disabled = true;
    return;
  }

  chrome.storage.local.get(['blockedSites'], (res) => {
    const blocked: string[] = Array.isArray(res.blockedSites) ? res.blockedSites : [];
    isAllowed = !blocked.includes(currentHost);
    renderState();
  });
}

function renderState() {
  siteStatus.textContent = isAllowed ? 'Ready on this page' : 'Paused on this site';
  toggleBtn.textContent = isAllowed ? 'Pause Site' : 'Enable Site';
}

toggleBtn.addEventListener('click', () => {
  if (!currentHost) return;
  chrome.storage.local.get(['blockedSites'], (res) => {
    const blocked = new Set<string>(Array.isArray(res.blockedSites) ? res.blockedSites : []);
    if (isAllowed) blocked.add(currentHost);
    else blocked.delete(currentHost);
    chrome.storage.local.set({ blockedSites: [...blocked] }, () => {
      isAllowed = !isAllowed;
      renderState();
    });
  });
});

openDashBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: 'http://localhost:5173' });
});

void init();
