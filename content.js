const hostname = window.location.hostname;

// Default settings
const defaults = {
  removeCopilotElements: true,
  addAdminCenterButton: true,
  copilotOption: 'reorganize',
  useMonochromeIcon: false,
  adminPatterns: ['admin'],
  enableBetteradminBadge: true,
  logToConsole: false
};

chrome.storage.sync.get(defaults, (storedSettings) => {
  const settings = {
    ...defaults,
    ...(storedSettings || {})
  };

  const log = (...args) => {
    if (settings.logToConsole) {
      console.log(...args);
    }
  };

  if (chrome.runtime && chrome.runtime.lastError) {
    console.warn('[Betteradmin] Failed to read storage settings, using defaults:', chrome.runtime.lastError.message);
  }

  if (hostname.includes('admin.cloud.microsoft') || hostname.includes('admin.microsoft.com')) {
    // == ADMIN.CLOUD.MICROSOFT / ADMIN.MICROSOFT.COM LOGIC ==
    if (settings.useMonochromeIcon) {
      const adminObserverForIcon = new MutationObserver(() => {
        applyMonochromeIcons();
      });
      adminObserverForIcon.observe(document.body, { childList: true, subtree: true });
      applyMonochromeIcons();
    }

    if (settings.copilotOption === 'reorganize') {
      log('[Betteradmin] Running Admin portal logic (reordering Copilot/Agents menus)');
      const adminObserver = new MutationObserver(() => {
        reorderNavItems();
      });
      adminObserver.observe(document.body, { childList: true, subtree: true });
      reorderNavItems();
    } else if (settings.copilotOption === 'remove') {
      log('[Betteradmin] Running Admin portal logic (removing Copilot/Agents menus)');
      const adminObserver = new MutationObserver(() => {
        removeNavItems();
      });
      adminObserver.observe(document.body, { childList: true, subtree: true });
      removeNavItems();
    } else {
      log('[Betteradmin] Admin portal logic disabled (no change selected)');
    }

    function reorderNavItems() {
      const setupLink = document.querySelector('[name="Setup"]');
      const copilotBtn = document.querySelector('[name="Copilot"]');
      const agentsBtn = document.querySelector('[name="Agents"]');
      
      if (setupLink && copilotBtn && agentsBtn) {
        const setupLi = setupLink.closest('li[role="presentation"]');
        const copilotLi = copilotBtn.closest('li[role="presentation"]');
        const agentsLi = agentsBtn.closest('li[role="presentation"]');
        
        if (setupLi && copilotLi && agentsLi) {
          const parentUl = setupLi.parentNode;
          
          if (setupLi.nextSibling !== copilotLi) {
            parentUl.insertBefore(copilotLi, setupLi.nextSibling);
          }
          
          if (copilotLi.nextSibling !== agentsLi) {
            parentUl.insertBefore(agentsLi, copilotLi.nextSibling);
          }
        }
      }
    }

    function removeNavItems() {
        const copilotBtn = document.querySelector('[name="Copilot"]');
        const agentsBtn = document.querySelector('[name="Agents"]');

        if (copilotBtn) {
            const copilotLi = copilotBtn.closest('li[role="presentation"]');
            if (copilotLi) copilotLi.remove();
        }
        if (agentsBtn) {
            const agentsLi = agentsBtn.closest('li[role="presentation"]');
            if (agentsLi) agentsLi.remove();
        }
    }

    function applyMonochromeIcons() {
      const colorIconUrl = 'https://res.cdn.office.net/admincenter/admin-content/images/copilot/ic_fluent_copilot_16_color_middle.svg';
      const regularIconUrl = 'https://res.cdn.office.net/admincenter/admin-content/images/copilot/ic_fluent_copilot_16_regular.svg';

      document.querySelectorAll(`img[src="${colorIconUrl}"]`).forEach((img) => {
        img.src = regularIconUrl;
      });

      const usersIcon = document.querySelector('button[name="Benutzer"] i[data-icon-name="Contact"], button[name="Users"] i[data-icon-name="Contact"]');
      const usersIconClass = usersIcon ? usersIcon.className : '';
      const usersGlyph = usersIcon && usersIcon.textContent ? usersIcon.textContent : '';

      document.querySelectorAll('button[name="Agents"] i[data-icon-name="AgentsDefaultColorMode"], button[data-value="AgentsNode"] i[data-icon-name="AgentsDefaultColorMode"]').forEach((icon) => {
        icon.setAttribute('data-icon-name', 'Contact');
        if (usersIconClass) {
          icon.className = usersIconClass;
        }
        icon.textContent = usersGlyph;
      });
    }

  } else {
    // == M365.CLOUD.MICROSOFT LOGIC ==
    let userIsAdmin = false;
    let userChecked = false;

    function removeAnnoyingElements() {
      if (settings.removeCopilotElements) {
        // Pattern 1: Any element with fai-CopilotNavItem class (ignores random extra classes)
        document.querySelectorAll('.fai-CopilotNavItem:not(footer *)').forEach(el => el.remove());

        // Pattern 2: Any element with fai-SplitCopilotNavCategoryItem
        document.querySelectorAll('.fai-SplitCopilotNavCategoryItem:not(footer *)').forEach(el => el.remove());

        // Pattern 3: Any element with fai-CopilotNavSubItemGroup as part of its classes
        document.querySelectorAll('.fai-CopilotNavSubItemGroup:not(footer *)').forEach(el => el.remove());

        // Pattern 4: Any element with fai-SplitCopilotNavItem
        document.querySelectorAll('.fai-SplitCopilotNavItem:not(footer *)').forEach(el => el.remove());

        // Pattern 5: Div with mystery class containing specific exact text
        const targetText = "No chats yet. Once you start chatting, you can return to past conversations here.";
        
        // XPath is great for searching elements by their exact matching text text
        const xpath = `//div[contains(text(), '${targetText}')]`;
        const result = document.evaluate(xpath, document, null, XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE, null);
        
        for (let i = 0; i < result.snapshotLength; i++) {
          const node = result.snapshotItem(i);
          if (node) {
            node.remove();
          }
        }
      }
    }

    // Since m365.cloud.microsoft is a Single Page Application (SPA) usually built with React (Fluent UI),
    // the DOM changes dynamically. A MutationObserver ensures we catch and remove the elements as they appear.
    const observer = new MutationObserver(() => {
      checkAndApplyModifications();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Run the script initially
    checkAndApplyModifications();

    function checkAndApplyModifications() {
      if (userChecked && !userIsAdmin) {
        return;
      }

      log('[Betteradmin] checkAndApplyModifications triggered');
      if (!userChecked) {
        const avatar = document.getElementById('user-account-avatar');
        const usernameElement = document.querySelector('.___1vvmd7o.fvpqvc') || 
                                document.querySelector('span.fui-Text[class*="fvpqvc"]');
        const avatarLabel = avatar ? avatar.getAttribute('aria-label') : null;
        const spanText = usernameElement ? usernameElement.textContent : null;

        const currentName = avatarLabel || spanText;
        log('[Betteradmin] Name check - avatarLabel:', avatarLabel, 'spanText:', spanText, 'currentName:', currentName);
        
        if (currentName && currentName.trim() !== '') {
          log('[Betteradmin] Name found in DOM, evaluating admin status:', currentName);
          userChecked = true;
          
          const adminPatterns = Array.isArray(settings.adminPatterns) && settings.adminPatterns.length > 0
            ? settings.adminPatterns
            : defaults.adminPatterns;
          const pattern = new RegExp(adminPatterns.join('|'), 'i');
          if (pattern.test(currentName)) {
            log('[Betteradmin] User matches admin pattern');
            userIsAdmin = true;
          } else {
            log('[Betteradmin] User does NOT match admin pattern');
          }
        } else {
           log('[Betteradmin] Name element not yet found or empty in DOM');
        }
      }

      if (userIsAdmin) {
        log('[Betteradmin] Running modifications for admin user');
        removeAnnoyingElements();
        if (settings.addAdminCenterButton) {
          addAdminApp();
        }
        if (settings.enableBetteradminBadge) {
          addBetterAdminBadge();
        }
      } else if (userChecked && !userIsAdmin) {
        log('[Betteradmin] Modifications intentionally skipped - User does not match admin pattern. Disconnecting observer.');
        observer.disconnect();
      }
    }

    function addBetterAdminBadge() {
      if (document.getElementById('betteradmin-badge')) return;
      const badge = document.createElement('div');
      badge.id = 'betteradmin-badge';
      badge.textContent = 'betteradmin';
      badge.style.position = 'fixed';
      badge.style.bottom = '10px';
      badge.style.right = '10px';
      badge.style.backgroundColor = '#0078d4';
      badge.style.color = '#ffffff';
      badge.style.padding = '4px 8px';
      badge.style.borderRadius = '4px';
      badge.style.zIndex = '999999';
      badge.style.fontSize = '12px';
      badge.style.fontFamily = 'Segoe UI, system-ui, sans-serif';
      badge.style.fontWeight = '600';
      badge.style.pointerEvents = 'none';
      badge.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
      document.body.appendChild(badge);
    }

    function addAdminApp() {
      if (document.getElementById('custom-admin-app-injected')) return;
      
      const avatar = document.getElementById('user-account-avatar');
      const userAccountDiv = avatar ? (avatar.closest('div[role="button"]') || avatar.parentElement) : null;

      if (userAccountDiv) {
        const parentContainer = userAccountDiv.closest('.f1869bpl') || userAccountDiv.parentElement;
        
        const adminAppWrapper = document.createElement('div');
        adminAppWrapper.id = 'custom-admin-app-injected';
        adminAppWrapper.className = '___wtlqzf0 f22iagw f1vx9l62 fly5x3f';
        adminAppWrapper.style.marginBottom = '4px';
        adminAppWrapper.style.marginLeft = '14px'

        
        adminAppWrapper.innerHTML = `
          <div class="___1wrve8k f1869bpl f1ed2af7 f1jlhsmd">
            <div class="fui-SplitNavItem rdi7s9k fai-SplitCopilotNavItem ___iz5m170 f22iagw fx80lhs f1q9h2pe fav0uz0 f19jm9xf fgusgyc f1c21dwh fnsygzv f1e9ux7i f1dklqqu fijj5pr f8z0t4e f9ueil3 f1g2hb8n fpq6je fgj9um3 f1wt32pr f88035w f1vw0dc1 fdjchpz ffzqony f1itmrd4 f13zzwlg f20i6u2 f17d2ixz f1ytvarz f1l5mn7i fs2w5ri f922n81 fj899wm f1kshj10 f1n0559a f1d3bcq fan4h4x fxswd74 f22vzis f186lxce fh5uuv5 f1howbrz feqgglu fagmohq fp5re40 fnabf16 f1ea8zge f1z6g3t fbxey4y f1a5t2fm f5b0wb2 frf4isz f1x8kjze f1gndchq f1m96iie f1au55t3 f1tttl15 f118c0z5 fy77jfu f1j38v94 fmwneaf f11qg13a f1tu7fw2 f1h3pf6c fgl3lie flnak74 fu7m228 fqjtnkl f152zu8w fjt6ked">
              <button id="custom-admin-button" style="--fai-CopilotNav--item-level: 1; cursor: pointer; border: none; background: transparent; width: 100%; text-align: left; padding: 0;" type="button" class="fui-NavItem rdi7s9k fai-CopilotNavItem fui-SplitNavItem__navItem fai-SplitCopilotNavItem__navItem ___1lffyq0 f1wt32pr f1c21dwh f1jmzt9b f19v1juz f1d5c9gj fhjk7ev faqewft f3bhgqh f1dklqqu flv56x5 fkfq4zb fgokp8y f42vlce f9ql6rf f1smhyq3 fnwyq0v fgj9um3 flvvhsy f1564nw5 f1dyy5p1 f1qhzffs f1n9h6hh ft1hn21 f16ozfr8 fnmo9f5 f2gx7dn f14am6xz fldhul7 f22iagw f1cxpek8 f1ub7u0d f1o700av f10pi13n f1s9ku6b fy77jfu f1j38v94 fmwneaf f11qg13a f1tu7fw2 f1h3pf6c fgl3lie flnak74 fu7m228 fqjtnkl f152zu8w fjt6ked" aria-label="Admin">
                <span class="fui-NavItem__icon fai-CopilotNavItem__icon ___li6d7s0 ftuwxu6 fngvled f16gbxbe f11u7vat f122n59 f4d9j23 f1a3p1vp f1uiug86 fa84yhz f16u1re f1jsjwoh f8bsbmo f64fuq3 fjamq6b fdwkn7u f1bgs6f5 f1076t9l fog5vlc f1et2bnz f14dlc2f fl0dv36">
                  <img src="https://res.cdn.office.net/midgard/versionless/fluentui-resources/1.1.6/assets/brand-icons/product/svg/admin_24x1.svg" alt="" style="width: 20px; height: 20px;">
                </span>
                <span class="___w4mh280 f1a3p1vp f1cmbuwj fz5stix">Admin</span>
              </button>
            </div>
          </div>
        `;

        parentContainer.parentNode.insertBefore(adminAppWrapper, parentContainer);

        const adminBtn = adminAppWrapper.querySelector('#custom-admin-button');
        if (adminBtn) {
          adminBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.open('https://admin.microsoft.com/', '_blank');
          });
        }
      }
    }
  }
});