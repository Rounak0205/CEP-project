// Lumina - Smart Guide Allocation System App Logic

let state = {
    domains: [...INITIAL_DOMAINS],
    guides: JSON.parse(localStorage.getItem('lumina_guides')) || [...INITIAL_GUIDES],
    groups: JSON.parse(localStorage.getItem('lumina_groups')) || [...INITIAL_GROUPS],
    activeTab: 'create_allocate',
    memberCount: 1,
    editingGuideId: null,
    editingGroupId: null,
    editGroupMemberCount: 1
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    populateDomainSelects();
    renderRoster();
    renderDashboard();
    initGroupForm();
    updateHeaderStats();
});

function saveState() {
    localStorage.setItem('lumina_guides', JSON.stringify(state.guides));
    localStorage.setItem('lumina_groups', JSON.stringify(state.groups));
    updateHeaderStats();
}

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
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetTab = btn.getAttribute('data-tab');
            switchTab(targetTab);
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
    if (tabId === 'simulator') renderSimulator();
}

function populateDomainSelects() {
    const groupDomainSelect = document.getElementById('groupDomain');
    const filterDomainSelect = document.getElementById('filterDomain');
    const guidePrimaryDomainSelect = document.getElementById('guidePrimaryDomain');
    const editGroupDomainSelect = document.getElementById('editGroupDomain');

    const domainOptionsHtml = state.domains.map(d => `<option value="${d.id}">${d.name}</option>`).join('');

    if (groupDomainSelect) groupDomainSelect.innerHTML = `<option value="" disabled selected>Select Technical Domain...</option>` + domainOptionsHtml;
    if (filterDomainSelect) filterDomainSelect.innerHTML = `<option value="all">All Domains</option>` + domainOptionsHtml;
    if (guidePrimaryDomainSelect) guidePrimaryDomainSelect.innerHTML = domainOptionsHtml;
    if (editGroupDomainSelect) editGroupDomainSelect.innerHTML = domainOptionsHtml;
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
            error: `All faculty guides specializing in ${domainObj.name} or related fields are currently at maximum allocation quota.`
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
        matchReason = `Exact domain match with ${bestMatch.guide.name}. Load balanced (${bestMatch.currentLoad}/${bestMatch.maxCap} groups allocated).`;
    } else if (bestMatch.isNearMatch) {
        matchReason = `Skill match found in ${bestMatch.guide.primaryDomainId} domain with available workload quota (${bestMatch.currentLoad}/${bestMatch.maxCap}).`;
    } else {
        matchReason = `Assigned based on available capacity and technical cross-competency.`;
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

    if (addMemberBtn) {
        addMemberBtn.addEventListener('click', () => {
            if (state.memberCount >= 5) {
                showToast("Group size limit reached! A group can have up to 5 members maximum.", "warning");
                return;
            }
            state.memberCount++;
            renderMemberRows();
        });
    }

    if (domainSelect) {
        domainSelect.addEventListener('change', updateLiveAllocationPreview);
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
        if (state.memberCount >= 5) {
            addMemberBtn.classList.add('opacity-50');
        } else {
            addMemberBtn.classList.remove('opacity-50');
        }
    }

    let html = '';
    for (let i = 0; i < state.memberCount; i++) {
        const isLeader = i === 0;
        html += `
            <div class="member-row" data-index="${i}">
                <div class="member-row-header">
                    <div class="member-tag">
                        <span class="material-symbols-outlined">${isLeader ? 'stars' : 'person'}</span>
                        <span>${isLeader ? 'Member 1 (Team Leader & Contact)' : `Member ${i + 1}`}</span>
                    </div>
                    ${!isLeader ? `
                        <button type="button" class="remove-member-btn" onclick="removeMemberRow(${i})" title="Remove Member">
                            <span class="material-symbols-outlined">delete</span>
                        </button>
                    ` : ''}
                </div>
                <div class="member-inputs">
                    <div>
                        <input type="text" class="form-control member-name" placeholder="Full Name *" required />
                    </div>
                    <div>
                        <input type="text" class="form-control member-id" placeholder="Student ID *" required />
                    </div>
                    <div>
                        <input type="email" class="form-control member-email" placeholder="Email Address *" required />
                    </div>
                    <div>
                        <input type="text" class="form-control member-role" placeholder="${isLeader ? 'Team Lead' : 'e.g. Developer, Designer'}" required />
                    </div>
                </div>
            </div>
        `;
    }
    container.innerHTML = html;
}

window.removeMemberRow = function(index) {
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
    const projectTitle = document.getElementById('projectTitle').value;
    const previewContainer = document.getElementById('liveAllocationPreview');

    if (!previewContainer) return;

    if (!domainId) {
        previewContainer.innerHTML = `
            <div class="glass-card" style="padding: 1.5rem 2rem; display: flex; align-items: center; justify-content: space-between; border-color: rgba(99, 102, 241, 0.2);">
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div class="icon-pill" style="width: 44px; height: 44px; background: var(--primary-glow); color: var(--primary-container);">
                        <span class="material-symbols-outlined" style="font-size: 1.6rem;">hub</span>
                    </div>
                    <div>
                        <h4 style="font-family: var(--font-display); font-weight: 800; font-size: 1.1rem; color: var(--on-surface);">Smart Allocation Solver</h4>
                        <p style="font-size: 0.86rem; color: var(--on-surface-variant);">Select a technical domain above to simulate real-time faculty guide matching</p>
                    </div>
                </div>
                <span class="chip chip-domain">Awaiting Domain Selection</span>
            </div>
        `;
        return;
    }

    const allocation = allocateGuideForGroup(domainId, projectTitle);

    if (allocation.error) {
        previewContainer.innerHTML = `
            <div class="glass-card" style="padding: 1.5rem 2rem; display: flex; align-items: center; justify-content: space-between; border-color: var(--error); background: #fff5f5;">
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div class="icon-pill" style="width: 44px; height: 44px; background: var(--error-container); color: var(--error);">
                        <span class="material-symbols-outlined" style="font-size: 1.6rem;">warning</span>
                    </div>
                    <div>
                        <h4 style="font-family: var(--font-display); font-weight: 800; font-size: 1.1rem; color: var(--error);">Faculty Quota Reached</h4>
                        <p style="font-size: 0.86rem; color: var(--on-surface-variant);">${allocation.error}</p>
                    </div>
                </div>
                <span class="chip chip-warning">Quota Full</span>
            </div>
        `;
        return;
    }

    const guide = allocation.matchedGuide;
    previewContainer.innerHTML = `
        <div class="glass-card" style="padding: 1.6rem 2rem; border-color: var(--tertiary-container); box-shadow: 0 12px 30px var(--tertiary-glow);">
            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
                <div style="display: flex; align-items: center; gap: 1.25rem;">
                    <div>
                        <span class="chip chip-success" style="margin-bottom: 0.35rem;">
                            <span class="pulse-dot"></span>
                            Matched Faculty Guide
                        </span>
                        <h3 style="font-family: var(--font-display); font-weight: 800; font-size: 1.3rem; color: var(--on-surface);">${guide.name}</h3>
                        <p style="font-size: 0.86rem; color: var(--on-surface-variant); font-weight: 500;">${guide.title}</p>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 1.5rem;">
                    <div class="match-score-pill">
                        <span class="material-symbols-outlined" style="font-size: 1.1rem;">verified</span>
                        <span>${allocation.confidence}% Confidence</span>
                    </div>
                    <div style="text-align: right;">
                        <span style="font-size: 0.78rem; font-weight: 700; color: var(--on-surface-variant); text-transform: uppercase;">Quota Status</span>
                        <div style="font-size: 0.95rem; font-weight: 800; color: var(--primary-container);">${guide.allocatedGroupIds.length} / ${guide.maxCapacity} Groups</div>
                    </div>
                </div>
            </div>
            <div style="margin-top: 1rem; padding-top: 0.85rem; border-top: 1px dashed var(--outline-variant); font-size: 0.86rem; color: var(--on-surface-variant);">
                <strong>Algorithm Rationale:</strong> ${allocation.matchReason}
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
        showToast("Please fill in all required project fields.", "error");
        return;
    }

    const memberRows = document.querySelectorAll('.member-row');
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
        showToast("Please complete all member input fields.", "error");
        return;
    }

    if (members.length > 5) {
        showToast("A group cannot exceed 5 members.", "error");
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

    showToast(`Success! ${groupName} created & automatically allocated to ${matchedGuide.name}.`, "success");

    document.getElementById('createGroupForm').reset();
    state.memberCount = 1;
    renderMemberRows();
    updateLiveAllocationPreview();

    setTimeout(() => {
        switchTab('dashboard');
    }, 1200);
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
                             group.members.some(m => m.name.toLowerCase().includes(query));
        const matchesDomain = filterDomain === 'all' || group.domainId === filterDomain;
        return matchesQuery && matchesDomain;
    });

    if (filteredGroups.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 2rem;" class="glass-panel">
                <span class="material-symbols-outlined" style="font-size: 3.5rem; color: var(--outline);">group_off</span>
                <h3 style="font-family: var(--font-display); font-size: 1.3rem; font-weight: 800; margin-top: 1rem;">No Groups Found</h3>
                <p style="color: var(--on-surface-variant); font-size: 0.9rem;">Try adjusting your search query or domain filter.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filteredGroups.map(group => {
        const guide = state.guides.find(g => g.id === group.allocatedGuideId);
        return `
            <div class="glass-card group-card">
                <div>
                    <div class="group-card-header">
                        <div>
                            <h3 class="group-title">${group.name}</h3>
                            <span class="chip chip-domain">${group.domainName}</span>
                        </div>
                        <div style="display: flex; gap: 0.4rem; align-items: center;">
                            <span class="chip chip-success">${group.members.length} / 5 Members</span>
                            <button class="btn btn-secondary btn-sm" onclick="openEditGroupModal('${group.id}')" title="Edit Group">
                                <span class="material-symbols-outlined" style="font-size: 1rem;">edit</span>
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="deleteGroup('${group.id}')" title="Delete Group" style="color: var(--error);">
                                <span class="material-symbols-outlined" style="font-size: 1rem;">delete</span>
                            </button>
                        </div>
                    </div>
                    <p class="group-project">${group.projectTitle}</p>
                    ${group.description ? `<p style="font-size: 0.83rem; color: var(--on-surface-variant); margin-bottom: 0.85rem;">${group.description}</p>` : ''}
                    
                    <div class="member-list-mini">
                        <div style="font-size: 0.78rem; font-weight: 700; color: var(--on-surface-variant); text-transform: uppercase; margin-bottom: 0.4rem;">Group Roster (${group.members.length})</div>
                        ${group.members.map(m => `
                            <div class="member-chip-item">
                                <span><strong>${m.name}</strong> (${m.studentId})</span>
                                <span style="font-size: 0.75rem; color: var(--primary-container); font-weight: 600;">${m.role}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div>
                    <div class="assigned-guide-box">
                        <div>
                            <div style="font-size: 0.72rem; font-weight: 700; color: var(--on-surface-variant); text-transform: uppercase; letter-spacing: 0.05em;">Allocated Faculty Guide</div>
                            <div style="font-size: 0.98rem; font-weight: 800; color: var(--on-surface); margin-top: 0.15rem;">${guide ? guide.name : 'Unassigned'}</div>
                        </div>
                        <button class="btn btn-outline-primary btn-sm" onclick="openReallocateModal('${group.id}')" title="Change Guide">
                            <span class="material-symbols-outlined" style="font-size: 1rem;">swap_horiz</span>
                            Reallocate
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/* Faculty Roster View Renderer - Clean Typography (No Image Box) */
function renderRoster() {
    const grid = document.getElementById('rosterGuidesGrid');
    if (!grid) return;

    grid.innerHTML = state.guides.map(guide => {
        const allocatedCount = guide.allocatedGroupIds.length;
        const capacityPct = Math.round((allocatedCount / guide.maxCapacity) * 100);
        const isFull = allocatedCount >= guide.maxCapacity;

        return `
            <div class="glass-card guide-card">
                <div>
                    <div class="guide-header-typography">
                        <div class="guide-header-title">
                            <h3>${guide.name}</h3>
                            <p>${guide.title}</p>
                        </div>
                        <div style="display: flex; gap: 0.35rem;">
                            <button class="btn btn-secondary btn-sm" onclick="openEditGuideModal('${guide.id}')" title="Edit Faculty">
                                <span class="material-symbols-outlined" style="font-size: 1rem;">edit</span>
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="deleteGuide('${guide.id}')" title="Delete Faculty" style="color: var(--error);">
                                <span class="material-symbols-outlined" style="font-size: 1rem;">delete</span>
                            </button>
                        </div>
                    </div>

                    <div style="margin-bottom: 0.95rem;">
                        <span class="chip chip-domain">
                            <span class="pulse-dot"></span>
                            Primary Domain: ${getDomainName(guide.primaryDomainId)}
                        </span>
                    </div>

                    <div style="font-size: 0.78rem; font-weight: 700; color: var(--on-surface-variant); text-transform: uppercase; margin-bottom: 0.45rem;">Skills & Technical Expertise</div>
                    <div class="skill-chips-wrapper">
                        ${guide.skills.map(s => `<span class="chip chip-secondary">${s}</span>`).join('')}
                    </div>
                </div>

                <div class="capacity-meter-box">
                    <div class="capacity-labels">
                        <span>Allocation Workload Quota</span>
                        <span style="color: ${isFull ? 'var(--error)' : 'var(--primary-container)'}; font-weight: 800;">
                            ${allocatedCount} / ${guide.maxCapacity} Groups ${isFull ? '(QUOTA FULL)' : ''}
                        </span>
                    </div>
                    <div class="progress-bar-bg">
                        <div class="progress-bar-fill ${isFull ? 'full' : ''}" style="width: ${capacityPct}%;"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function getDomainName(domainId) {
    const d = state.domains.find(item => item.id === domainId);
    return d ? d.name : domainId;
}

/* Simulator / Solver Test Lab Renderer */
function renderSimulator() {
    const simDomainSelect = document.getElementById('simDomainSelect');
    if (!simDomainSelect) return;

    simDomainSelect.innerHTML = state.domains.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
    runSimulation();
}

window.runSimulation = function() {
    const domainId = document.getElementById('simDomainSelect').value;
    const simResults = document.getElementById('simResultsContainer');
    if (!simResults) return;

    const allocation = allocateGuideForGroup(domainId, "Simulation Test Project");

    if (allocation.error) {
        simResults.innerHTML = `
            <div class="glass-panel" style="padding: 2rem; text-align: center;">
                <span class="material-symbols-outlined" style="font-size: 3.5rem; color: var(--error);">error</span>
                <h3 style="color: var(--error); font-family: var(--font-display); font-size: 1.3rem; font-weight: 800; margin-top: 0.5rem;">Allocation Failed</h3>
                <p>${allocation.error}</p>
            </div>
        `;
        return;
    }

    const best = allocation.matchedGuide;
    const all = allocation.allCandidates || [];

    simResults.innerHTML = `
        <div class="glass-panel" style="padding: 1.85rem; margin-bottom: 1.75rem; border-color: var(--tertiary-container); box-shadow: 0 15px 35px var(--tertiary-glow);">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
                <div>
                    <div class="chip chip-success" style="margin-bottom: 0.35rem;">
                        <span class="pulse-dot"></span>
                        Rank #1 Best Match Selected
                    </div>
                    <h3 style="font-family: var(--font-display); font-size: 1.3rem; font-weight: 800;">${best.name}</h3>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 1.6rem; font-weight: 800; color: var(--tertiary);">${allocation.confidence}%</div>
                    <div style="font-size: 0.78rem; color: var(--on-surface-variant); font-weight: 600;">Match Score</div>
                </div>
            </div>
            <p style="font-size: 0.9rem; color: var(--on-surface-variant); background: #ffffff; padding: 0.9rem 1.1rem; border-radius: var(--radius-md); border: 1.5px solid var(--outline-variant);">
                <strong>Algorithm Rationale:</strong> ${allocation.matchReason}
            </p>
        </div>

        <h4 style="font-family: var(--font-display); font-size: 1.15rem; font-weight: 800; margin-bottom: 1rem;">All Faculty Candidate Rankings</h4>
        <div style="display: flex; flex-direction: column; gap: 0.85rem;">
            ${all.map((c, idx) => `
                <div class="glass-card" style="padding: 1.1rem 1.4rem; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 1.25rem;">
                        <span style="font-family: var(--font-display); font-weight: 800; font-size: 1.2rem; width: 32px; color: var(--primary-container);">#${idx + 1}</span>
                        <div>
                            <div style="font-weight: 800; font-size: 1.05rem; color: var(--on-surface);">${c.guide.name}</div>
                            <div style="font-size: 0.8rem; color: var(--on-surface-variant); font-weight: 500;">
                                Domain: ${getDomainName(c.guide.primaryDomainId)} | Load: ${c.currentLoad}/${c.maxCap}
                            </div>
                        </div>
                    </div>
                    <div style="text-align: right;">
                        <span class="chip ${c.isFull ? 'chip-warning' : (c.totalScore > 50 ? 'chip-success' : 'chip-domain')}">
                            ${c.isFull ? 'Quota Full' : `Score: ${Math.round(c.totalScore)}`}
                        </span>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
};

/* Reallocate Modal Logic */
window.openReallocateModal = function(groupId) {
    const group = state.groups.find(g => g.id === groupId);
    if (!group) return;

    const modal = document.getElementById('reallocateModal');
    const modalContent = document.getElementById('reallocateModalBody');

    if (!modal || !modalContent) return;

    modalContent.innerHTML = `
        <div style="margin-bottom: 1.25rem;">
            <p style="font-size: 0.88rem; color: var(--on-surface-variant);">Reallocating guide for group:</p>
            <h4 style="font-family: var(--font-display); font-size: 1.25rem; font-weight: 800;">${group.name}</h4>
            <p style="font-size: 0.85rem; color: var(--primary-container); font-weight: 600;">Domain: ${group.domainName}</p>
        </div>

        <div class="form-group">
            <label class="form-label">Select New Faculty Guide</label>
            <select id="newGuideSelect" class="form-control">
                ${state.guides.map(g => {
                    const isCurrent = g.id === group.allocatedGuideId;
                    const isFull = g.allocatedGroupIds.length >= g.maxCapacity && !isCurrent;
                    return `
                        <option value="${g.id}" ${isCurrent ? 'selected' : ''} ${isFull ? 'disabled' : ''}>
                            ${g.name} (${getDomainName(g.primaryDomainId)}) - ${g.allocatedGroupIds.length}/${g.maxCapacity} Groups ${isFull ? '[FULL]' : ''}
                        </option>
                    `;
                }).join('')}
            </select>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 1rem; margin-top: 1.5rem;">
            <button type="button" class="btn btn-secondary" onclick="closeReallocateModal()">Cancel</button>
            <button type="button" class="btn btn-primary" onclick="confirmReallocation('${group.id}')">Confirm Reallocation</button>
        </div>
    `;

    modal.classList.add('active');
};

window.closeReallocateModal = function() {
    const modal = document.getElementById('reallocateModal');
    if (modal) modal.classList.remove('active');
};

window.confirmReallocation = function(groupId) {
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
        group.matchReason = `Manually reallocated to ${newGuide.name} by administrator.`;
    }

    saveState();
    closeReallocateModal();
    renderDashboard();
    renderRoster();
    showToast(`Successfully reallocated ${group.name} to ${newGuide.name}.`, "success");
};

/* Faculty Guide Add & Edit & Delete Modal Controllers */
window.openAddGuideModal = function() {
    state.editingGuideId = null;
    document.getElementById('guideModalTitle').textContent = "Add New Faculty Guide";
    document.getElementById('guideModalSubmitBtn').textContent = "Add Faculty Member";
    
    document.getElementById('guideName').value = "";
    document.getElementById('guideTitle').value = "";
    document.getElementById('guideEmail').value = "";
    document.getElementById('guideSkills').value = "";
    document.getElementById('guideCapacity').value = "3";

    const modal = document.getElementById('addGuideModal');
    if (modal) modal.classList.add('active');
};

window.openEditGuideModal = function(guideId) {
    const guide = state.guides.find(g => g.id === guideId);
    if (!guide) return;

    state.editingGuideId = guideId;
    document.getElementById('guideModalTitle').textContent = `Edit Faculty: ${guide.name}`;
    document.getElementById('guideModalSubmitBtn').textContent = "Save Changes";

    document.getElementById('guideName').value = guide.name;
    document.getElementById('guideTitle').value = guide.title;
    document.getElementById('guideEmail').value = guide.email;
    document.getElementById('guidePrimaryDomain').value = guide.primaryDomainId;
    document.getElementById('guideCapacity').value = guide.maxCapacity;
    document.getElementById('guideSkills').value = guide.skills.join(', ');

    const modal = document.getElementById('addGuideModal');
    if (modal) modal.classList.add('active');
};

window.closeAddGuideModal = function() {
    const modal = document.getElementById('addGuideModal');
    if (modal) modal.classList.remove('active');
    state.editingGuideId = null;
};

window.handleAddGuideSubmission = function(e) {
    e.preventDefault();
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
        showToast(`Updated details for ${name}.`, "success");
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
        showToast(`Added ${name} to faculty roster with quota of ${maxCapacity} groups.`, "success");
    }

    saveState();
    closeAddGuideModal();
    renderRoster();
    renderDashboard();
};

window.deleteGuide = function(guideId) {
    const guide = state.guides.find(g => g.id === guideId);
    if (!guide) return;

    if (confirm(`Are you sure you want to delete ${guide.name}?`)) {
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
        showToast(`Faculty guide ${guide.name} deleted.`, "info");
    }
};

/* Group Edit & Delete Controllers */
window.openEditGroupModal = function(groupId) {
    const group = state.groups.find(g => g.id === groupId);
    if (!group) return;

    state.editingGroupId = groupId;
    state.editGroupMemberCount = group.members.length;

    document.getElementById('editGroupName').value = group.name;
    document.getElementById('editProjectTitle').value = group.projectTitle;
    document.getElementById('editGroupDescription').value = group.description || '';
    document.getElementById('editGroupDomain').value = group.domainId;

    renderEditGroupMembers(group.members);

    const modal = document.getElementById('editGroupModal');
    if (modal) modal.classList.add('active');
};

function renderEditGroupMembers(existingMembers = []) {
    const container = document.getElementById('editMembersContainer');
    const badge = document.getElementById('editMemberCountBadge');
    const addBtn = document.getElementById('editAddMemberBtn');

    if (!container) return;

    if (badge) badge.textContent = `${state.editGroupMemberCount} / 5 Members`;
    if (addBtn) addBtn.disabled = state.editGroupMemberCount >= 5;

    let html = '';
    for (let i = 0; i < state.editGroupMemberCount; i++) {
        const mem = existingMembers[i] || { name: '', studentId: '', email: '', role: '' };
        const isLeader = i === 0;

        html += `
            <div class="member-row edit-member-row" data-index="${i}">
                <div class="member-row-header">
                    <div class="member-tag">
                        <span class="material-symbols-outlined">${isLeader ? 'stars' : 'person'}</span>
                        <span>${isLeader ? 'Member 1 (Team Leader)' : `Member ${i + 1}`}</span>
                    </div>
                    ${!isLeader ? `
                        <button type="button" class="remove-member-btn" onclick="removeEditMemberRow(${i})" title="Remove Member">
                            <span class="material-symbols-outlined">delete</span>
                        </button>
                    ` : ''}
                </div>
                <div class="member-inputs">
                    <div>
                        <input type="text" class="form-control edit-member-name" value="${mem.name}" placeholder="Full Name *" required />
                    </div>
                    <div>
                        <input type="text" class="form-control edit-member-id" value="${mem.studentId}" placeholder="Student ID *" required />
                    </div>
                    <div>
                        <input type="email" class="form-control edit-member-email" value="${mem.email}" placeholder="Email Address *" required />
                    </div>
                    <div>
                        <input type="text" class="form-control edit-member-role" value="${mem.role}" placeholder="${isLeader ? 'Team Lead' : 'e.g. Developer'}" required />
                    </div>
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

window.addEditMemberRow = function() {
    if (state.editGroupMemberCount >= 5) {
        showToast("Maximum 5 members per group.", "warning");
        return;
    }
    state.editGroupMemberCount++;
    const currentInputs = collectEditMemberInputs();
    renderEditGroupMembers(currentInputs);
};

window.removeEditMemberRow = function(index) {
    if (state.editGroupMemberCount <= 1) {
        showToast("Group must have at least 1 member.", "warning");
        return;
    }
    state.editGroupMemberCount--;
    const currentInputs = collectEditMemberInputs();
    currentInputs.splice(index, 1);
    renderEditGroupMembers(currentInputs);
};

function collectEditMemberInputs() {
    const rows = document.querySelectorAll('.edit-member-row');
    const members = [];
    rows.forEach(r => {
        members.push({
            name: r.querySelector('.edit-member-name').value,
            studentId: r.querySelector('.edit-member-id').value,
            email: r.querySelector('.edit-member-email').value,
            role: r.querySelector('.edit-member-role').value
        });
    });
    return members;
}

window.closeEditGroupModal = function() {
    const modal = document.getElementById('editGroupModal');
    if (modal) modal.classList.remove('active');
    state.editingGroupId = null;
};

window.handleSaveGroup = function(e) {
    e.preventDefault();

    const group = state.groups.find(g => g.id === state.editingGroupId);
    if (!group) return;

    const name = document.getElementById('editGroupName').value.trim();
    const projectTitle = document.getElementById('editProjectTitle').value.trim();
    const description = document.getElementById('editGroupDescription').value.trim();
    const domainId = document.getElementById('editGroupDomain').value;
    const autoReallocate = document.getElementById('editAutoReallocateCheck').checked;

    const members = collectEditMemberInputs();
    let isValid = true;
    members.forEach(m => {
        if (!m.name || !m.studentId || !m.email) isValid = false;
    });

    if (!isValid || members.length === 0) {
        showToast("Please complete all member input fields.", "error");
        return;
    }

    if (members.length > 5) {
        showToast("Group cannot exceed 5 members.", "error");
        return;
    }

    const domainObj = state.domains.find(d => d.id === domainId);

    group.name = name;
    group.projectTitle = projectTitle;
    group.description = description;
    group.members = members;

    if (autoReallocate || group.domainId !== domainId) {
        const oldGuide = state.guides.find(g => g.id === group.allocatedGuideId);
        if (oldGuide) {
            oldGuide.allocatedGroupIds = oldGuide.allocatedGroupIds.filter(id => id !== group.id);
        }

        group.domainId = domainId;
        group.domainName = domainObj ? domainObj.name : domainId;

        const realloc = allocateGuideForGroup(domainId, projectTitle, description);
        if (realloc && realloc.matchedGuide) {
            group.allocatedGuideId = realloc.matchedGuide.id;
            group.matchConfidence = realloc.confidence;
            group.matchReason = realloc.matchReason;
            realloc.matchedGuide.allocatedGroupIds.push(group.id);
            showToast(`Updated ${name} and reallocated to ${realloc.matchedGuide.name}.`, "success");
        } else {
            group.allocatedGuideId = null;
            group.matchReason = "Unassigned (Quota limit reached for this domain).";
            showToast(`Updated ${name}, but no eligible guide was available.`, "warning");
        }
    } else {
        group.domainId = domainId;
        group.domainName = domainObj ? domainObj.name : domainId;
        showToast(`Saved updates for group ${name}.`, "success");
    }

    saveState();
    closeEditGroupModal();
    renderDashboard();
    renderRoster();
};

window.deleteGroup = function(groupId) {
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

/* Toast Notifications */
function showToast(message, type = "info") {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.style.cssText = `
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        `;
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'glass-panel';
    toast.style.cssText = `
        padding: 0.9rem 1.4rem;
        border-radius: var(--radius-md);
        font-size: 0.9rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 0.75rem;
        box-shadow: 0 10px 25px rgba(0,0,0,0.15);
        animation: fadeIn 0.3s ease;
        background: #ffffff;
    `;

    if (type === 'success') {
        toast.style.borderLeft = '4px solid var(--tertiary-container)';
        toast.innerHTML = `<span class="material-symbols-outlined" style="color: var(--tertiary);">check_circle</span> ${message}`;
    } else if (type === 'error') {
        toast.style.borderLeft = '4px solid var(--error)';
        toast.innerHTML = `<span class="material-symbols-outlined" style="color: var(--error);">error</span> ${message}`;
    } else if (type === 'warning') {
        toast.style.borderLeft = '4px solid #f59e0b';
        toast.innerHTML = `<span class="material-symbols-outlined" style="color: #f59e0b;">warning</span> ${message}`;
    } else {
        toast.style.borderLeft = '4px solid var(--primary-container)';
        toast.innerHTML = `<span class="material-symbols-outlined" style="color: var(--primary-container);">info</span> ${message}`;
    }

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}
