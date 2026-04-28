// Saves options to chrome.storage
function save_options() {
  const removeCopilotElements = document.getElementById('removeCopilotElements').checked;
  const addAdminCenterButton = document.getElementById('addAdminCenterButton').checked;
  const useMonochromeIcon = document.getElementById('useMonochromeIcon').checked;
  const selectedCopilotOption = document.querySelector('input[name="copilotOption"]:checked');
  const copilotOption = selectedCopilotOption ? selectedCopilotOption.value : 'reorganize';
  const enableBetteradminBadge = document.getElementById('enableBetteradminBadge').checked;
  const logToConsole = document.getElementById('logToConsole').checked;
  
  const patterns = [];
  document.querySelectorAll('.pattern-item span').forEach(el => {
    patterns.push(el.textContent);
  });

  chrome.storage.sync.set({
    removeCopilotElements: removeCopilotElements,
    addAdminCenterButton: addAdminCenterButton,
    useMonochromeIcon: useMonochromeIcon,
    copilotOption: copilotOption,
    adminPatterns: patterns,
    enableBetteradminBadge: enableBetteradminBadge,
    logToConsole: logToConsole
  }, function() {
    // Update status to let user know options were saved.
    const status = document.getElementById('status');
    status.textContent = 'Options saved.';
    setTimeout(function() {
      status.textContent = '';
    }, 1500);
  });
}

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
function restore_options() {
  const defaultItems = {
    removeCopilotElements: true,
    addAdminCenterButton: true,
    copilotOption: 'reorganize',
    useMonochromeIcon: false,
    adminPatterns: ['admin'], // Default pattern
    enableBetteradminBadge: true,
    logToConsole: false
  };

  chrome.storage.sync.get(defaultItems, function(storedItems) {
    const items = {
      ...defaultItems,
      ...(storedItems || {})
    };

    if (chrome.runtime && chrome.runtime.lastError) {
      console.warn('[Betteradmin] Failed to read saved options, using defaults:', chrome.runtime.lastError.message);
    }

    document.getElementById('removeCopilotElements').checked = items.removeCopilotElements;
    document.getElementById('addAdminCenterButton').checked = items.addAdminCenterButton;
    document.getElementById('useMonochromeIcon').checked = items.useMonochromeIcon;
    const copilotRadio = document.querySelector(`input[name="copilotOption"][value="${items.copilotOption}"]`)
      || document.querySelector('input[name="copilotOption"][value="reorganize"]');
    if (copilotRadio) {
      copilotRadio.checked = true;
    }
    document.getElementById('enableBetteradminBadge').checked = items.enableBetteradminBadge;
    document.getElementById('logToConsole').checked = items.logToConsole;
    
    const patternsList = document.getElementById('patterns-list');
    patternsList.innerHTML = ''; // Clear existing
    items.adminPatterns.forEach(pattern => {
      addPatternToList(pattern);
    });
  });
}

function addPatternToList(pattern) {
  const patternsList = document.getElementById('patterns-list');
  
  const item = document.createElement('div');
  item.className = 'pattern-item';
  
  const text = document.createElement('span');
  text.textContent = pattern;
  item.appendChild(text);
  
  const removeBtn = document.createElement('button');
  removeBtn.className = 'remove-pattern-btn';
  removeBtn.textContent = 'Remove';
  removeBtn.addEventListener('click', function() {
    item.remove();
  });
  item.appendChild(removeBtn);
  
  patternsList.appendChild(item);
}

document.addEventListener('DOMContentLoaded', restore_options);
document.getElementById('save').addEventListener('click', save_options);

document.getElementById('add-pattern-btn').addEventListener('click', function() {
  const newPatternInput = document.getElementById('new-pattern');
  const newPattern = newPatternInput.value.trim();
  if (newPattern) {
    addPatternToList(newPattern);
    newPatternInput.value = '';
  }
});
