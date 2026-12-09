import { playUiClick } from '../core/audio.js';
import { getItemCount } from '../economy/backpack.js';
import { getItemById } from '../economy/itemCatalog.js';
import {
  COMMUNITY_CHALLENGES,
  COMMUNITY_PROJECTS,
  claimChallengeReward,
  contributeToProject,
  ensureCommunity,
  getTopContributor
} from '../progression/community.js';
import { getSkillSummary, getTotalSkillLevel } from '../progression/skills.js';
import {
  CLASS_DEFS,
  SKILL_NODES,
  ensureSkillTree,
  getNodeStatus,
  setPassiveFocus,
  unlockSkillNode
} from '../progression/skillTree.js';

export function setupProgressionModal({ getState, getMentorInfo, refreshAll, saveGame }) {
  const dialog = document.getElementById('progressionModal');
  const body = document.getElementById('progBody');
  const spPill = document.getElementById('progSpPill');
  const feedbackEl = document.getElementById('progFeedback');

  let tab = 'skills'; // 'skills' | 'tree' | 'community'
  let activeClass = 'forager';

  function showFeedback(msg) {
    if (!msg) {
      feedbackEl.hidden = true;
      return;
    }
    feedbackEl.textContent = msg;
    feedbackEl.hidden = false;
  }

  function render() {
    const gameState = getState();
    const mentor = getMentorInfo();
    spPill.textContent = `✨ ${gameState.skillPoints || 0} SP · Total Lvl ${getTotalSkillLevel(gameState)}`;

    document.querySelectorAll('[data-prog-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.progTab === tab);
    });

    if (tab === 'skills') {
      const summary = getSkillSummary(gameState);
      body.innerHTML = `
        <div class="mentor-banner ${mentor.active ? 'active' : ''}">${mentor.label}</div>
        <div class="catalog-grid">
          ${summary
            .map(
              (s) => `
            <div class="shop-card">
              <div>
                <div class="shop-card-head">
                  <span>${s.icon} ${s.label}</span>
                  <span class="rarity-tag uncommon">Lvl ${s.level}</span>
                </div>
                <p class="shop-desc">${s.desc}</p>
                <div class="bar-bg" style="margin-top:6px;"><div class="bar-fill" style="width:${s.pct}%;background:#2a9d8f"></div></div>
              </div>
              <div class="shop-foot">
                <small>${s.xp} / ${s.needed} XP</small>
                <small style="color:#2a9d8f;font-weight:700">${s.perkPerLevel}</small>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `;
      return;
    }

    if (tab === 'tree') {
      const tree = ensureSkillTree(gameState);
      const nodes = SKILL_NODES.filter((n) => n.classId === activeClass);

      body.innerHTML = `
        <div class="mentor-banner ${mentor.active ? 'active' : ''}">${mentor.label}</div>
        <div class="filter-row">
          ${CLASS_DEFS.map(
            (c) => `<button class="tiny-btn ${activeClass === c.id ? 'active' : ''}" data-class="${c.id}">${c.icon} ${c.label}</button>`
          ).join('')}
        </div>
        <div class="catalog-grid">
          ${nodes
            .map((n) => {
              const st = getNodeStatus(gameState, n.id, mentor);
              const isStudying = tree.studyNodeId === n.id;
              const compNames = n.complements.map((id) => SKILL_NODES.find((x) => x.id === id)?.name || id);
              const confNames = n.conflicts.map((id) => SKILL_NODES.find((x) => x.id === id)?.name || id);

              return `
                <div class="shop-card ${st.owned ? 'owned-node' : ''}">
                  <div>
                    <div class="shop-card-head">
                      <span>${n.name}</span>
                      <span class="rarity-tag ${st.owned ? 'uncommon' : n.tier === 3 ? 'legendary' : 'rare'}">
                        ${st.owned ? 'Owned' : `Tier ${n.tier}`}
                      </span>
                    </div>
                    <p class="shop-desc">${n.effectText}</p>
                    <small class="shop-desc">Requires: <strong>${n.reqSkill} Lvl ${n.reqLevel}</strong></small>
                    ${compNames.length ? `<div class="tree-tag synergy">✨ Synergy: ${compNames.join(', ')}${st.activeComplements.length ? ' (-25% cost!)' : ''}</div>` : ''}
                    ${confNames.length ? `<div class="tree-tag conflict">⚠️ Soft Conflict: ${confNames.join(', ')}${st.activeConflicts.length ? ' (+cost, still unlockable!)' : ''}</div>` : ''}
                    ${
                      !st.owned
                        ? `
                        <div style="margin-top:6px;">
                          <div class="stat-label"><small>📖 Passive Study</small><small>${st.passivePct}%</small></div>
                          <div class="bar-bg"><div class="bar-fill" style="width:${st.passivePct}%;background:#f4a261"></div></div>
                        </div>
                      `
                        : ''
                    }
                  </div>
                  <div class="shop-foot">
                    ${
                      st.owned
                        ? `<span class="empty-hint">Active Perk</span>`
                        : `
                          <button class="tiny-btn ${isStudying ? 'active' : ''}" data-study="${n.id}">
                            ${isStudying ? '📖 Studying...' : 'Study'}
                          </button>
                          <button class="${st.canUnlock ? 'primary' : ''}" data-unlock="${n.id}" ${st.canUnlock ? '' : 'disabled'}>
                            ${st.freeViaPassive ? 'Claim Free!' : `Unlock (${st.spCost} SP)`}
                          </button>
                        `
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

      body.querySelectorAll('[data-class]').forEach((btn) => {
        btn.onclick = () => {
          playUiClick(520);
          activeClass = btn.dataset.class;
          render();
        };
      });

      body.querySelectorAll('[data-study]').forEach((btn) => {
        btn.onclick = () => {
          playUiClick(580);
          setPassiveFocus(gameState, btn.dataset.study);
          showFeedback('Updated Passive Study focus — accumulates automatically over time!');
          saveGame(gameState);
          render();
        };
      });

      body.querySelectorAll('[data-unlock]').forEach((btn) => {
        btn.onclick = () => {
          playUiClick(650);
          const res = unlockSkillNode(gameState, btn.dataset.unlock, mentor);
          showFeedback(res.ok ? `Unlocked ${res.node.name}!` : res.reason);
          refreshAll();
          saveGame(gameState);
          render();
        };
      });
      return;
    }

    // COMMUNITY BUILD BOARD & CHALLENGES
    const com = ensureCommunity(gameState);
    const top = getTopContributor(gameState);
    const yourScore = com.contributors['You'] || 0;

    body.innerHTML = `
      <div class="mentor-banner active">
        🏆 Top Town Contributor: <strong>${top.name}</strong> (${top.score} pts) · Your Pts: <strong>${yourScore}</strong>
        ${com.titles.length ? ` · Titles: ${com.titles.join(', ')}` : ''}
      </div>

      <div class="catalog-grid">
        ${COMMUNITY_PROJECTS.map((p) => {
          const st = com.projects[p.id];
          return `
            <div class="shop-card ${st.completed ? 'owned-node' : ''}">
              <div>
                <div class="shop-card-head">
                  <span>${p.icon} ${p.name}</span>
                  <span class="rarity-tag ${st.completed ? 'uncommon' : 'rare'}">${st.completed ? 'Built!' : 'Building'}</span>
                </div>
                <p class="shop-desc">${st.completed ? p.rewardText : p.desc}</p>
                ${
                  !st.completed
                    ? Object.entries(p.needs)
                        .map(([resKey, req]) => {
                          const cur = st.progress[resKey] || 0;
                          const label = resKey === 'coins' ? '🪙 Coins' : getItemById(resKey)?.label || resKey;
                          const have = resKey === 'coins' ? gameState.coins : getItemCount(gameState, resKey);
                          const done = cur >= req;
                          const step = resKey === 'coins' ? 10 : 1;
                          return `
                            <div class="contrib-row">
                              <span>${label}: <strong>${cur}/${req}</strong></span>
                              ${
                                done
                                  ? `<small>✓</small>`
                                  : `<button class="tiny-btn" data-contrib="${p.id}" data-res="${resKey}" data-amt="${step}" ${have < step ? 'disabled' : ''}>+${step}</button>`
                              }
                            </div>
                          `;
                        })
                        .join('')
                    : ''
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <h3 style="margin:6px 0 0;font-size:0.86rem;">🏅 Community Challenges (Fair Capped Top-Contributor Bonus)</h3>
      <div class="catalog-grid">
        ${COMMUNITY_CHALLENGES.map((ch) => {
          const st = com.challenges[ch.id];
          const pct = Math.min(100, Math.round((st.current / ch.goal) * 100));
          const ready = st.current >= ch.goal && !st.claimed;
          return `
            <div class="shop-card">
              <div>
                <div class="shop-card-head">
                  <span>${ch.icon} ${ch.name}</span>
                  <span class="rarity-tag">${st.current}/${ch.goal}</span>
                </div>
                <div class="bar-bg" style="margin:6px 0;"><div class="bar-fill" style="width:${pct}%;background:#e76f51"></div></div>
                <p class="shop-desc">Reward: ${ch.baseRewardCoins}c (+${ch.topBonusCoins}c &amp; ${ch.topTitle} for top contributor)</p>
              </div>
              <div class="shop-foot">
                ${
                  st.claimed
                    ? `<span class="empty-hint">Claimed ✓</span>`
                    : `<button class="${ready ? 'primary' : ''}" data-claim="${ch.id}" ${ready ? '' : 'disabled'}>Claim Reward</button>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    body.querySelectorAll('[data-contrib]').forEach((btn) => {
      btn.onclick = () => {
        playUiClick(600);
        const res = contributeToProject(gameState, btn.dataset.contrib, btn.dataset.res, Number(btn.dataset.amt));
        showFeedback(res.ok ? (res.completed ? '🎉 Building completed!' : 'Contributed to Town Project!') : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      };
    });

    body.querySelectorAll('[data-claim]').forEach((btn) => {
      btn.onclick = () => {
        playUiClick(680);
        const res = claimChallengeReward(gameState, btn.dataset.claim);
        showFeedback(res.ok ? `Claimed +${res.coins}c!` : res.reason);
        refreshAll();
        saveGame(gameState);
        render();
      };
    });
  }

  document.querySelectorAll('[data-prog-tab]').forEach((btn) => {
    btn.onclick = () => {
      playUiClick(520);
      tab = btn.dataset.progTab;
      showFeedback('');
      render();
    };
  });

  document.getElementById('btnCloseProg').onclick = () => dialog.close();

  return {
    open(targetTab = 'skills') {
      tab = targetTab;
      showFeedback('');
      render();
      if (!dialog.open) dialog.showModal();
    },
    refreshIfOpen() {
      if (dialog.open) render();
    }
  };
}