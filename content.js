/**
 * LinkedIn Search Refiner (Dynamic Selector Fix)
 */

let activeMinYears = 0;
let isPanelOpen = false;

/**
 * Finds target candidate result cards on modern LinkedIn layouts
 */
function getCandidateCards() {
  // Method 1: Target list items containing profile links
  const profileLinks = document.querySelectorAll('a[href*="/in/"]');
  const cardsSet = new Set();

  profileLinks.forEach((link) => {
    // Traverse upward to locate the parent container block
    const card = link.closest('li') || link.closest('div[data-chameleon-result-urn]');
    if (card) {
      cardsSet.add(card);
    }
  });

  return Array.from(cardsSet);
}

/**
 * Extracts experience parameters from raw element text
 */
function parseExperienceFromText(text) {
  if (!text) return 0;

  // Pattern 1: Direct numbers before "years/yrs" (e.g., "5+ years", "3 yrs")
  const directPattern = text.match(/(\d+)\+?\s*(?:years?|yrs?)/i);
  if (directPattern) {
    return parseInt(directPattern[1], 10);
  }

  // Pattern 2: Date ranges (e.g., "2019 - Present" or "2015 - 2020")
  const datePattern = text.match(/\b(19\d\d|20\d\d)\s*[-–—]\s*(Present|(?:19\d\d|20\d\d))\b/i);
  if (datePattern) {
    const startYear = parseInt(datePattern[1], 10);
    const endRaw = datePattern[2].toLowerCase();
    const endYear = endRaw === 'present' ? new Date().getFullYear() : parseInt(endRaw, 10);
    return Math.max(0, endYear - startYear);
  }

  return 0;
}

/**
 * Executes filtering on candidate nodes
 */
function applyPassiveFilter() {
  const cards = getCandidateCards();
  let hiddenCount = 0;

  console.log(`[LinkedIn Refiner] Located ${cards.length} candidate card(s) on current page.`);

  cards.forEach((card) => {
    const combinedText = card.textContent || '';
    const calculatedYears = parseExperienceFromText(combinedText);

    if (activeMinYears > 0 && calculatedYears < activeMinYears) {
      card.style.display = 'none';
      card.setAttribute('data-refiner-hidden', 'true');
      hiddenCount++;
    } else {
      card.style.display = '';
      card.removeAttribute('data-refiner-hidden');
    }
  });

  updateCounterDisplay(hiddenCount, cards.length);
}

/**
 * Injects Shadow DOM User Interface
 */
function createStealthUI() {
  if (document.getElementById('linkedin-refiner-host')) return;

  const host = document.createElement('div');
  host.id = 'linkedin-refiner-host';
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      :host {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 999999;
        font-family: -apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      
      .launcher-btn {
        background: #0a66c2;
        color: #ffffff;
        border: none;
        border-radius: 20px;
        padding: 10px 16px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .panel {
        display: none;
        background: #ffffff;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        padding: 14px;
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
        flex-direction: column;
        gap: 10px;
        width: 220px;
        margin-bottom: 8px;
      }

      .panel.open {
        display: flex;
      }

      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 13px;
        font-weight: 700;
        color: #333;
      }

      .close-btn {
        background: transparent;
        border: none;
        font-size: 16px;
        cursor: pointer;
        color: #666;
      }

      .input-group {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      label {
        font-size: 12px;
        color: #555;
      }

      input[type="number"] {
        width: 60px;
        padding: 5px;
        border: 1px solid #ccc;
        border-radius: 4px;
        font-size: 13px;
        text-align: center;
      }

      .apply-btn {
        background: #0a66c2;
        color: white;
        border: none;
        border-radius: 4px;
        padding: 7px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        width: 100%;
      }

      .apply-btn:hover {
        background: #004182;
      }

      .status {
        font-size: 11px;
        color: #666;
        border-top: 1px solid #f0f0f0;
        padding-top: 6px;
        text-align: center;
      }
    </style>

    <div class="panel" id="filter-panel">
      <div class="header">
        <span>Filter Experience</span>
        <button class="close-btn" id="close-panel">✕</button>
      </div>
      <div class="input-group">
        <label for="min-exp">Min Years:</label>
        <input type="number" id="min-exp" min="0" max="40" value="0" />
      </div>
      <button class="apply-btn" id="apply-btn">Apply Filter</button>
      <div class="status" id="status-text">Filter Inactive</div>
    </div>

    <button class="launcher-btn" id="toggle-btn">
      🔍 Refine Results
    </button>
  `;

  const toggleBtn = shadow.querySelector('#toggle-btn');
  const closeBtn = shadow.querySelector('#close-panel');
  const panel = shadow.querySelector('#filter-panel');
  const applyBtn = shadow.querySelector('#apply-btn');
  const input = shadow.querySelector('#min-exp');

  const togglePanel = () => {
    isPanelOpen = !isPanelOpen;
    if (isPanelOpen) {
      panel.classList.add('open');
      input.focus();
    } else {
      panel.classList.remove('open');
    }
  };

  toggleBtn.addEventListener('click', togglePanel);
  closeBtn.addEventListener('click', togglePanel);

  const handleApply = () => {
    activeMinYears = parseInt(input.value, 10) || 0;
    applyPassiveFilter();
  };

  applyBtn.addEventListener('click', handleApply);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleApply();
    }
  });
}

function updateCounterDisplay(hidden, total) {
  const host = document.getElementById('linkedin-refiner-host');
  if (!host || !host.shadowRoot) return;
  const statusEl = host.shadowRoot.querySelector('#status-text');

  if (statusEl) {
    if (activeMinYears === 0) {
      statusEl.textContent = `${total} candidates detected`;
    } else {
      statusEl.textContent = `Hiding ${hidden} of ${total} results`;
    }
  }
}

// Observe DOM updates for dynamic search results
let debounceTimer = null;
const observer = new MutationObserver(() => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    if (activeMinYears > 0) {
      applyPassiveFilter();
    }
  }, 400);
});

function init() {
  createStealthUI();
  // Brief delay to allow initial SPA page rendering
  setTimeout(applyPassiveFilter, 1000);
  observer.observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
  init();
} else {
  document.addEventListener('DOMContentLoaded', init);
}