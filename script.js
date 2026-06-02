/* ==============================
   SnapLink — Core Logic
   ============================== */

(function () {
  'use strict';

  // ---- DOM References ----
  const toastContainer = document.getElementById('toastContainer');
  const STORAGE_KEY = 'snaplink_links';
  let links = loadLinks();

  // ---- Utils ----
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function loadLinks() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveLinks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
    } catch {
      showToast('Storage full — cannot save');
    }
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 2100);
  }

  function getFaviconUrl(url) {
    try {
      const { hostname } = new URL(url);
      return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
    } catch {
      return null;
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ---- Haptic Feedback ----
  function haptic(type) {
    if (!navigator.vibrate) return;
    const patterns = { light: 10, medium: 20, error: [50, 30, 50] };
    navigator.vibrate(patterns[type] || 10);
  }

  // ====================================
  // MAIN PAGE LOGIC
  // ====================================
  {
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');
    const linksList = document.getElementById('linksList');
    const emptyState = document.getElementById('emptyState');
    const deleteModal = document.getElementById('deleteModal');
    const deleteConfirmBtn = document.getElementById('deleteConfirmBtn');
    const deleteCancelBtn = document.getElementById('deleteCancelBtn');
    const pullIndicator = document.getElementById('pullIndicator');

    // Bottom sheet elements
    const fabBtn = document.getElementById('fabBtn');
    const sheetOverlay = document.getElementById('addSheetOverlay');
    const sheetForm = document.getElementById('sheetForm');
    const sheetUsername = document.getElementById('sheetUsername');
    const sheetUrl = document.getElementById('sheetUrl');
    const sheetFavorite = document.getElementById('sheetFavorite');
    const sheetSubmitBtn = document.getElementById('sheetSubmitBtn');
    const sheetCancelBtn = document.getElementById('sheetCancelBtn');
    const sheetTitle = document.querySelector('.sheet__title');
    const sheet = document.querySelector('.sheet');
    const sheetHandle = document.getElementById('sheetHandle');

    let editingId = null;
    let pendingDeleteId = null;

    // ---- Ripple Effect ----
    function createRipple(e, host) {
      const rect = host.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      host.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    }

    document.addEventListener('pointerdown', (e) => {
      const host = e.target.closest('.ripple-host');
      if (host) createRipple(e, host);
    });

    // ---- Pull to Refresh ----
    let pullStartY = 0;
    let pullCurrentY = 0;
    let isPulling = false;
    let isRefreshing = false;
    const pullThreshold = 60;

    const linksSection = document.querySelector('.links-section');

    linksSection.addEventListener('touchstart', (e) => {
      if (isRefreshing) return;
      if (document.documentElement.scrollTop > 0) return;
      pullStartY = e.touches[0].clientY;
      isPulling = true;
    }, { passive: true });

    linksSection.addEventListener('touchmove', (e) => {
      if (!isPulling || isRefreshing) return;
      pullCurrentY = e.touches[0].clientY - pullStartY;
      if (pullCurrentY > 0 && document.documentElement.scrollTop <= 0) {
        const progress = Math.min(pullCurrentY / pullThreshold, 1);
        pullIndicator.style.height = Math.min(pullCurrentY * 0.5, 60) + 'px';
        const spinner = pullIndicator.querySelector('.pull-spinner');
        if (spinner) spinner.style.transform = `rotate(${progress * 360}deg)`;
      }
    }, { passive: true });

    linksSection.addEventListener('touchend', () => {
      if (!isPulling) return;
      isPulling = false;
      if (pullCurrentY > pullThreshold && !isRefreshing) {
        isRefreshing = true;
        pullIndicator.classList.add('is-pulling', 'is-refreshing');
        haptic('medium');
        setTimeout(() => {
          links = loadLinks();
          renderLinks(searchInput.value);
          pullIndicator.classList.remove('is-pulling', 'is-refreshing');
          pullIndicator.style.height = '';
          isRefreshing = false;
          showToast('Refreshed');
        }, 600);
      } else {
        pullIndicator.style.height = '';
      }
      pullCurrentY = 0;
    });

    // ---- Long Press on Card ----
    function setupLongPress(card, link) {
      let longPressTimer = null;
      let moved = false;

      card.addEventListener('touchstart', (e) => {
        if (e.target.closest('.btn-more') || e.target.closest('.link-card__menu')) return;
        moved = false;
        longPressTimer = setTimeout(() => {
          if (!moved) {
            haptic('medium');
            const menu = card.querySelector('.link-card__menu');
            const moreBtn = card.querySelector('.btn-more');
            closeAllMenus();
            menu.hidden = false;
            card.classList.add('is-active');
            requestAnimationFrame(() => positionMenu(menu, moreBtn));
            moreBtn.setAttribute('aria-expanded', 'true');
          }
        }, 500);
      }, { passive: true });

      card.addEventListener('touchmove', (e) => {
        if (longPressTimer) {
          moved = true;
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
      }, { passive: true });

      card.addEventListener('touchend', () => {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
      });
    }

    function positionMenu(menu, button) {
      const btnRect = button.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();

      const spaceBelow = window.innerHeight - btnRect.bottom;
      const spaceAbove = btnRect.top;

      if (spaceBelow < menuRect.height + 8 && spaceAbove > spaceBelow) {
        menu.style.top = 'auto';
        menu.style.bottom = 'calc(100% + 4px)';
      } else {
        menu.style.bottom = 'auto';
        menu.style.top = 'calc(100% + 4px)';
      }
      menu.style.right = '0';
      menu.style.left = 'auto';
    }

    function closeMenu(menu, button) {
      menu.hidden = true;
      menu.style.top = '';
      menu.style.bottom = '';
      menu.style.left = '';
      menu.style.right = '';
      const card = menu.closest('.link-card');
      if (card) card.classList.remove('is-active');
      if (button) button.setAttribute('aria-expanded', 'false');
    }

    function closeAllMenus() {
      document.querySelectorAll('.link-card__menu:not([hidden])').forEach((m) => {
        closeMenu(m, m.previousElementSibling);
      });
    }

    function matchesSearch(link, query) {
      const q = query.toLowerCase();
      return (
        link.username.toLowerCase().includes(q) ||
        link.url.toLowerCase().includes(q) ||
        (link.category && link.category.toLowerCase().includes(q))
      );
    }

    function renderLinks(filter = '') {
      const query = filter.trim();
      const filtered = query
        ? links.filter((l) => matchesSearch(l, query))
        : links;

      // Sort: favorites first, then by creation date (newest first)
      const sorted = [...filtered].sort((a, b) => {
        if (a.favorite !== b.favorite) return b.favorite ? 1 : -1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      linksList.innerHTML = '';
      emptyState.hidden = sorted.length !== 0;

      sorted.forEach((link, index) => {
        const card = createLinkCard(link);
        card.style.animationDelay = `${index * 0.05}s`;
        linksList.appendChild(card);
      });
    }

    function createLinkCard(link) {
      const card = document.createElement('div');
      card.className = 'link-card';
      card.dataset.id = link.id;

      const faviconUrl = getFaviconUrl(link.url);
      const faviconHtml = faviconUrl
        ? `<img src="${faviconUrl}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><svg class="globe-icon" style="display:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`
        : `<svg class="globe-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

      const usernameClass = link.favorite ? 'link-card__username is-favorite' : 'link-card__username';

      card.innerHTML = `
        <div class="link-card__fav-bg">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        </div>
        <div class="link-card__delete-bg">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </div>
        <div class="link-card__content">
          <div class="link-card__favicon">${faviconHtml}</div>
          <div class="link-card__info">
            <div class="${usernameClass}">${escapeHtml(link.username)}</div>
            <div class="link-card__url">${escapeHtml(link.url)}</div>
          </div>
          <div class="link-card__actions">
            <button type="button" class="btn-more" title="More options" aria-label="More options" aria-haspopup="true" aria-expanded="false">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="5" r="1.5"></circle>
                <circle cx="12" cy="12" r="1.5"></circle>
                <circle cx="12" cy="19" r="1.5"></circle>
              </svg>
            </button>
            <div class="link-card__menu" hidden role="menu">
              <button type="button" class="menu-item menu-item--copy ripple-host" role="menuitem">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy
              </button>
              <button type="button" class="menu-item menu-item--open ripple-host" role="menuitem">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
                Open
              </button>
              <button type="button" class="menu-item menu-item--edit ripple-host" role="menuitem">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                Edit
              </button>
              <button type="button" class="menu-item menu-item--delete ripple-host" role="menuitem">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
                Delete
              </button>
            </div>
          </div>
        </div>
      `;

      // ---- Swipe gesture (left=delete, right=favorite) ----
      const content = card.querySelector('.link-card__content');
      const deleteBg = card.querySelector('.link-card__delete-bg');
      let startX = 0;
      let startY = 0;
      let currentX = 0;
      let isSwiping = false;
      let axisLocked = false;
      let axisIsHorizontal = false;
      let hasTriggeredHaptic = false;
      const swipeThreshold = -80;
      const favThreshold = 80;

      content.addEventListener('touchstart', (e) => {
        if (e.target.closest('.btn-more') || e.target.closest('.link-card__menu')) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        currentX = 0;
        isSwiping = true;
        axisLocked = false;
        axisIsHorizontal = false;
        hasTriggeredHaptic = false;
        card.classList.add('is-swiping');
        content.style.transition = 'none';
      }, { passive: true });

      content.addEventListener('touchmove', (e) => {
        if (!isSwiping) return;
        const x = e.touches[0].clientX;
        const y = e.touches[0].clientY;
        const dx = x - startX;
        const dy = y - startY;

        // Axis lock: determine direction on first significant move
        if (!axisLocked && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          axisLocked = true;
          axisIsHorizontal = Math.abs(dx) > Math.abs(dy);
        }

        if (!axisLocked || !axisIsHorizontal) return;

        currentX = dx;

        if (currentX < 0) {
          // Swipe left — delete
          let translateX = currentX;
          if (currentX < swipeThreshold) {
            translateX = swipeThreshold + (currentX - swipeThreshold) * 0.2;
          }
          content.style.transform = `translateX(${translateX}px)`;

          const progress = Math.min(1, Math.abs(currentX) / Math.abs(swipeThreshold));
          deleteBg.style.opacity = progress;

          if (currentX < swipeThreshold && !hasTriggeredHaptic) {
            haptic('medium');
            hasTriggeredHaptic = true;
          }

          if (currentX < -30) {
            card.classList.add('swipe-revealed');
          } else {
            card.classList.remove('swipe-revealed');
          }
          card.classList.remove('fav-revealed');
        } else if (currentX > 0) {
          // Swipe right — favorite
          let translateX = currentX;
          if (currentX > favThreshold) {
            translateX = favThreshold + (currentX - favThreshold) * 0.2;
          }
          content.style.transform = `translateX(${translateX}px)`;

          const favBg = card.querySelector('.link-card__fav-bg');
          const progress = Math.min(1, currentX / favThreshold);
          favBg.style.opacity = progress;

          if (currentX > favThreshold && !hasTriggeredHaptic) {
            haptic('medium');
            hasTriggeredHaptic = true;
          }

          if (currentX > 30) {
            card.classList.add('fav-revealed');
          } else {
            card.classList.remove('fav-revealed');
          }
          card.classList.remove('swipe-revealed');
        }
      }, { passive: true });

      content.addEventListener('touchend', () => {
        if (!isSwiping) return;
        isSwiping = false;
        card.classList.remove('is-swiping');

        // Spring-back transition
        content.style.transition = 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';

        if (currentX < swipeThreshold) {
          // Trigger delete
          content.style.transform = `translateX(-100%)`;
          deleteBg.style.opacity = 1;
          setTimeout(() => promptDelete(link.id), 250);
        } else if (currentX > favThreshold) {
          // Toggle favorite
          link.favorite = !link.favorite;
          saveLinks();
          haptic('medium');
          renderLinks(searchInput.value);
          showToast(link.favorite ? 'Added to favorites' : 'Removed from favorites');
        } else {
          // Spring back
          content.style.transform = '';
          deleteBg.style.opacity = 0;
          card.querySelector('.link-card__fav-bg').style.opacity = 0;
          card.classList.remove('swipe-revealed', 'fav-revealed');
        }
        currentX = 0;
      });

      // Long press
      setupLongPress(card, link);

      // Dots menu toggle
      const moreBtn = card.querySelector('.btn-more');
      const menu = card.querySelector('.link-card__menu');

      moreBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        haptic('light');
        const shouldOpen = menu.hidden;
        closeAllMenus();
        if (shouldOpen) {
          menu.hidden = false;
          card.classList.add('is-active');
          requestAnimationFrame(() => positionMenu(menu, moreBtn));
          moreBtn.setAttribute('aria-expanded', 'true');
        } else {
          closeMenu(menu, moreBtn);
        }
      });

      // Menu item actions
      card.querySelector('.menu-item--copy').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        haptic('light');
        closeMenu(menu, moreBtn);
        copyLink(link);
      });
      card.querySelector('.menu-item--open').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        haptic('light');
        closeMenu(menu, moreBtn);
        openLink(link);
      });
      card.querySelector('.menu-item--edit').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        haptic('light');
        closeMenu(menu, moreBtn);
        startEdit(link);
      });
      card.querySelector('.menu-item--delete').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        haptic('light');
        closeMenu(menu, moreBtn);
        promptDelete(link.id);
      });

      return card;
    }

    // ---- Actions ----
    function copyLink(link) {
      navigator.clipboard.writeText(link.url).then(
        () => { haptic('medium'); showToast('Copied'); },
        () => { haptic('error'); showToast('Copy failed'); }
      );
    }

    function openLink(link) {
      window.open(link.url, '_blank', 'noopener');
    }

    function startEdit(link) {
      editingId = link.id;
      sheetUsername.value = link.username;
      sheetUrl.value = link.url;
      sheetFavorite.checked = link.favorite;
      sheetTitle.textContent = 'Edit Link';
      sheetSubmitBtn.textContent = 'Update Link';
      sheetOverlay.hidden = false;
      sheet.classList.remove('sheet--closing');
      sheetOverlay.classList.remove('sheet-overlay--closing');
    }

    function resetSheet() {
      editingId = null;
      sheetForm.reset();
      sheetTitle.textContent = 'Add Link';
      sheetSubmitBtn.textContent = 'Save Link';
    }

    function openAddSheet() {
      resetSheet();
      sheetOverlay.hidden = false;
      sheet.classList.remove('sheet--closing');
      sheetOverlay.classList.remove('sheet-overlay--closing');
      setTimeout(() => sheetUsername.focus(), 400);
    }

    function closeSheet() {
      sheetOverlay.classList.add('sheet-overlay--closing');
      sheet.classList.add('sheet--closing');
      sheet.addEventListener('animationend', function handler(e) {
        if (e.target !== sheet) return;
        sheet.removeEventListener('animationend', handler);
        sheetOverlay.hidden = true;
        sheet.style.transform = '';
        sheet.classList.remove('sheet--closing');
        sheetOverlay.classList.remove('sheet-overlay--closing');
        resetSheet();
      });
    }

    function deleteLink(id) {
      const card = document.querySelector(`.link-card[data-id="${id}"]`);
      if (card) {
        card.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        card.style.opacity = '0';
        card.style.transform = 'scale(0.9)';
        card.style.marginTop = `-${card.offsetHeight}px`;
        setTimeout(() => {
          links = links.filter((l) => l.id !== id);
          saveLinks();
          renderLinks(searchInput.value);
          haptic('medium');
          showToast('Link deleted');
        }, 300);
      } else {
        links = links.filter((l) => l.id !== id);
        saveLinks();
        renderLinks(searchInput.value);
        haptic('medium');
        showToast('Link deleted');
      }
    }

    function promptDelete(id) {
      pendingDeleteId = id;
      deleteModal.hidden = false;
    }

    function addLinkFromSheet(username, url, favorite) {
      const link = {
        id: generateId(),
        username: username.trim(),
        url: url.trim(),
        category: '',
        favorite,
        createdAt: new Date().toISOString(),
      };
      links.unshift(link);
      saveLinks();
      renderLinks(searchInput.value);
      haptic('medium');
      showToast('Link saved!');
    }

    function updateLinkFromSheet(id, username, url, favorite) {
      const link = links.find((l) => l.id === id);
      if (!link) return;
      link.username = username.trim();
      link.url = url.trim();
      link.favorite = favorite;
      saveLinks();
      renderLinks(searchInput.value);
      haptic('medium');
      showToast('Link updated!');
    }

    // ---- Event Handlers ----
    searchInput.addEventListener('input', () => {
      searchClear.hidden = !searchInput.value;
      renderLinks(searchInput.value);
    });

    searchClear.addEventListener('click', () => {
      haptic('light');
      searchInput.value = '';
      searchClear.hidden = true;
      renderLinks('');
      searchInput.focus();
    });

    // FAB click — open bottom sheet
    fabBtn.addEventListener('click', () => {
      haptic('light');
      openAddSheet();
    });

    // Bottom sheet form submit
    sheetForm.addEventListener('submit', (e) => {
      e.preventDefault();

      if (!sheetForm.reportValidity()) {
        haptic('error');
        return;
      }

      const username = sheetUsername.value;
      const url = sheetUrl.value;
      const favorite = sheetFavorite.checked;

      if (editingId) {
        updateLinkFromSheet(editingId, username, url, favorite);
      } else {
        addLinkFromSheet(username, url, favorite);
      }

      closeSheet();
    });

    // Sheet Drag to Close — only from handle
    let sheetStartY = 0;
    let sheetCurrentY = 0;
    let isDraggingSheet = false;

    sheetHandle.addEventListener('touchstart', (e) => {
      sheetStartY = e.touches[0].clientY;
      isDraggingSheet = true;
      sheet.style.transition = 'none';
    }, { passive: true });

    sheet.addEventListener('touchstart', (e) => {
      if (e.target === sheetHandle || e.target.closest('.sheet__handle')) return;
      if (sheet.scrollTop === 0) {
        sheetStartY = e.touches[0].clientY;
        isDraggingSheet = true;
        sheet.style.transition = 'none';
      }
    }, { passive: true });

    sheet.addEventListener('touchmove', (e) => {
      if (!isDraggingSheet) return;
      const y = e.touches[0].clientY;
      sheetCurrentY = Math.max(0, y - sheetStartY);
      if (sheetCurrentY > 0) {
        e.preventDefault();
        sheet.style.transform = `translateY(${sheetCurrentY}px)`;
      }
    }, { passive: false });

    sheet.addEventListener('touchend', () => {
      if (!isDraggingSheet) return;
      isDraggingSheet = false;
      sheet.style.transition = 'transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)';
      if (sheetCurrentY > 100) {
        haptic('light');
        closeSheet();
      } else {
        sheet.style.transform = '';
      }
      sheetCurrentY = 0;
    });

    // Close sheet on overlay click
    sheetOverlay.addEventListener('click', (e) => {
      if (e.target === sheetOverlay) {
        haptic('light');
        closeSheet();
      }
    });

    // Cancel button
    sheetCancelBtn.addEventListener('click', () => {
      haptic('light');
      closeSheet();
    });

    // Escape key to close sheet
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !sheetOverlay.hidden) {
        closeSheet();
      }
    });

    deleteConfirmBtn.addEventListener('click', () => {
      haptic('medium');
      if (pendingDeleteId) {
        deleteLink(pendingDeleteId);
        pendingDeleteId = null;
      }
      deleteModal.hidden = true;
    });

    deleteCancelBtn.addEventListener('click', () => {
      haptic('light');
      pendingDeleteId = null;
      deleteModal.hidden = true;
    });

    deleteModal.addEventListener('click', (e) => {
      if (e.target === deleteModal) {
        pendingDeleteId = null;
        deleteModal.hidden = true;
      }
    });

    // ---- Close menus on outside click ----
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.btn-more') && !e.target.closest('.link-card__menu')) {
        closeAllMenus();
      }
    });

    // ---- Close menus on resize/scroll to avoid stale position ----
    window.addEventListener('resize', closeAllMenus);
    window.addEventListener('scroll', closeAllMenus, true);

    // ---- Initial Render ----
    renderLinks();
  }

  // ---- Service Worker Registration ----
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
