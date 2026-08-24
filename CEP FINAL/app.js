// MentorFlow - Smart Capstone & Project Guide Allocation Platform Logic

// Supabase Credentials Config (Paste your Supabase URL & Anon Key here or via UI modal)
const SUPABASE_PROJECT_URL = "https://ebxdufqcyulmednsegef.supabase.co"; // e.g. "https://xyzcompany.supabase.co"
const SUPABASE_ANON_KEY = "sb_publishable_eN3lnrzi2ITAAp-rwR5IlA_aZrhrNCq";    // e.g. "eyJhbGciOiJIUzI1Ni..."

// Designated Admin User Emails (Only these emails can add, edit, or remove faculty guides)
const ADMIN_EMAILS = [
    "shivpureniraj@gmail.com",
    "openeye3572@gmail.com",
    "ronnyjiwani704@gmail.com"
];

function isAdminUser() {
    if (!state.currentUser || !state.currentUser.email) return false;
    const userEmail = state.currentUser.email.trim().toLowerCase();
    return ADMIN_EMAILS.some(adminEmail => adminEmail.toLowerCase() === userEmail);
}

function loadStoredState() {
    const STORAGE_VERSION = 'v4_multi_admin';
    if (localStorage.getItem('mentor_data_version') !== STORAGE_VERSION) {
        localStorage.removeItem('mentor_guides');
        localStorage.removeItem('faculty_guides');
        localStorage.removeItem('mentor_groups');
        localStorage.removeItem('faculty_groups');
        localStorage.removeItem('mentor_users');
        localStorage.setItem('mentor_data_version', STORAGE_VERSION);
    }

    let guides = JSON.parse(localStorage.getItem('mentor_guides'));
    let groups = JSON.parse(localStorage.getItem('mentor_groups'));
    let users = JSON.parse(localStorage.getItem('mentor_users'));

    if (!guides || !Array.isArray(guides) || guides.some(g => g.name.includes("Sarah") || g.name.includes("Alex"))) {
        guides = [...INITIAL_GUIDES];
        localStorage.setItem('mentor_guides', JSON.stringify(guides));
    }

    if (!groups || !Array.isArray(groups) || groups.some(g => g.name.includes("Neural Vision"))) {
        groups = [...INITIAL_GROUPS];
        localStorage.setItem('mentor_groups', JSON.stringify(groups));
    }

    if (!users || !Array.isArray(users) || users.some(u => u.name.includes("Alan Davies"))) {
        users = [...INITIAL_USERS];
        localStorage.setItem('mentor_users', JSON.stringify(users));
    }

    return { guides, groups, users };
}

const initialLoadedState = loadStoredState();

let state = {
    domains: [...INITIAL_DOMAINS],
    guides: initialLoadedState.guides,
    groups: initialLoadedState.groups,
    users: initialLoadedState.users,
    currentUser: null,  // Always start as null; auth is resolved in initAuth()
    authMode: 'login',
    activeTab: 'create_allocate',
    memberCount: 1,
    editingGuideId: null,
    editingGroupId: null,
    supabaseClient: null,
    realtimeChannel: null,   // Active Supabase Realtime subscription channel
    supabaseUrl: localStorage.getItem('supabase_url') || SUPABASE_PROJECT_URL || '',
    supabaseKey: localStorage.getItem('supabase_anon_key') || SUPABASE_ANON_KEY || ''
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initSplashAnimation();
    initTheme();
    initAuth();
    initNavigation();
    populateDomainSelects();
    updateAdminUI();
    renderRoster();
    renderDashboard();
    initGroupForm();
    updateHeaderStats();
});

/* Professional Welcome Intro Splash Animation */
function initSplashAnimation() {
    const splash = document.getElementById('welcomeSplash');
    const statusText = document.getElementById('splashStatusText');
    if (!splash) return;

    if (statusText) {
        setTimeout(() => { statusText.textContent = "Loading Faculty Profiles & Quotas..."; }, 400);
        setTimeout(() => { statusText.textContent = "Balancing Specialization Engines..."; }, 1000);
        setTimeout(() => { statusText.textContent = "System Ready."; }, 1600);
    }

    // Automatically transition out smoothly after 1.9 seconds
    setTimeout(() => {
        dismissSplash();
    }, 1900);
}

window.dismissSplash = function () {
    const splash = document.getElementById('welcomeSplash');
    if (!splash || splash.classList.contains('dismissing')) return;

    splash.classList.add('dismissing');
    setTimeout(() => {
        splash.remove();
    }, 500);
};

// (duplicate saveState removed — canonical version is below)

/* Theme System (Light vs Dark Neon) */
function initTheme() {
    const savedTheme = localStorage.getItem('faculty_theme') || 'light';
    setTheme(savedTheme, true);
}

window.toggleTheme = function () {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Add smooth theme transition class across DOM
    document.documentElement.classList.add('theme-transitioning');
    setTheme(newTheme, false);

    // Remove transition helper after 500ms so hover states remain snappy
    setTimeout(() => {
        document.documentElement.classList.remove('theme-transitioning');
    }, 500);
};

function setTheme(theme, isSilent = false) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('faculty_theme', theme);

    const icon = document.getElementById('themeIcon');
    const menuText = document.getElementById('menuThemeText');

    if (theme === 'dark') {
        if (icon) icon.textContent = 'light_mode';
        if (menuText) menuText.textContent = 'Switch to Light Mode';
        if (!isSilent) showToast("Dark Neon Mode activated", "info");
    } else {
        if (icon) icon.textContent = 'dark_mode';
        if (menuText) menuText.textContent = 'Switch to Dark Neon';
        if (!isSilent) showToast("Light Mode activated", "info");
    }
}

function saveState() {
    localStorage.setItem('mentor_guides', JSON.stringify(state.guides));
    localStorage.setItem('mentor_groups', JSON.stringify(state.groups));
    updateHeaderStats();
    // Sync to Supabase DB — triggers Realtime broadcast to all connected clients
    syncGroupsToSupabase();
}

/* =========================================================================
   SUPABASE REALTIME — Full real-time group sync across all connected users
   Each group is stored as an INDIVIDUAL ROW in the `mentor_groups` table.
   Schema:  id TEXT PK, group_data JSONB, created_at TIMESTAMPTZ
   ========================================================================= */

let _supabaseTableReady = null; // null=unknown, true=ready, false=missing

/**
 * Check if the mentor_groups table exists and is accessible.
 * Caches the result so it only checks once per session.
 */
async function checkSupabaseTable() {
    if (!state.supabaseClient) return false;
    if (_supabaseTableReady !== null) return _supabaseTableReady;
    try {
        const { error } = await state.supabaseClient
            .from('mentor_groups')
            .select('id')
            .limit(1);
        if (error) {
            console.warn('[Supabase] Table check failed:', error.message);
            _supabaseTableReady = false;
            showDBSetupBanner(error.message);
        } else {
            _supabaseTableReady = true;
            hideDBSetupBanner();
        }
    } catch (err) {
        _supabaseTableReady = false;
        showDBSetupBanner(err.message);
    }
    return _supabaseTableReady;
}

/**
 * Sync ALL groups to Supabase — upserts every group as its own row.
 * Also removes rows for deleted groups.
 */
async function syncGroupsToSupabase() {
    if (!state.supabaseClient) return;
    const ready = await checkSupabaseTable();
    if (!ready) return;

    try {
        // Build upsert payload — one row per group
        const rows = state.groups.map(g => ({
            id: g.id,
            group_data: g
        }));

        if (rows.length > 0) {
            const { error: upsertErr } = await state.supabaseClient
                .from('mentor_groups')
                .upsert(rows, { onConflict: 'id' });
            if (upsertErr) {
                console.error('[Supabase] Upsert error:', upsertErr.message);
                showToast('⚠️ Sync error: ' + upsertErr.message, 'warning');
                return;
            }
        }

        // Delete rows that no longer exist in state.groups
        const { data: remoteRows } = await state.supabaseClient
            .from('mentor_groups')
            .select('id');
        if (remoteRows && remoteRows.length > 0) {
            const localIds = new Set(state.groups.map(g => g.id));
            const toDelete = remoteRows.map(r => r.id).filter(id => !localIds.has(id));
            if (toDelete.length > 0) {
                await state.supabaseClient
                    .from('mentor_groups')
                    .delete()
                    .in('id', toDelete);
            }
        }
    } catch (err) {
        console.error('[Supabase] syncGroupsToSupabase error:', err.message);
        showToast('⚠️ Could not sync to Supabase: ' + err.message, 'warning');
    }
}

/**
 * Load ALL groups from Supabase (all rows) and apply to state.
 * Called on login — Realtime handles updates after that.
 */
async function loadGroupsFromSupabase() {
    if (!state.supabaseClient) return false;
    const ready = await checkSupabaseTable();
    if (!ready) return false;

    try {
        const { data, error } = await state.supabaseClient
            .from('mentor_groups')
            .select('group_data')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('[Supabase] Load error:', error.message);
            showToast('⚠️ Could not load groups from Supabase: ' + error.message, 'warning');
            return false;
        }

        if (!data || data.length === 0) {
            // Table exists but is empty — that's fine, no groups yet
            // Push any local groups we have to Supabase so others can see them
            if (state.groups.length > 0) {
                await syncGroupsToSupabase();
            }
            return true;
        }

        // Parse rows into group objects
        const remoteGroups = data
            .map(row => {
                try {
                    return typeof row.group_data === 'string'
                        ? JSON.parse(row.group_data)
                        : row.group_data;
                } catch { return null; }
            })
            .filter(Boolean);

        // Merge: remote wins over local (remote is the authoritative source)
        state.groups = remoteGroups;

        // Reconcile guide allocatedGroupIds
        state.guides.forEach(guide => {
            guide.allocatedGroupIds = state.groups
                .filter(g => g.allocatedGuideId === guide.id)
                .map(g => g.id);
        });

        localStorage.setItem('mentor_groups', JSON.stringify(state.groups));
        return true;
    } catch (err) {
        console.error('[Supabase] loadGroupsFromSupabase error:', err.message);
        showToast('⚠️ Supabase load failed: ' + err.message, 'warning');
        return false;
    }
}

/**
 * Apply incoming Realtime payload — called when another user changes a group.
 */
function applyRealtimeGroupChange(payload) {
    try {
        const { eventType, new: newRow, old: oldRow } = payload;

        if (eventType === 'DELETE') {
            const deletedId = oldRow?.id;
            if (deletedId) {
                state.groups = state.groups.filter(g => g.id !== deletedId);
            }
        } else {
            // INSERT or UPDATE
            const groupData = typeof newRow.group_data === 'string'
                ? JSON.parse(newRow.group_data)
                : newRow.group_data;

            if (!groupData) return;

            const existingIdx = state.groups.findIndex(g => g.id === groupData.id);
            if (existingIdx >= 0) {
                state.groups[existingIdx] = groupData; // UPDATE
            } else {
                state.groups.unshift(groupData); // INSERT — add to top
            }
        }

        // Reconcile guide allocatedGroupIds
        state.guides.forEach(guide => {
            guide.allocatedGroupIds = state.groups
                .filter(g => g.allocatedGuideId === guide.id)
                .map(g => g.id);
        });

        localStorage.setItem('mentor_groups', JSON.stringify(state.groups));

        // Re-render
        renderDashboard();
        renderRoster();
        updateHeaderStats();
        showRealtimeBadge();
    } catch (err) {
        console.error('[Realtime] applyRealtimeGroupChange error:', err.message);
    }
}

/**
 * Subscribe to Supabase Realtime on the mentor_groups table.
 * Each row change (INSERT/UPDATE/DELETE) triggers applyRealtimeGroupChange.
 */
function subscribeToRealtimeGroups() {
    if (!state.supabaseClient) return;
    unsubscribeRealtime();

    state.realtimeChannel = state.supabaseClient
        .channel('mentor_groups_changes')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'mentor_groups' },
            (payload) => {
                console.log('[Realtime] Change:', payload.eventType, payload.new?.id || payload.old?.id);
                applyRealtimeGroupChange(payload);
            }
        )
        .subscribe((status, err) => {
            console.log('[Realtime] Status:', status, err || '');
            updateRealtimeStatusUI(status === 'SUBSCRIBED');
            if (status === 'CHANNEL_ERROR') {
                showToast('⚠️ Real-time sync error. Check Supabase Realtime settings.', 'warning');
            }
        });
}

/** Unsubscribe and remove the active Realtime channel. */
function unsubscribeRealtime() {
    if (state.realtimeChannel && state.supabaseClient) {
        state.supabaseClient.removeChannel(state.realtimeChannel);
        state.realtimeChannel = null;
    }
}

/** Update the live status dot and bar in the sidebar. */
function updateRealtimeStatusUI(isLive) {
    const dot = document.getElementById('realtimeLiveDot');
    const bar = document.getElementById('realtimeStatusBar');
    if (dot) {
        dot.title = isLive ? 'Real-time sync ACTIVE — all users see groups instantly' : 'Connecting...';
        dot.className = isLive ? 'realtime-dot realtime-dot--live' : 'realtime-dot realtime-dot--connecting';
    }
    if (bar) {
        isLive ? bar.classList.remove('connecting') : bar.classList.add('connecting');
    }
}

/** Flash a "Live update received" badge. */
function showRealtimeBadge() {
    let badge = document.getElementById('realtimeUpdateBadge');
    if (!badge) {
        badge = document.createElement('div');
        badge.id = 'realtimeUpdateBadge';
        badge.className = 'realtime-update-badge';
        badge.innerHTML = `<span class="material-symbols-outlined" style="font-size:1rem;">sync</span>&nbsp;Group updated — live sync`;
        document.body.appendChild(badge);
    }
    badge.classList.add('visible');
    clearTimeout(badge._hideTimer);
    badge._hideTimer = setTimeout(() => badge.classList.remove('visible'), 3500);
}

/** Show a persistent banner when the DB table is not set up. */
function showDBSetupBanner(errorMsg) {
    let banner = document.getElementById('dbSetupBanner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'dbSetupBanner';
        banner.className = 'db-setup-banner';
        document.body.appendChild(banner);
    }
    banner.innerHTML = `
        <span class="material-symbols-outlined" style="font-size:1.2rem;flex-shrink:0;">warning</span>
        <div style="flex:1;">
            <strong>Supabase DB not set up</strong> — Groups are only visible to you (stored locally).
            <span style="opacity:0.8;font-size:0.8rem;"> Error: ${errorMsg}</span><br>
            <span style="font-size:0.82rem;">Run the SQL setup in your Supabase dashboard to enable cross-user group sharing.</span>
        </div>
        <button onclick="document.getElementById('dbSetupBanner').style.display='none'" style="background:none;border:none;color:inherit;cursor:pointer;font-size:1.1rem;padding:0 0.25rem;">✕</button>
    `;
    banner.style.display = 'flex';
}

/** Hide the DB setup banner if table is working. */
function hideDBSetupBanner() {
    const banner = document.getElementById('dbSetupBanner');
    if (banner) banner.style.display = 'none';
}

/** Force-refresh groups from Supabase (called from dashboard Refresh button). */
window.forceRefreshGroups = async function() {
    _supabaseTableReady = null; // reset cache so we re-check
    showToast('Fetching latest groups from Supabase...', 'info');
    const ok = await loadGroupsFromSupabase();
    renderDashboard();
    renderRoster();
    updateHeaderStats();
    if (ok) {
        showToast(`✓ Refreshed — ${state.groups.length} group(s) loaded from Supabase.`, 'success');
    } else {
        showToast('Could not load from Supabase. Showing local groups.', 'warning');
    }
};

function updateHeaderStats() {
    const totalGroupsEl = document.getElementById('statTotalGroups');
    const totalGuidesEl = document.getElementById('statTotalGuides');
    const avgLoadEl = document.getElementById('statAvgLoad');

    if (totalGroupsEl) totalGroupsEl.textContent = state.groups.length;
    if (totalGuidesEl) totalGuidesEl.textContent = state.guides.length;

    if (avgLoadEl && state.guides.length > 0) {
        const totalAllocated = state.guides.reduce((acc, g) => acc + g.allocatedGroupIds.length, 0);
        const avg = (totalAllocated / state.guides.length).toFixed(1);
        avgLoadEl.textContent = `${avg} / guide`;
    }
}

/* Navigation & Tab Controllers */
window.toggleSidebarMenu = function () {
    const sidebar = document.getElementById('appSidebar');
    if (sidebar) {
        sidebar.classList.toggle('mobile-open');
    }
};

function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            switchTab(targetTab);
            const sidebar = document.getElementById('appSidebar');
            if (sidebar) sidebar.classList.remove('mobile-open');
        });
    });
}

function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-view').forEach(view => {
        view.classList.toggle('active', view.id === `tab-${tabId}`);
    });

    if (tabId === 'dashboard') renderDashboard();
    if (tabId === 'roster') renderRoster();
    if (tabId === 'profile') updateProfilePageUI();
}

function populateDomainSelects() {
    const groupDomainSelect = document.getElementById('groupDomain');
    const filterDomainSelect = document.getElementById('filterDomain');
    const guidePrimaryDomainSelect = document.getElementById('guidePrimaryDomain');

    const domainOptionsHtml = state.domains.map(d => `<option value="${d.id}">${d.name}</option>`).join('');

    if (groupDomainSelect) groupDomainSelect.innerHTML = `<option value="" disabled selected>Select Technical Domain...</option>` + domainOptionsHtml;
    if (filterDomainSelect) filterDomainSelect.innerHTML = `<option value="all">All Domains</option>` + domainOptionsHtml;
    if (guidePrimaryDomainSelect) guidePrimaryDomainSelect.innerHTML = domainOptionsHtml;
}

/* Smart Guide Allocation Algorithm */
function allocateGuideForGroup(domainId, projectTitle = "", description = "") {
    const domainObj = state.domains.find(d => d.id === domainId);
    if (!domainObj) return { error: "Invalid domain selected." };

    const candidates = state.guides.map(guide => {
        let skillMatchScore = 0;
        let isExactDomain = false;
        let isNearMatch = false;

        // 1. Domain & Skill Matching Logic
        if (guide.primaryDomainId === domainId) {
            skillMatchScore += 60;
            isExactDomain = true;
        } else {
            const hasSkill = guide.skills.some(skill =>
                skill.toLowerCase().includes(domainObj.name.toLowerCase()) ||
                domainObj.keywords.some(k => skill.toLowerCase().includes(k))
            );
            if (hasSkill) {
                skillMatchScore += 35;
                isNearMatch = true;
            }
        }

        if (projectTitle || description) {
            const combinedText = (projectTitle + " " + description).toLowerCase();
            const keywordHits = domainObj.keywords.filter(k => combinedText.includes(k)).length;
            skillMatchScore += Math.min(keywordHits * 5, 20);
        }

        // 2. Capacity & Workload Balance
        const currentLoad = guide.allocatedGroupIds.length;
        const maxCap = guide.maxCapacity;

        let isFull = currentLoad >= maxCap;
        const loadRatio = currentLoad / maxCap;
        const loadBalanceBonus = isFull ? -999 : (1 - loadRatio) * 30;

        const totalScore = skillMatchScore + loadBalanceBonus;

        return {
            guide,
            skillMatchScore,
            loadBalanceBonus,
            totalScore,
            isExactDomain,
            isNearMatch,
            isFull,
            currentLoad,
            maxCap
        };
    });

    const availableCandidates = candidates.filter(c => !c.isFull && c.totalScore > 0);

    if (availableCandidates.length === 0) {
        return {
            matchedGuide: null,
            error: `All faculty guides specializing in ${domainObj.name} are currently at maximum quota.`
        };
    }

    availableCandidates.sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        return a.currentLoad - b.currentLoad;
    });

    const bestMatch = availableCandidates[0];

    let confidence = Math.min(Math.round((bestMatch.skillMatchScore / 80) * 100), 99);
    if (bestMatch.isExactDomain) confidence = Math.max(confidence, 90);

    let matchReason = "";
    if (bestMatch.isExactDomain) {
        matchReason = `Direct domain specialization match with ${bestMatch.guide.name}. Workload balanced (${bestMatch.currentLoad}/${bestMatch.maxCap} allocated).`;
    } else if (bestMatch.isNearMatch) {
        matchReason = `Skill overlap in related field with available capacity (${bestMatch.currentLoad}/${bestMatch.maxCap}).`;
    } else {
        matchReason = `Assigned based on available capacity and general domain cross-competency.`;
    }

    return {
        matchedGuide: bestMatch.guide,
        confidence,
        matchReason,
        allCandidates: candidates
    };
}

/* Group Creation Form & Dynamic Member Management */
function initGroupForm() {
    const addMemberBtn = document.getElementById('addMemberBtn');
    const groupForm = document.getElementById('createGroupForm');
    const domainSelect = document.getElementById('groupDomain');
    const projectTitleInput = document.getElementById('projectTitle');

    if (addMemberBtn) {
        addMemberBtn.addEventListener('click', () => {
            if (state.memberCount >= 5) {
                showToast("Maximum group size is 5 members.", "warning");
                return;
            }
            state.memberCount++;
            renderMemberRows();
        });
    }

    if (domainSelect) {
        domainSelect.addEventListener('change', updateLiveAllocationPreview);
    }
    if (projectTitleInput) {
        projectTitleInput.addEventListener('input', updateLiveAllocationPreview);
    }

    if (groupForm) {
        groupForm.addEventListener('submit', handleGroupSubmission);
    }

    renderMemberRows();
    updateLiveAllocationPreview();
}

function renderMemberRows() {
    const container = document.getElementById('membersContainer');
    const counterBadge = document.getElementById('memberCountBadge');
    const addMemberBtn = document.getElementById('addMemberBtn');

    if (!container) return;

    if (counterBadge) counterBadge.textContent = `${state.memberCount} / 5 Members`;

    if (addMemberBtn) {
        addMemberBtn.disabled = state.memberCount >= 5;
    }

    // ✅ FIX: Preserve existing input values before re-rendering
    const existingRows = container.querySelectorAll('.member-card-row');
    const savedValues = [];
    existingRows.forEach((row, idx) => {
        savedValues[idx] = {
            name:  row.querySelector('.member-name')?.value  || '',
            id:    row.querySelector('.member-id')?.value    || '',
            email: row.querySelector('.member-email')?.value || '',
            role:  row.querySelector('.member-role')?.value  || ''
        };
    });

    let html = '';
    for (let i = 0; i < state.memberCount; i++) {
        const isLeader = i === 0;
        const saved = savedValues[i] || {};
        html += `
            <div class="member-card-row" data-index="${i}">
                <div class="member-row-top">
                    <span class="member-badge ${isLeader ? '' : 'secondary'}">
                        <span class="material-symbols-outlined" style="font-size: 0.95rem;">${isLeader ? 'stars' : 'person'}</span>
                        ${isLeader ? 'Member 1 (Team Leader & Main Contact)' : `Member ${i + 1}`}
                    </span>
                    ${!isLeader ? `
                        <button type="button" class="remove-member-btn" onclick="removeMemberRow(${i})" title="Remove Member">
                            <span class="material-symbols-outlined">delete</span>
                        </button>
                    ` : ''}
                </div>
                <div class="member-fields-grid">
                    <div>
                        <input type="text" class="form-control member-name" placeholder="Full Name *" value="${saved.name || ''}" required />
                    </div>
                    <div>
                        <input type="text" class="form-control member-id" placeholder="Student Roll ID *" value="${saved.id || ''}" required />
                    </div>
                    <div>
                        <input type="email" class="form-control member-email" placeholder="Email Address *" value="${saved.email || ''}" required />
                    </div>
                    <div>
                        <input type="text" class="form-control member-role" placeholder="${isLeader ? 'Team Lead' : 'e.g. Developer, Designer'}" value="${saved.role || ''}" required />
                    </div>
                </div>
            </div>
        `;
    }
    container.innerHTML = html;
}

window.removeMemberRow = function (index) {
    if (state.memberCount <= 1) {
        showToast("A group must have at least 1 member.", "warning");
        return;
    }
    state.memberCount--;
    renderMemberRows();
    updateLiveAllocationPreview();
};

function updateLiveAllocationPreview() {
    const domainSelect = document.getElementById('groupDomain');
    if (!domainSelect) return;

    const domainId = domainSelect.value;
    const projectTitle = document.getElementById('projectTitle') ? document.getElementById('projectTitle').value : '';
    const previewContainer = document.getElementById('liveAllocationPreview');

    if (!previewContainer) return;

    if (!domainId) {
        previewContainer.innerHTML = `
            <div class="live-match-box" style="border-style: dashed; text-align: center; color: var(--slate-500);">
                <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                    <span class="material-symbols-outlined" style="color: var(--brand-600);">tune</span>
                    <span style="font-size: 0.88rem; font-weight: 600;">Select a technical domain to preview live guide matching algorithm results</span>
                </div>
            </div>
        `;
        return;
    }

    const allocation = allocateGuideForGroup(domainId, projectTitle);

    if (allocation.error) {
        previewContainer.innerHTML = `
            <div class="live-match-box" style="border-color: #fecdd3; background: #fff5f5;">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <span class="material-symbols-outlined" style="color: var(--rose-600);">error</span>
                        <div>
                            <h4 style="font-family: var(--font-display); font-weight: 700; font-size: 1rem; color: var(--rose-600);">Capacity Full</h4>
                            <p style="font-size: 0.84rem; color: var(--slate-600);">${allocation.error}</p>
                        </div>
                    </div>
                    <span class="domain-pill" style="background: var(--rose-50); color: var(--rose-600); border-color: rgba(225,29,72,0.2);">No Guide Available</span>
                </div>
            </div>
        `;
        return;
    }

    const guide = allocation.matchedGuide;
    previewContainer.innerHTML = `
        <div class="live-match-box">
            <div class="match-box-header">
                <div>
                    <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--slate-500); letter-spacing: 0.04em;">Algorithm Recommendation</span>
                    <h4 style="font-family: var(--font-display); font-weight: 700; font-size: 1.1rem; color: var(--slate-900);">Matched Faculty Guide</h4>
                </div>
                <div class="match-score-badge">
                    <span class="material-symbols-outlined" style="font-size: 1.1rem;">verified</span>
                    ${allocation.confidence}% Confidence Match
                </div>
            </div>

            <div class="match-guide-card">
                <div class="match-avatar">${getFacultyAvatar(guide.name)}</div>
                <div class="match-guide-info">
                    <div class="match-guide-name">${guide.name}</div>
                    <div class="match-guide-title">${guide.title}</div>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 0.75rem; font-weight: 600; color: var(--slate-500);">Current Capacity</div>
                    <div style="font-size: 0.95rem; font-weight: 700; color: var(--brand-700);">${guide.allocatedGroupIds.length} / ${guide.maxCapacity} Groups</div>
                </div>
            </div>

            <div class="match-reason-text">
                <strong>Allocation Rationale:</strong> ${allocation.matchReason}
            </div>
        </div>
    `;
}

function handleGroupSubmission(e) {
    e.preventDefault();

    const groupName = document.getElementById('groupName').value.trim();
    const projectTitle = document.getElementById('projectTitle').value.trim();
    const description = document.getElementById('groupDescription').value.trim();
    const domainId = document.getElementById('groupDomain').value;

    if (!groupName || !projectTitle || !domainId) {
        showToast("Please complete all required project fields.", "error");
        return;
    }

    const memberRows = document.querySelectorAll('.member-card-row');
    const members = [];
    let isValid = true;

    memberRows.forEach((row, idx) => {
        const name = row.querySelector('.member-name').value.trim();
        const studentId = row.querySelector('.member-id').value.trim();
        const email = row.querySelector('.member-email').value.trim();
        const role = row.querySelector('.member-role').value.trim();

        if (!name || !studentId || !email) isValid = false;

        members.push({
            id: `m_${Date.now()}_${idx}`,
            name,
            studentId,
            email,
            role: role || (idx === 0 ? 'Team Lead' : 'Member')
        });
    });

    if (!isValid) {
        showToast("Please fill in name, student ID, and email for all members.", "error");
        return;
    }

    const allocation = allocateGuideForGroup(domainId, projectTitle, description);

    if (allocation.error || !allocation.matchedGuide) {
        showToast(allocation.error || "No eligible guide available for this domain.", "error");
        return;
    }

    const matchedGuide = allocation.matchedGuide;
    const domainObj = state.domains.find(d => d.id === domainId);

    const newGroup = {
        id: `group-${Date.now()}`,
        name: groupName,
        projectTitle,
        description,
        domainId,
        domainName: domainObj ? domainObj.name : domainId,
        allocatedGuideId: matchedGuide.id,
        matchConfidence: allocation.confidence,
        matchReason: allocation.matchReason,
        allocationDate: new Date().toISOString(),
        members
    };

    state.groups.unshift(newGroup);

    const guideIndex = state.guides.findIndex(g => g.id === matchedGuide.id);
    if (guideIndex !== -1) {
        state.guides[guideIndex].allocatedGroupIds.push(newGroup.id);
    }

    saveState();

    showToast(`Registered "${groupName}" & assigned to ${matchedGuide.name}.`, "success");

    document.getElementById('createGroupForm').reset();
    state.memberCount = 1;
    renderMemberRows();
    updateLiveAllocationPreview();

    setTimeout(() => {
        switchTab('dashboard');
    }, 800);
}

/* Dashboard View Renderer */
function renderDashboard() {
    const grid = document.getElementById('dashboardGroupsGrid');
    const searchInput = document.getElementById('searchGroupInput');
    const filterSelect = document.getElementById('filterDomain');

    if (!grid) return;

    const query = searchInput ? searchInput.value.toLowerCase() : '';
    const filterDomain = filterSelect ? filterSelect.value : 'all';

    let filteredGroups = state.groups.filter(group => {
        const matchesQuery = group.name.toLowerCase().includes(query) ||
            group.projectTitle.toLowerCase().includes(query) ||
            group.members.some(m => m.name.toLowerCase().includes(query) || m.studentId.toLowerCase().includes(query));
        const matchesDomain = filterDomain === 'all' || group.domainId === filterDomain;
        return matchesQuery && matchesDomain;
    });

    if (filteredGroups.length === 0) {
        grid.innerHTML = `
            <div class="empty-state-box">
                <div class="empty-state-icon">
                    <span class="material-symbols-outlined">folder_off</span>
                </div>
                <h3>No Groups Found</h3>
                <p>Try adjusting your search criteria or domain filter.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filteredGroups.map(group => {
        const guide = state.guides.find(g => g.id === group.allocatedGuideId);
        return `
            <div class="item-card">
                <div>
                    <div class="card-top">
                        <span class="domain-pill">${group.domainName}</span>
                        <span class="member-counter-chip">${group.members.length} / 5 Members</span>
                    </div>

                    <div class="card-title">${group.name}</div>
                    <div class="card-subtitle">${group.projectTitle}</div>

                    <div class="allocated-guide-strip">
                        <div class="guide-icon-avatar">
                            ${guide ? guide.name.charAt(4) || 'D' : '?'}
                        </div>
                        <div class="guide-strip-info">
                            <div class="guide-strip-name">${guide ? guide.name : 'Unassigned'}</div>
                            <div class="guide-strip-role">${guide ? guide.title : 'No guide assigned'}</div>
                        </div>
                    </div>

                    <div class="members-avatars-row">
                        ${group.members.slice(0, 3).map(m => `
                            <span class="member-avatar-chip">${m.name.split(' ')[0]}</span>
                        `).join('')}
                        ${group.members.length > 3 ? `<span class="member-avatar-chip">+${group.members.length - 3} more</span>` : ''}
                    </div>
                </div>

                <div class="card-actions">
                    <button class="btn btn-outline btn-sm" onclick="openGroupDetailModal('${group.id}')">
                        <span class="material-symbols-outlined">visibility</span>
                        View Roster
                    </button>
                    <div style="display: flex; gap: 0.35rem;">
                        <button class="btn btn-secondary btn-sm" onclick="openReallocateModal('${group.id}')" title="Reallocate Guide">
                            <span class="material-symbols-outlined">swap_horiz</span>
                        </button>
                        <button class="btn btn-danger-outline btn-sm" onclick="deleteGroup('${group.id}')" title="Delete Group">
                            <span class="material-symbols-outlined">delete</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/* Faculty Roster View Renderer */
function renderRoster() {
    const grid = document.getElementById('rosterGuidesGrid');
    if (!grid) return;

    const isAdmin = isAdminUser();

    grid.innerHTML = state.guides.map(guide => {
        const allocatedCount = guide.allocatedGroupIds.length;
        const capacityPct = Math.round((allocatedCount / guide.maxCapacity) * 100);
        const isFull = allocatedCount >= guide.maxCapacity;

        return `
            <div class="item-card">
                <div>
                    <div class="card-top">
                        <span class="domain-pill">${getDomainName(guide.primaryDomainId)}</span>
                        ${isAdmin ? `
                            <div style="display: flex; gap: 0.25rem;">
                                <button class="btn btn-secondary btn-sm" onclick="openEditGuideModal('${guide.id}')" title="Edit Faculty (Admin Only)">
                                    <span class="material-symbols-outlined">edit</span>
                                </button>
                                <button class="btn btn-danger-outline btn-sm" onclick="deleteGuide('${guide.id}')" title="Delete Faculty (Admin Only)">
                                    <span class="material-symbols-outlined">delete</span>
                                </button>
                            </div>
                        ` : `
                            <span class="member-counter-chip" title="Admin access required to edit/remove" style="opacity: 0.7; font-size: 0.7rem;">
                                <span class="material-symbols-outlined" style="font-size: 13px;">lock</span> Admin Managed
                            </span>
                        `}
                    </div>

                    <div style="display: flex; align-items: center; gap: 0.85rem; margin-bottom: 0.75rem;">
                        <div class="match-avatar" style="width: 42px; height: 42px; font-size: 0.95rem; font-weight: 700;">
                            ${getFacultyAvatar(guide.name)}
                        </div>
                        <div>
                            <div class="card-title" style="margin-bottom:0.1rem; font-size: 1.05rem;">${guide.name}</div>
                            <div style="font-size: 0.8rem; color: var(--slate-500);">${guide.title}</div>
                        </div>
                    </div>

                    <div class="capacity-progress-wrap">
                        <div class="capacity-labels">
                            <span>Workload Quota</span>
                            <span style="color: ${isFull ? 'var(--rose-600)' : 'var(--brand-700)'}; font-weight: 700;">
                                ${allocatedCount} / ${guide.maxCapacity} Groups ${isFull ? '(FULL)' : ''}
                            </span>
                        </div>
                        <div class="progress-bar-bg">
                            <div class="progress-bar-fill ${isFull ? 'full' : ''}" style="width: ${capacityPct}%;"></div>
                        </div>
                    </div>

                    <div style="font-size: 0.75rem; font-weight: 600; color: var(--slate-500); margin-top: 0.85rem;">Skills & Topics</div>
                    <div class="skills-tags-wrap">
                        ${guide.skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}
                    </div>
                </div>

                <div style="margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--slate-100); font-size: 0.78rem; color: var(--slate-500); display: flex; align-items: center; gap: 0.35rem;">
                    <span class="material-symbols-outlined" style="font-size: 0.95rem;">mail</span>
                    ${guide.email}
                </div>
            </div>
        `;
    }).join('');
}

function getDomainName(domainId) {
    const d = state.domains.find(item => item.id === domainId);
    return d ? d.name : domainId;
}

function getFacultyAvatar(name) {
    if (!name) return 'F';
    const clean = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.|Ms\.)\s*/i, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/* User Profile Dropdown Handlers */
window.toggleProfileMenu = function (e) {
    if (e) e.stopPropagation();
    const dropdown = document.getElementById('profileDropdown');
    if (dropdown) dropdown.classList.toggle('active');
};

window.closeProfileMenu = function () {
    const dropdown = document.getElementById('profileDropdown');
    if (dropdown) dropdown.classList.remove('active');
};

document.addEventListener('click', (e) => {
    const profileWrap = document.querySelector('.user-profile-menu');
    if (profileWrap && !profileWrap.contains(e.target)) {
        closeProfileMenu();
    }
});

/* Navigate to Profile Page */
window.navigateToProfile = function () {
    if (!state.currentUser) {
        showToast('Please sign in to view your profile.', 'warning');
        return;
    }
    updateProfilePageUI();
    switchTab('profile');
    // Close sidebar on mobile
    const sidebar = document.getElementById('appSidebar');
    if (sidebar) sidebar.classList.remove('mobile-open');
};

/* Update Profile Page with current user data */
function updateProfilePageUI() {
    if (!state.currentUser) return;

    const user = state.currentUser;
    const isAdmin = isAdminUser();

    // Avatar
    const avatarEl = document.getElementById('profilePageAvatar');
    if (avatarEl) {
        if (user.profilePhoto) {
            avatarEl.innerHTML = `<img src="${user.profilePhoto}" alt="Profile Photo" style="width:100%; height:100%; object-fit:cover; border-radius:50%;" />`;
        } else {
            avatarEl.innerHTML = `<span style="font-family:var(--font-display); font-weight:800; font-size:2rem; color:#ffffff;">${user.avatar || getInitials(user.name)}</span>`;
            avatarEl.style.background = 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)';
        }
    }

    // Hero info
    const nameEl = document.getElementById('profilePageName');
    const emailEl = document.getElementById('profilePageEmail');
    const roleBadgeEl = document.getElementById('profilePageRoleBadge');

    if (nameEl) nameEl.textContent = user.name || 'User';
    if (emailEl) emailEl.textContent = user.email || '';
    if (roleBadgeEl) {
        if (isAdmin) {
            roleBadgeEl.textContent = 'System Administrator';
            roleBadgeEl.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
            roleBadgeEl.style.color = '#fff';
        } else {
            roleBadgeEl.textContent = user.role || user.roleBadge || 'Member';
            roleBadgeEl.style.background = '';
            roleBadgeEl.style.color = '';
        }
    }

    // Stats
    const statGroupsEl = document.getElementById('profileStatGroups');
    if (statGroupsEl) statGroupsEl.textContent = state.groups.length;

    const statRoleEl = document.getElementById('profileStatRole');
    if (statRoleEl) statRoleEl.textContent = isAdmin ? 'Admin' : (user.role || 'Member');

    const statProviderEl = document.getElementById('profileStatProvider');
    if (statProviderEl) {
        statProviderEl.textContent = state.supabaseClient ? 'Supabase' : 'Local';
    }

    const statJoinedEl = document.getElementById('profileStatJoined');
    if (statJoinedEl) {
        const joinYear = user.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear();
        statJoinedEl.textContent = joinYear;
    }

    // Detail fields
    const fieldNameEl = document.getElementById('profileFieldName');
    const fieldEmailEl = document.getElementById('profileFieldEmail');
    const fieldRoleEl = document.getElementById('profileFieldRole');
    const fieldIdEl = document.getElementById('profileFieldId');
    const fieldAuthEl = document.getElementById('profileFieldAuth');
    const fieldAdminEl = document.getElementById('profileFieldAdmin');

    if (fieldNameEl) fieldNameEl.textContent = user.name || '—';
    if (fieldEmailEl) fieldEmailEl.textContent = user.email || '—';
    if (fieldRoleEl) {
        fieldRoleEl.textContent = isAdmin ? 'System Administrator (Admin Access)' : (user.role || 'Registered Member');
        fieldRoleEl.style.color = isAdmin ? '#059669' : '';
        fieldRoleEl.style.fontWeight = isAdmin ? '700' : '';
    }
    if (fieldIdEl) fieldIdEl.textContent = user.id ? user.id.substring(0, 24) + '...' : '—';
    if (fieldAuthEl) {
        fieldAuthEl.textContent = state.supabaseClient ? 'Supabase Auth (Live)' : 'Local Storage Auth';
    }
    if (fieldAdminEl) {
        if (isAdmin) {
            fieldAdminEl.innerHTML = `<span style="color:#059669; font-weight:700;">✓ Administrator Access Granted</span>`;
        } else {
            fieldAdminEl.innerHTML = `<span style="color:var(--slate-500);">Standard User Access</span>`;
        }
    }

    // Show/hide password change section for Supabase users
    const pwSection = document.getElementById('profileChangePasswordSection');
    if (pwSection) {
        pwSection.style.display = state.supabaseClient ? 'block' : 'none';
    }
}

/* Reallocate Modal Controller */
window.openReallocateModal = function (groupId) {
    const group = state.groups.find(g => g.id === groupId);
    if (!group) return;

    const modal = document.getElementById('reallocateModal');
    const modalContent = document.getElementById('reallocateModalBody');

    if (!modal || !modalContent) return;

    modalContent.innerHTML = `
        <div style="margin-bottom: 1.25rem;">
            <div style="font-size: 0.78rem; font-weight: 600; color: var(--slate-500);">Reallocating Guide for Group:</div>
            <h4 style="font-family: var(--font-display); font-size: 1.15rem; font-weight: 700; color: var(--slate-900);">${group.name}</h4>
            <div style="font-size: 0.85rem; color: var(--brand-700); font-weight: 600;">${group.domainName}</div>
        </div>

        <div class="form-group" style="margin-bottom: 1.5rem;">
            <label class="form-label">Select New Faculty Guide</label>
            <select id="newGuideSelect" class="form-control">
                ${state.guides.map(g => {
        const isCurrent = g.id === group.allocatedGuideId;
        const isFull = g.allocatedGroupIds.length >= g.maxCapacity && !isCurrent;
        return `
                        <option value="${g.id}" ${isCurrent ? 'selected' : ''} ${isFull ? 'disabled' : ''}>
                            ${g.name} (${getDomainName(g.primaryDomainId)}) — ${g.allocatedGroupIds.length}/${g.maxCapacity} Groups ${isFull ? '[FULL]' : ''}
                        </option>
                    `;
    }).join('')}
            </select>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
            <button type="button" class="btn btn-secondary" onclick="closeReallocateModal()">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="confirmReallocation('${group.id}')">Confirm Reallocation</button>
        </div>
    `;

    modal.classList.add('active');
};

window.closeReallocateModal = function () {
    const modal = document.getElementById('reallocateModal');
    if (modal) modal.classList.remove('active');
};

window.confirmReallocation = function (groupId) {
    const group = state.groups.find(g => g.id === groupId);
    const newGuideId = document.getElementById('newGuideSelect').value;

    if (!group || !newGuideId) return;

    if (group.allocatedGuideId === newGuideId) {
        closeReallocateModal();
        return;
    }

    const oldGuide = state.guides.find(g => g.id === group.allocatedGuideId);
    if (oldGuide) {
        oldGuide.allocatedGroupIds = oldGuide.allocatedGroupIds.filter(id => id !== groupId);
    }

    const newGuide = state.guides.find(g => g.id === newGuideId);
    if (newGuide) {
        newGuide.allocatedGroupIds.push(groupId);
        group.allocatedGuideId = newGuide.id;
        group.matchReason = `Manually reallocated to ${newGuide.name} by department administrator.`;
    }

    saveState();
    closeReallocateModal();
    renderDashboard();
    renderRoster();
    showToast(`Reallocated ${group.name} to ${newGuide.name}.`, "success");
};

/* Add / Edit Faculty Guide Modal */
window.openAddGuideModal = function () {
    if (!isAdminUser()) {
        showToast("Access Restricted: Only designated Admin accounts can add or edit faculty guides.", "error");
        return;
    }

    state.editingGuideId = null;
    document.getElementById('guideModalTitle').textContent = "Add New Faculty Guide";

    document.getElementById('guideName').value = "";
    document.getElementById('guideTitle').value = "";
    document.getElementById('guideEmail').value = "";
    document.getElementById('guideSkills').value = "";
    document.getElementById('guideCapacity').value = "3";

    const modal = document.getElementById('addGuideModal');
    if (modal) modal.classList.add('active');
};

window.openEditGuideModal = function (guideId) {
    if (!isAdminUser()) {
        showToast("Access Restricted: Only designated Admin accounts can edit faculty guides.", "error");
        return;
    }

    const guide = state.guides.find(g => g.id === guideId);
    if (!guide) return;

    state.editingGuideId = guideId;
    document.getElementById('guideModalTitle').textContent = `Edit Faculty: ${guide.name}`;

    document.getElementById('guideName').value = guide.name;
    document.getElementById('guideTitle').value = guide.title;
    document.getElementById('guideEmail').value = guide.email;
    document.getElementById('guidePrimaryDomain').value = guide.primaryDomainId;
    document.getElementById('guideCapacity').value = guide.maxCapacity;
    document.getElementById('guideSkills').value = guide.skills.join(', ');

    const modal = document.getElementById('addGuideModal');
    if (modal) modal.classList.add('active');
};

window.closeAddGuideModal = function () {
    const modal = document.getElementById('addGuideModal');
    if (modal) modal.classList.remove('active');
    state.editingGuideId = null;
};

window.handleAddGuideSubmission = function (e) {
    e.preventDefault();
    if (!isAdminUser()) {
        showToast("Access Restricted: Only designated Admin accounts can modify faculty guides.", "error");
        return;
    }

    const name = document.getElementById('guideName').value.trim();
    const title = document.getElementById('guideTitle').value.trim();
    const email = document.getElementById('guideEmail').value.trim();
    const primaryDomainId = document.getElementById('guidePrimaryDomain').value;
    const skillsText = document.getElementById('guideSkills').value.trim();
    const maxCapacity = parseInt(document.getElementById('guideCapacity').value, 10) || 3;

    if (!name || !title || !email || !primaryDomainId) {
        showToast("Please fill in all required fields.", "error");
        return;
    }

    const skills = skillsText ? skillsText.split(',').map(s => s.trim()) : [getDomainName(primaryDomainId)];

    if (state.editingGuideId) {
        const guide = state.guides.find(g => g.id === state.editingGuideId);
        if (guide) {
            guide.name = name;
            guide.title = title;
            guide.email = email;
            guide.primaryDomainId = primaryDomainId;
            guide.skills = skills;
            guide.maxCapacity = maxCapacity;
        }
        showToast(`Updated profile for ${name}.`, "success");
    } else {
        const newGuide = {
            id: `guide-${Date.now()}`,
            name,
            title,
            email,
            primaryDomainId,
            skills,
            maxCapacity,
            allocatedGroupIds: [],
            rating: 4.9,
            experienceYears: 5
        };
        state.guides.push(newGuide);
        showToast(`Added ${name} to faculty roster.`, "success");
    }

    saveState();
    closeAddGuideModal();
    renderRoster();
    renderDashboard();
};

window.deleteGuide = function (guideId) {
    if (!isAdminUser()) {
        showToast("Access Restricted: Only designated Admin accounts can remove faculty guides.", "error");
        return;
    }

    const guide = state.guides.find(g => g.id === guideId);
    if (!guide) return;

    if (confirm(`Are you sure you want to remove ${guide.name} from the faculty roster?`)) {
        state.groups.forEach(group => {
            if (group.allocatedGuideId === guideId) {
                const realloc = allocateGuideForGroup(group.domainId, group.projectTitle, group.description);
                if (realloc && realloc.matchedGuide) {
                    group.allocatedGuideId = realloc.matchedGuide.id;
                    group.matchReason = `Auto-reallocated to ${realloc.matchedGuide.name} following deletion of previous guide.`;
                    realloc.matchedGuide.allocatedGroupIds.push(group.id);
                } else {
                    group.allocatedGuideId = null;
                    group.matchReason = `Unassigned (Previous guide deleted).`;
                }
            }
        });

        state.guides = state.guides.filter(g => g.id !== guideId);
        saveState();
        renderRoster();
        renderDashboard();
        showToast(`Faculty guide ${guide.name} removed.`, "info");
    }
};

/* Group Detail Drawer Modal */
window.openGroupDetailModal = function (groupId) {
    const group = state.groups.find(g => g.id === groupId);
    if (!group) return;

    const modal = document.getElementById('groupDetailModal');
    const body = document.getElementById('groupDetailModalBody');
    if (!modal || !body) return;

    const guide = state.guides.find(g => g.id === group.allocatedGuideId);

    body.innerHTML = `
        <div style="margin-bottom: 1.25rem;">
            <span class="domain-pill">${group.domainName}</span>
            <h3 style="font-family: var(--font-display); font-size: 1.35rem; font-weight: 800; color: var(--slate-900); margin-top: 0.5rem; line-height: 1.3;">${group.name}</h3>
            <p style="font-size: 0.9rem; color: var(--slate-600); margin-top: 0.25rem;">${group.projectTitle}</p>
            ${group.description ? `<p style="font-size: 0.84rem; color: var(--slate-500); margin-top: 0.5rem; background: var(--slate-50); padding: 0.65rem 0.85rem; border-radius: var(--radius-md); border: 1px solid var(--slate-200);">${group.description}</p>` : ''}
        </div>

        <div style="margin-bottom: 1.5rem;">
            <div style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--slate-500); margin-bottom: 0.5rem;">Assigned Faculty Guide</div>
            <div class="allocated-guide-strip" style="margin-bottom:0;">
                <div class="guide-icon-avatar">${guide ? guide.name.charAt(4) || 'D' : '?'}</div>
                <div class="guide-strip-info">
                    <div class="guide-strip-name">${guide ? guide.name : 'Unassigned'}</div>
                    <div class="guide-strip-role">${guide ? guide.title : 'N/A'}</div>
                </div>
            </div>
            <div style="font-size: 0.8rem; color: var(--slate-600); margin-top: 0.5rem;">
                <strong>Match Reason:</strong> ${group.matchReason || 'N/A'}
            </div>
        </div>

        <div>
            <div style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--slate-500); margin-bottom: 0.75rem;">Registered Team Roster (${group.members.length} Members)</div>
            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                ${group.members.map((m, idx) => `
                    <div style="background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: var(--radius-md); padding: 0.75rem 1rem; display: flex; align-items: center; justify-content: space-between;">
                        <div>
                            <div style="font-weight: 700; font-size: 0.9rem; color: var(--slate-900);">
                                ${m.name} ${idx === 0 ? '<span class="member-badge" style="font-size:0.68rem; margin-left:0.35rem;">Team Lead</span>' : ''}
                            </div>
                            <div style="font-size: 0.78rem; color: var(--slate-500);">Roll ID: <strong>${m.studentId}</strong> | ${m.email}</div>
                        </div>
                        <span class="member-counter-chip">${m.role}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    modal.classList.add('active');
};

window.closeGroupDetailModal = function () {
    const modal = document.getElementById('groupDetailModal');
    if (modal) modal.classList.remove('active');
};

/* Delete Group Controller */
window.deleteGroup = function (groupId) {
    const group = state.groups.find(g => g.id === groupId);
    if (!group) return;

    if (confirm(`Are you sure you want to delete group "${group.name}"?`)) {
        const guide = state.guides.find(g => g.id === group.allocatedGuideId);
        if (guide) {
            guide.allocatedGroupIds = guide.allocatedGroupIds.filter(id => id !== groupId);
        }

        state.groups = state.groups.filter(g => g.id !== groupId);
        saveState();
        renderDashboard();
        renderRoster();
        showToast(`Group "${group.name}" deleted.`, "info");
    }
};



/* Toast Notification Utility */
function showToast(message, type = "info") {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'info';
    if (type === 'success') icon = 'check_circle';
    if (type === 'warning') icon = 'warning';
    if (type === 'error') icon = 'error';

    toast.innerHTML = `<span class="material-symbols-outlined">${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

/* ==========================================================================
   User Registration & Login Authentication System
   ========================================================================== */

function initAuth() {
    // Check if initial users exist in storage
    if (!localStorage.getItem('mentor_users')) {
        localStorage.setItem('mentor_users', JSON.stringify(state.users));
    }

    // Initialize Supabase Client if credentials exist
    // initSupabase() will handle session validation and show gateway/app appropriately
    initSupabase();

    // If Supabase is configured, session validation is handled inside initSupabase().
    // If Supabase is NOT configured, fall back to local auth (but never auto-login seed users).
    if (!state.supabaseClient) {
        // Local storage fallback: only restore session if user actually logged in via the login form
        // (not a seed/demo user auto-injected by the system)
        const savedRaw = localStorage.getItem('mentor_current_user');
        let savedUser = null;
        try {
            savedUser = savedRaw ? JSON.parse(savedRaw) : null;
        } catch (e) {
            savedUser = null;
        }

        // Validate: only restore if this is a real registered user (has a createdAt stamp or is not a seed user)
        if (savedUser && savedUser.id && savedUser.email && savedUser.createdAt) {
            state.currentUser = savedUser;
            automaticFetchSystem(true);
            subscribeToRealtimeGroups();
        } else {
            // Clear any stale/demo session and show login
            localStorage.removeItem('mentor_current_user');
            state.currentUser = null;
            showAuthGateway();
        }
    }
    // If Supabase IS configured, initSupabase() handles everything via getSession()
}

/* Automatic System Fetch Engine */
window.automaticFetchSystem = async function (isInitialFetch = false) {
    const gatewayPage = document.getElementById('authGatewayPage');
    const appLayout = document.getElementById('mainAppLayout');

    if (gatewayPage) gatewayPage.style.display = 'none';
    if (appLayout) appLayout.style.display = 'grid';

    // 1. Fetch & restore persisted system state (local first)
    const storedState = loadStoredState();
    state.guides = storedState.guides;
    state.groups = storedState.groups;
    state.users = storedState.users;

    // 2. ✅ FIX: Load shared groups from Supabase DB so all users see all groups
    const loadedFromSupabase = await loadGroupsFromSupabase();

    // 3. Refresh UI bindings, statistics & dashboards
    populateDomainSelects();
    updateUserProfileUI();
    updateAdminUI();
    renderRoster();
    renderDashboard();
    updateHeaderStats();

    if (state.currentUser) {
        const userName = state.currentUser.name || 'User';
        const source = loadedFromSupabase ? '(Synced from Supabase)' : '(Local Storage)';
        showToast(`✓ System Fetch Complete. Welcome back, ${userName}! ${source}`, 'success');
    }
};

window.showAuthGateway = function () {
    const gatewayPage = document.getElementById('authGatewayPage');
    const appLayout = document.getElementById('mainAppLayout');

    if (appLayout) appLayout.style.display = 'none';
    if (gatewayPage) gatewayPage.style.display = 'flex';
};

/* Gateway Tab Switcher & Helpers */
window.switchGatewayTab = function (tab) {
    const gwTabLogin = document.getElementById('gwTabLogin');
    const gwTabRegister = document.getElementById('gwTabRegister');
    const gwFormLogin = document.getElementById('gwLoginForm');
    const gwFormRegister = document.getElementById('gwRegisterForm');
    const titleEl = document.getElementById('gwTitle');
    const subtitleEl = document.getElementById('gwSubtitle');

    if (tab === 'login') {
        if (gwTabLogin) gwTabLogin.classList.add('active');
        if (gwTabRegister) gwTabRegister.classList.remove('active');
        if (gwFormLogin) gwFormLogin.style.display = 'block';
        if (gwFormRegister) gwFormRegister.style.display = 'none';
        if (titleEl) titleEl.textContent = 'Welcome Back to MentorFlow';
        if (subtitleEl) subtitleEl.textContent = 'Sign in to access your guide allocations & project dashboard';
    } else {
        if (gwTabRegister) gwTabRegister.classList.add('active');
        if (gwTabLogin) gwTabLogin.classList.remove('active');
        if (gwFormRegister) gwFormRegister.style.display = 'block';
        if (gwFormLogin) gwFormLogin.style.display = 'none';
        if (titleEl) titleEl.textContent = 'Create New Account';
        if (subtitleEl) subtitleEl.textContent = 'Register to join the capstone & guide allocation system';
    }
};

window.fillDemoGatewayAccount = function (email, password) {
    switchGatewayTab('login');
    const emailInput = document.getElementById('gwLoginEmail');
    const passInput = document.getElementById('gwLoginPassword');
    if (emailInput) emailInput.value = email;
    if (passInput) passInput.value = password;
    showToast(`Demo credentials filled for ${email}`, 'info');
};

window.updatePasswordStrengthGateway = function (password) {
    const bar = document.getElementById('gwStrengthBar');
    const text = document.getElementById('gwStrengthText');
    if (!bar || !text) return;

    if (!password) {
        bar.className = 'password-meter-fill strength-weak';
        bar.style.width = '0%';
        text.textContent = 'Password Strength: Enter password';
        return;
    }

    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) {
        bar.className = 'password-meter-fill strength-weak';
        text.textContent = 'Password Strength: Weak (add letters, numbers & symbols)';
    } else if (score <= 4) {
        bar.className = 'password-meter-fill strength-medium';
        text.textContent = 'Password Strength: Medium (Good password)';
    } else {
        bar.className = 'password-meter-fill strength-strong';
        text.textContent = 'Password Strength: Strong (Excellent security)';
    }

    checkPasswordMatchGateway();
};

window.checkPasswordMatchGateway = function () {
    const pass = document.getElementById('gwRegPassword')?.value || '';
    const confirm = document.getElementById('gwRegConfirmPassword')?.value || '';
    const feedback = document.getElementById('gwMatchFeedback');
    if (!feedback) return;

    if (!confirm) {
        feedback.textContent = '';
        feedback.className = 'match-feedback-text';
        return;
    }

    if (pass === confirm) {
        feedback.textContent = '✓ Passwords match';
        feedback.className = 'match-feedback-text match-success';
    } else {
        feedback.textContent = '✗ Passwords do not match';
        feedback.className = 'match-feedback-text match-error';
    }
};

/* Supabase Auth Initialization & Setup */
function initSupabase() {
    let url = state.supabaseUrl || localStorage.getItem('supabase_url');
    const key = state.supabaseKey || localStorage.getItem('supabase_anon_key');

    if (url) {
        url = url.trim();
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = `https://${url}.supabase.co`;
        }
    }

    const urlInput = document.getElementById('supabaseUrlInput');
    const keyInput = document.getElementById('supabaseKeyInput');
    if (urlInput && url) urlInput.value = url;
    if (keyInput && key) keyInput.value = key;

    if (url && key && window.supabase) {
        try {
            state.supabaseClient = window.supabase.createClient(url, key);
            updateSupabaseStatusUI(true);

            // Clear any stale local-storage user session since Supabase is now the auth source
            localStorage.removeItem('mentor_current_user');
            state.currentUser = null;

            // Listen to Supabase Auth State changes
            state.supabaseClient.auth.onAuthStateChange((event, session) => {
                if (session && session.user) {
                    const sbUser = session.user;
                    const fullName = sbUser.user_metadata?.full_name || sbUser.email.split('@')[0];
                    state.currentUser = {
                        id: sbUser.id,
                        name: fullName,
                        email: sbUser.email,
                        role: 'Supabase Authenticated',
                        roleBadge: 'Supabase',
                        avatar: getInitials(fullName),
                        createdAt: sbUser.created_at || new Date().toISOString()
                    };
                } else if (event === 'SIGNED_OUT') {
                    state.currentUser = null;
                }
                updateUserProfileUI();
            });

            // Check current active Supabase session on startup
            state.supabaseClient.auth.getSession().then(({ data }) => {
                if (data && data.session && data.session.user) {
                    // User has a valid Supabase session — restore and show app
                    const sbUser = data.session.user;
                    const fullName = sbUser.user_metadata?.full_name || sbUser.email.split('@')[0];
                    state.currentUser = {
                        id: sbUser.id,
                        name: fullName,
                        email: sbUser.email,
                        role: 'Supabase Authenticated',
                        roleBadge: 'Supabase',
                        avatar: getInitials(fullName),
                        createdAt: sbUser.created_at || new Date().toISOString()
                    };
                    automaticFetchSystem(true);
                    subscribeToRealtimeGroups();
                } else {
                    // No active Supabase session — show login gateway
                    state.currentUser = null;
                    showAuthGateway();
                }
            }).catch(err => {
                console.error("Supabase getSession error:", err);
                state.currentUser = null;
                showAuthGateway();
            });
        } catch (err) {
            console.error("Supabase Init Error:", err);
            updateSupabaseStatusUI(false, "Invalid Supabase Config");
            // Fall back: show gateway
            state.currentUser = null;
            showAuthGateway();
        }
    } else {
        updateSupabaseStatusUI(false);
        // No Supabase — local auth flow handled by initAuth()
    }
}

function updateSupabaseStatusUI(isOnline, customText = null) {
    const dot = document.getElementById('supabaseStatusDot');
    const text = document.getElementById('supabaseStatusText');
    if (!dot || !text) return;

    if (isOnline) {
        dot.className = 'status-dot dot-online';
        text.textContent = customText || 'Supabase Auth: Connected Live ✓';
    } else {
        dot.className = 'status-dot dot-offline';
        text.textContent = customText || 'Supabase Auth: Offline (Using Local Storage)';
    }
}

window.toggleSupabaseConfig = function () {
    const drawer = document.getElementById('supabaseConfigDrawer');
    if (!drawer) return;
    drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
};

window.saveSupabaseConfig = function () {
    const url = document.getElementById('supabaseUrlInput')?.value.trim();
    const key = document.getElementById('supabaseKeyInput')?.value.trim();

    if (!url || !key) {
        showToast('Please enter both Supabase URL and Anon Key.', 'warning');
        return;
    }

    localStorage.setItem('supabase_url', url);
    localStorage.setItem('supabase_anon_key', key);
    state.supabaseUrl = url;
    state.supabaseKey = key;

    initSupabase();
    showToast('Supabase project connected successfully!', 'success');
    toggleSupabaseConfig();
};

window.clearSupabaseConfig = function () {
    localStorage.removeItem('supabase_url');
    localStorage.removeItem('supabase_anon_key');
    state.supabaseUrl = '';
    state.supabaseKey = '';
    state.supabaseClient = null;

    const urlInput = document.getElementById('supabaseUrlInput');
    const keyInput = document.getElementById('supabaseKeyInput');
    if (urlInput) urlInput.value = '';
    if (keyInput) keyInput.value = '';

    updateSupabaseStatusUI(false);
    showToast('Cleared Supabase config. Reverted to Local Storage mode.', 'info');
};

function saveUsersState() {
    localStorage.setItem('mentor_users', JSON.stringify(state.users));
}

function updateAdminUI() {
    const isAdmin = isAdminUser();
    const headerAddGuideBtn = document.getElementById('headerAddGuideBtn');
    const rosterAddGuideBtn = document.getElementById('rosterAddGuideBtn');

    if (headerAddGuideBtn) {
        headerAddGuideBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    }
    if (rosterAddGuideBtn) {
        rosterAddGuideBtn.style.display = isAdmin ? 'inline-flex' : 'none';
    }
}

function updateUserProfileUI() {
    const authBtn = document.getElementById('headerAuthBtn');
    const profileMenu = document.getElementById('userProfileMenu');
    const avatarBtn = document.getElementById('userAvatarBtn');
    const navProfileBtn = document.getElementById('navProfileBtn');

    if (state.currentUser) {
        if (authBtn) authBtn.style.display = 'none';
        if (profileMenu) profileMenu.style.display = 'block';
        if (navProfileBtn) navProfileBtn.style.display = 'flex';

        // Show realtime status bar
        const rtBar = document.getElementById('realtimeStatusBar');
        if (rtBar) rtBar.style.display = 'flex';

        if (avatarBtn) {
            const initials = state.currentUser.avatar || getInitials(state.currentUser.name);
            if (state.currentUser.profilePhoto) {
                avatarBtn.innerHTML = `<img src="${state.currentUser.profilePhoto}" alt="Avatar" style="width: 32px; height: 32px; object-fit: cover; border-radius: 50%;" /><span class="material-symbols-outlined avatar-arrow" style="font-size:0.95rem;">account_circle</span>`;
            } else {
                avatarBtn.innerHTML = `<span class="avatar-initials">${initials}</span><span class="material-symbols-outlined avatar-arrow" style="font-size:0.95rem;">account_circle</span>`;
            }
        }

        // Refresh profile page data if it's currently active
        if (state.activeTab === 'profile') {
            updateProfilePageUI();
        }
    } else {
        if (authBtn) authBtn.style.display = 'inline-flex';
        if (profileMenu) profileMenu.style.display = 'none';
        if (navProfileBtn) navProfileBtn.style.display = 'none';

        // Hide realtime status bar when logged out
        const rtBar = document.getElementById('realtimeStatusBar');
        if (rtBar) rtBar.style.display = 'none';
    }

    updateAdminUI();
    renderRoster();
}

function getInitials(name) {
    if (!name) return 'U';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

window.openAccountProfileModal = function () {
    if (!state.currentUser) {
        showToast('Please sign in to view your account profile.', 'warning');
        openAuthModal('login');
        return;
    }

    const modal = document.getElementById('accountProfileModal');
    const avatarEl = document.getElementById('profileModalAvatar');
    const nameEl = document.getElementById('profileModalName');
    const emailEl = document.getElementById('profileModalEmail');
    const roleBadgeEl = document.getElementById('profileModalRoleBadge');
    const removeBtn = document.getElementById('removePhotoBtn');
    const uploadBtn = document.getElementById('uploadPhotoBtn');

    const isUserAdmin = isAdminUser();

    if (avatarEl) {
        if (state.currentUser.profilePhoto) {
            avatarEl.innerHTML = `<img src="${state.currentUser.profilePhoto}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;" />`;
        } else {
            avatarEl.textContent = state.currentUser.avatar || getInitials(state.currentUser.name);
        }
    }

    if (removeBtn) {
        removeBtn.style.display = state.currentUser.profilePhoto ? 'inline-flex' : 'none';
    }

    if (uploadBtn) {
        uploadBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size: 16px;">photo_camera</span> ${state.currentUser.profilePhoto ? 'Change Photo' : 'Upload Photo'}`;
    }

    if (nameEl) nameEl.textContent = state.currentUser.name || 'User Account';
    if (emailEl) emailEl.textContent = state.currentUser.email || 'N/A';
    if (roleBadgeEl) {
        if (isUserAdmin) {
            roleBadgeEl.textContent = 'System Administrator (Admin)';
            roleBadgeEl.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
            roleBadgeEl.style.color = '#ffffff';
        } else {
            roleBadgeEl.textContent = state.currentUser.role || state.currentUser.roleBadge || 'Member Account';
            roleBadgeEl.style.background = '';
            roleBadgeEl.style.color = '';
        }
    }

    if (modal) modal.classList.add('active');
};

window.handleProfilePhotoUpload = function (event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file (JPG, PNG, WebP).', 'warning');
        return;
    }

    if (file.size > 3 * 1024 * 1024) {
        showToast('Image file size exceeds 3MB limit. Please choose a smaller image.', 'warning');
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        const photoDataUrl = e.target.result;
        if (!state.currentUser) return;

        state.currentUser.profilePhoto = photoDataUrl;
        localStorage.setItem('mentor_current_user', JSON.stringify(state.currentUser));

        const userInList = state.users.find(u => u.email === state.currentUser.email);
        if (userInList) {
            userInList.profilePhoto = photoDataUrl;
            saveUsersState();
        }

        updateUserProfileUI();
        // Refresh profile page if active
        if (state.activeTab === 'profile') updateProfilePageUI();
        openAccountProfileModal();
        showToast('Profile photo updated successfully!', 'success');
    };

    reader.readAsDataURL(file);
};

window.removeProfilePhoto = function () {
    if (!state.currentUser) return;

    delete state.currentUser.profilePhoto;
    localStorage.setItem('mentor_current_user', JSON.stringify(state.currentUser));

    const userInList = state.users.find(u => u.email === state.currentUser.email);
    if (userInList) {
        delete userInList.profilePhoto;
        saveUsersState();
    }

    const input = document.getElementById('profilePhotoInput');
    if (input) input.value = '';

    updateUserProfileUI();
    openAccountProfileModal();
    showToast('Profile photo removed.', 'info');
};

window.closeAccountProfileModal = function () {
    const modal = document.getElementById('accountProfileModal');
    if (modal) modal.classList.remove('active');
};

/* Handle Profile Password Change via Supabase */
window.handleProfilePasswordChange = async function (event) {
    event.preventDefault();
    const newPass = document.getElementById('profileNewPassword')?.value;
    const confirmPass = document.getElementById('profileConfirmPassword')?.value;

    if (!newPass || newPass.length < 6) {
        showToast('Password must be at least 6 characters.', 'warning');
        return;
    }
    if (newPass !== confirmPass) {
        showToast('Passwords do not match.', 'error');
        return;
    }

    if (state.supabaseClient) {
        try {
            showToast('Updating password...', 'info');
            const { error } = await state.supabaseClient.auth.updateUser({ password: newPass });
            if (error) {
                showToast(error.message, 'error');
            } else {
                showToast('Password updated successfully!', 'success');
                document.getElementById('profileChangePasswordForm')?.reset();
            }
        } catch (err) {
            showToast(`Error: ${err.message}`, 'error');
        }
    } else {
        // Local storage fallback - update password
        if (state.currentUser) {
            const userInList = state.users.find(u => u.email === state.currentUser.email);
            if (userInList) {
                userInList.password = newPass;
                saveUsersState();
            }
            state.currentUser.password = newPass;
            localStorage.setItem('mentor_current_user', JSON.stringify(state.currentUser));
            showToast('Password updated successfully!', 'success');
            document.getElementById('profileChangePasswordForm')?.reset();
        }
    }
};

window.openAuthModal = function (tab = 'login') {
    const modal = document.getElementById('authModal');
    if (!modal) return;
    switchAuthTab(tab);
    modal.classList.add('active');
};

window.closeAuthModal = function () {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('active');
};

window.switchAuthTab = function (tab) {
    state.authMode = tab;
    const tabLogin = document.getElementById('authTabLogin');
    const tabRegister = document.getElementById('authTabRegister');
    const formLogin = document.getElementById('loginForm');
    const formRegister = document.getElementById('registerForm');
    const titleEl = document.getElementById('authModalTitle');

    if (tab === 'login') {
        if (tabLogin) tabLogin.classList.add('active');
        if (tabRegister) tabRegister.classList.remove('active');
        if (formLogin) formLogin.style.display = 'block';
        if (formRegister) formRegister.style.display = 'none';
        if (titleEl) titleEl.textContent = 'Account Access Portal';
    } else {
        if (tabRegister) tabRegister.classList.add('active');
        if (tabLogin) tabLogin.classList.remove('active');
        if (formRegister) formRegister.style.display = 'block';
        if (formLogin) formLogin.style.display = 'none';
        if (titleEl) titleEl.textContent = 'Create New Account';
    }
};

window.fillDemoAccount = function (email, password) {
    switchAuthTab('login');
    const emailInput = document.getElementById('loginEmail');
    const passInput = document.getElementById('loginPassword');
    if (emailInput) emailInput.value = email;
    if (passInput) passInput.value = password;
    showToast(`Demo credentials autofilled for ${email}`, 'info');
};

window.togglePasswordVisibility = function (inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const icon = btnEl.querySelector('.material-symbols-outlined');
    if (input.type === 'password') {
        input.type = 'text';
        if (icon) icon.textContent = 'visibility_off';
    } else {
        input.type = 'password';
        if (icon) icon.textContent = 'visibility';
    }
};

window.updatePasswordStrength = function (password) {
    const bar = document.getElementById('strengthBar');
    const text = document.getElementById('strengthText');
    if (!bar || !text) return;

    if (!password) {
        bar.className = 'password-meter-fill strength-weak';
        bar.style.width = '0%';
        text.textContent = 'Password Strength: Enter password';
        return;
    }

    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) {
        bar.className = 'password-meter-fill strength-weak';
        text.textContent = 'Password Strength: Weak (add letters, numbers & symbols)';
    } else if (score <= 4) {
        bar.className = 'password-meter-fill strength-medium';
        text.textContent = 'Password Strength: Medium (Good password)';
    } else {
        bar.className = 'password-meter-fill strength-strong';
        text.textContent = 'Password Strength: Strong (Excellent security)';
    }

    checkPasswordMatch();
};

window.checkPasswordMatch = function () {
    const pass = document.getElementById('regPassword')?.value || '';
    const confirm = document.getElementById('regConfirmPassword')?.value || '';
    const feedback = document.getElementById('matchFeedback');
    if (!feedback) return;

    if (!confirm) {
        feedback.textContent = '';
        feedback.className = 'match-feedback-text';
        return;
    }

    if (pass === confirm) {
        feedback.textContent = '✓ Passwords match';
        feedback.className = 'match-feedback-text match-success';
    } else {
        feedback.textContent = '✗ Passwords do not match';
        feedback.className = 'match-feedback-text match-error';
    }
};

window.handleLoginSubmit = async function (event) {
    event.preventDefault();
    const email = (document.getElementById('gwLoginEmail')?.value || document.getElementById('loginEmail')?.value || '').trim().toLowerCase();
    const password = document.getElementById('gwLoginPassword')?.value || document.getElementById('loginPassword')?.value;

    if (!email || !password) {
        showToast('Please enter both email and password.', 'warning');
        return;
    }

    // IF SUPABASE IS CONNECTED
    if (state.supabaseClient) {
        try {
            showToast('Authenticating with Supabase...', 'info');
            const { data, error } = await state.supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                showToast(error.message, 'error');
                return;
            }

            if (data && data.user) {
                const fullName = data.user.user_metadata?.full_name || data.user.email.split('@')[0];
                state.currentUser = {
                    id: data.user.id,
                    name: fullName,
                    email: data.user.email,
                    role: 'Supabase User',
                    roleBadge: 'Supabase',
                    avatar: getInitials(fullName),
                    createdAt: data.user.created_at || new Date().toISOString()
                };
                // Supabase manages its own session; no need to also save to mentor_current_user localStorage
                closeAuthModal();
                automaticFetchSystem();
                subscribeToRealtimeGroups();
            }
        } catch (err) {
            showToast(`Supabase Login error: ${err.message}`, 'error');
        }
        return;
    }

    // LOCAL STORAGE FALLBACK LOGIN
    const user = state.users.find(u => u.email.toLowerCase() === email);

    if (!user) {
        showToast('Account not found. Please register a new account.', 'error');
        switchGatewayTab('register');
        const gwRegEmail = document.getElementById('gwRegEmail');
        if (gwRegEmail) gwRegEmail.value = email;
        return;
    }

    if (user.password !== password) {
        showToast('Incorrect password. Please try again.', 'error');
        return;
    }

    // Ensure session has a createdAt so it passes initAuth() validation on next page load
    const sessionUser = { ...user, createdAt: user.createdAt || new Date().toISOString() };
    state.currentUser = sessionUser;
    localStorage.setItem('mentor_current_user', JSON.stringify(sessionUser));
    closeAuthModal();
    automaticFetchSystem();
    subscribeToRealtimeGroups();
};

window.handleRegisterSubmit = async function (event) {
    event.preventDefault();
    const name = (document.getElementById('gwRegFullName')?.value || document.getElementById('regFullName')?.value || '').trim();
    const email = (document.getElementById('gwRegEmail')?.value || document.getElementById('regEmail')?.value || '').trim().toLowerCase();
    const password = document.getElementById('gwRegPassword')?.value || document.getElementById('regPassword')?.value;
    const confirmPassword = document.getElementById('gwRegConfirmPassword')?.value || document.getElementById('regConfirmPassword')?.value;
    const acceptTerms = document.getElementById('gwAcceptTerms')?.checked || document.getElementById('acceptTerms')?.checked;

    if (!name || !email || !password || !confirmPassword) {
        showToast('Please fill out all required fields.', 'warning');
        return;
    }

    if (!acceptTerms) {
        showToast('Please accept the Terms of Service to proceed.', 'warning');
        return;
    }

    if (password !== confirmPassword) {
        showToast('Passwords do not match.', 'error');
        return;
    }

    if (password.length < 6) {
        showToast('Password must be at least 6 characters long.', 'warning');
        return;
    }

    // IF SUPABASE IS CONNECTED
    if (state.supabaseClient) {
        try {
            showToast('Registering user with Supabase...', 'info');
            const { data, error } = await state.supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        full_name: name
                    }
                }
            });

            if (error) {
                showToast(error.message, 'error');
                return;
            }

            if (data) {
                if (data.session && data.user) {
                    state.currentUser = {
                        id: data.user.id,
                        name: name,
                        email: email,
                        role: 'Supabase Member',
                        roleBadge: 'Supabase',
                        avatar: getInitials(name),
                        createdAt: data.user.created_at || new Date().toISOString()
                    };
                    localStorage.setItem('mentor_current_user', JSON.stringify(state.currentUser));
                    closeAuthModal();
                    automaticFetchSystem();
                    subscribeToRealtimeGroups();
                } else if (data.user && !data.session) {
                    // Email confirmation required
                    showToast(`✓ Account created! Please check ${email} for a confirmation link to activate your account.`, 'success');
                    switchGatewayTab('login');
                    const gwEmail = document.getElementById('gwLoginEmail');
                    if (gwEmail) gwEmail.value = email;
                }
            }
        } catch (err) {
            showToast(`Supabase Sign Up error: ${err.message}`, 'error');
        }
        return;
    }

    // LOCAL STORAGE FALLBACK REGISTRATION
    const existing = state.users.find(u => u.email.toLowerCase() === email);
    if (existing) {
        showToast('An account with this email already exists. Please sign in instead.', 'warning');
        switchGatewayTab('login');
        const gwEmail = document.getElementById('gwLoginEmail');
        if (gwEmail) gwEmail.value = email;
        return;
    }

    const newUser = {
        id: 'user-' + Date.now(),
        name: name,
        email: email,
        password: password,
        role: 'Registered Member',
        roleBadge: 'Member',
        avatar: getInitials(name),
        createdAt: new Date().toISOString()
    };

    state.users.push(newUser);
    saveUsersState();

    state.currentUser = newUser;
    localStorage.setItem('mentor_current_user', JSON.stringify(newUser));
    closeAuthModal();
    automaticFetchSystem();
    subscribeToRealtimeGroups();

    showToast(`Account created successfully! Welcome to MentorFlow, ${name}.`, 'success');
};

window.logoutUser = async function () {
    // Unsubscribe realtime before signing out
    unsubscribeRealtime();

    if (state.supabaseClient) {
        try {
            await state.supabaseClient.auth.signOut();
        } catch (err) {
            console.error("Supabase SignOut error:", err);
        }
    }
    state.currentUser = null;
    localStorage.removeItem('mentor_current_user');
    updateUserProfileUI();
    showAuthGateway();
    showToast('Signed out successfully. Returning to Login & Register Gateway.', 'info');
};

window.openForgotPasswordModal = function () {
    closeAuthModal();
    const modal = document.getElementById('forgotPasswordModal');
    if (modal) modal.classList.add('active');
};

window.closeForgotPasswordModal = function () {
    const modal = document.getElementById('forgotPasswordModal');
    if (modal) modal.classList.remove('active');
};

window.handleForgotPasswordSubmit = async function (event) {
    event.preventDefault();
    const email = document.getElementById('resetEmail')?.value.trim();
    if (!email) return;

    if (state.supabaseClient) {
        try {
            showToast('Requesting Supabase password reset...', 'info');
            const { error } = await state.supabaseClient.auth.resetPasswordForEmail(email);
            if (error) {
                showToast(error.message, 'error');
            } else {
                closeForgotPasswordModal();
                showToast(`Supabase password reset link sent to ${email}`, 'success');
            }
        } catch (err) {
            showToast(`Reset error: ${err.message}`, 'error');
        }
        return;
    }

    closeForgotPasswordModal();
    showToast(`Password reset link sent to ${email}`, 'success');
    document.getElementById('forgotPasswordForm')?.reset();
};

