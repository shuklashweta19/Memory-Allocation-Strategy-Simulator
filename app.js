/**
 * Memory Allocation Simulator — Frontend Application
 * SDG 12: Responsible Consumption & Production
 * 
 * Handles: UI interactions, API calls, visualizations,
 *          animations, comparison mode, demo scenarios
 */

const API = 'http://localhost:3000/api';

// ========== STATE ==========
let state = {
  totalMemory: 0,
  blocks: [],
  processes: [],
  metrics: {},
  history: [],
  selectedAlgorithm: 'firstFit',
  initialized: false
};

// Demo scenarios for preloaded test cases
const DEMO_SCENARIOS = [
  {
    name: 'Web Server Simulation',
    totalMemory: 512,
    processes: [
      { name: 'Apache', size: 80 },
      { name: 'MySQL', size: 120 },
      { name: 'PHP', size: 60 },
      { name: 'Redis', size: 40 },
      { name: 'Nginx', size: 50 },
      { name: 'NodeJS', size: 90 }
    ]
  },
  {
    name: 'Desktop OS Simulation',
    totalMemory: 1024,
    processes: [
      { name: 'OS Kernel', size: 150 },
      { name: 'Chrome', size: 200 },
      { name: 'Photoshop', size: 300 },
      { name: 'VS Code', size: 180 },
      { name: 'Spotify', size: 80 }
    ]
  },
  {
    name: 'Embedded System',
    totalMemory: 256,
    processes: [
      { name: 'SensorDrv', size: 30 },
      { name: 'NetStack', size: 50 },
      { name: 'UI', size: 40 },
      { name: 'Logger', size: 20 },
      { name: 'Crypto', size: 35 }
    ]
  }
];

// Step-by-step educational content
const TUTORIAL_STEPS = [
  {
    title: '🧠 What is Memory Allocation?',
    desc: 'When a computer runs programs (processes), each process needs a portion of RAM (memory). The OS must decide HOW to assign memory blocks to processes. This is called Memory Allocation.',
    memorySetup: null
  },
  {
    title: '⬛ First Fit Algorithm',
    desc: 'First Fit scans memory from the start and allocates the FIRST block large enough for the process. It is fast but can cause fragmentation at the start of memory.',
    algo: 'firstFit',
    highlight: 'Speed over efficiency. First available slot wins.'
  },
  {
    title: '✅ Best Fit Algorithm',
    desc: 'Best Fit searches ALL free blocks and chooses the SMALLEST one that still fits the process. This minimizes wasted space (internal fragmentation) but is slower.',
    algo: 'bestFit',
    highlight: 'Efficiency over speed. Find the tightest fit.'
  },
  {
    title: '📦 Worst Fit Algorithm',
    desc: 'Worst Fit allocates the LARGEST available block. The idea is to leave large leftover blocks that can accommodate future processes. However, it often wastes the most memory.',
    algo: 'worstFit',
    highlight: 'Leaves large remaining holes intentionally.'
  },
  {
    title: '🌍 SDG 12 — Responsible Consumption',
    desc: 'Just like physical resources, digital memory is finite. Inefficient allocation = resource wastage. Best Fit mirrors the SDG 12 principle: use only what you need, waste nothing. The Sustainability Score measures how responsibly your memory is being managed.',
    highlight: '♻️ Efficient memory use = Responsible digital consumption.'
  },
  {
    title: '📊 Fragmentation — The Hidden Waste',
    desc: 'External Fragmentation occurs when free memory is split into small, non-contiguous blocks. Even if total free memory is enough, a process may fail because no SINGLE block is big enough. This is wasted potential — just like unused resources in the real world.',
    highlight: 'Defragmentation = consolidating scattered free memory into usable blocks.'
  }
];

let currentStep = 0;
let demoScenarioIndex = 0;

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  showToast('info', '💾 Simulator ready. Set memory size to begin.');
});

// ========== EVENT BINDING ==========
function bindEvents() {
  // Init memory
  document.getElementById('initBtn').addEventListener('click', initMemory);

  // Preset buttons
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('totalMemory').value = btn.dataset.val;
      initMemory();
    });
  });

  // Algorithm selection
  document.querySelectorAll('.algo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.algo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedAlgorithm = btn.dataset.algo;
      showToast('info', `Algorithm: ${getAlgoName(state.selectedAlgorithm)} selected`);
    });
  });

  // Allocate
  document.getElementById('allocBtn').addEventListener('click', allocateProcess);

  // Actions
  document.getElementById('compareBtn').addEventListener('click', openCompareModal);
  document.getElementById('demoBtn').addEventListener('click', runDemo);
  document.getElementById('exportBtn').addEventListener('click', exportReport);
  document.getElementById('resetBtn').addEventListener('click', resetSimulator);
  document.getElementById('clearLogBtn').addEventListener('click', clearLog);

  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);

  // Compare modal
  document.getElementById('closeCompare').addEventListener('click', () => {
    document.getElementById('compareModal').classList.remove('open');
  });
  document.getElementById('runCompareBtn').addEventListener('click', runComparison);

  // Step modal
  document.getElementById('closeStep').addEventListener('click', () => {
    document.getElementById('stepModal').classList.remove('open');
  });
  document.getElementById('prevStep').addEventListener('click', () => {
    if (currentStep > 0) { currentStep--; renderStep(); }
  });
  document.getElementById('nextStep').addEventListener('click', () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) { currentStep++; renderStep(); }
  });

  // Enter key support
  document.getElementById('totalMemory').addEventListener('keydown', e => {
    if (e.key === 'Enter') initMemory();
  });
  document.getElementById('procSize').addEventListener('keydown', e => {
    if (e.key === 'Enter') allocateProcess();
  });
  document.getElementById('procName').addEventListener('keydown', e => {
    if (e.key === 'Enter') allocateProcess();
  });

  // Close modals on overlay click
  document.getElementById('compareModal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('open');
  });
  document.getElementById('stepModal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('open');
  });
}

// ========== API CALLS ==========

async function initMemory() {
  const totalMemory = parseInt(document.getElementById('totalMemory').value);
  if (!totalMemory || totalMemory < 10 || totalMemory > 10000) {
    showToast('error', '❌ Enter a value between 10 and 10,000 KB');
    shakeElement(document.getElementById('totalMemory'));
    return;
  }

  try {
    const res = await fetch(`${API}/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ totalMemory })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    updateState(data.state);
    state.initialized = true;
    showToast('success', `✅ Memory initialized: ${totalMemory} KB`);
    addLog('success', `Memory initialized: ${totalMemory} KB total`);
    updateInsight('Memory initialized. Choose an algorithm and allocate processes to begin simulation.');
  } catch (err) {
    showToast('error', `❌ ${err.message}`);
  }
}

async function allocateProcess() {
  if (!state.initialized) {
    showToast('warning', '⚠️ Please initialize memory first');
    return;
  }

  const processName = document.getElementById('procName').value.trim();
  const processSize = parseInt(document.getElementById('procSize').value);

  if (!processName) {
    showToast('error', '❌ Enter a process name');
    shakeElement(document.getElementById('procName'));
    return;
  }
  if (!processSize || processSize <= 0) {
    showToast('error', '❌ Enter a valid process size');
    shakeElement(document.getElementById('procSize'));
    return;
  }

  try {
    const res = await fetch(`${API}/allocate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        processName,
        processSize,
        algorithm: state.selectedAlgorithm
      })
    });
    const data = await res.json();

    if (!res.ok) {
      showToast('error', `❌ ${data.error}`);
      addLog('error', `FAILED: ${processName} (${processSize}KB) — ${data.error}`);
      if (data.state) updateState(data.state);
      return;
    }

    updateState(data.state);
    showToast('success', `✅ ${processName} allocated (${processSize}KB)`);
    addLog('success', `ALLOCATED: ${processName} (${processSize}KB) via ${getAlgoName(state.selectedAlgorithm)}`);

    // Clear inputs
    document.getElementById('procName').value = '';
    document.getElementById('procSize').value = '';

    updateSDGInsight(data.state.metrics);
  } catch (err) {
    showToast('error', `❌ ${err.message}`);
  }
}

async function deallocateProcess(processId) {
  try {
    const proc = state.processes.find(p => p.id === processId);
    const res = await fetch(`${API}/deallocate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ processId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    updateState(data.state);
    showToast('warning', `♻️ ${proc?.name || 'Process'} deallocated`);
    addLog('warn', `FREED: ${proc?.name || 'Process'} (${proc?.size || '?'}KB)`);
    updateSDGInsight(data.state.metrics);
  } catch (err) {
    showToast('error', `❌ ${err.message}`);
  }
}

async function resetSimulator() {
  if (!confirm('Reset the simulator? All processes will be cleared.')) return;
  try {
    const res = await fetch(`${API}/reset`, { method: 'POST' });
    const data = await res.json();
    updateState({ ...data.state, metrics: { utilization: 0, externalFragPercent: 0, freeBlocks: 1, sustainabilityScore: 0 } });
    showToast('info', '🔄 Simulator reset');
    addLog('info', 'Simulator reset. Memory cleared.');
    updateInsight('Simulator reset. Initialize memory to begin again.');
  } catch (err) {
    showToast('error', `❌ ${err.message}`);
  }
}

async function runComparison() {
  if (!state.initialized) {
    showToast('warning', '⚠️ Initialize memory first');
    return;
  }
  if (state.processes.length === 0) {
    showToast('warning', '⚠️ Allocate at least one process first');
    return;
  }

  const runBtn = document.getElementById('runCompareBtn');
  runBtn.innerHTML = '<span class="spinner"></span> Running...';
  runBtn.disabled = true;

  try {
    const res = await fetch(`${API}/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        totalMemory: state.totalMemory,
        processList: state.processes
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    renderCompareResults(data);
  } catch (err) {
    showToast('error', `❌ ${err.message}`);
  } finally {
    runBtn.innerHTML = '<span>Run Comparison</span>';
    runBtn.disabled = false;
  }
}

async function exportReport() {
  try {
    window.open(`${API}/export`, '_blank');
    showToast('success', '📄 Report downloaded');
  } catch (err) {
    showToast('error', `❌ ${err.message}`);
  }
}

// ========== STATE UPDATE ==========

function updateState(newState) {
  state = { ...state, ...newState };
  renderMemoryMap();
  renderProcessTable();
  renderMetrics();
}

// ========== RENDER FUNCTIONS ==========

function renderMemoryMap() {
  const mapEl = document.getElementById('memoryMap');
  const rulerEl = document.getElementById('memoryRuler');

  if (!state.blocks || state.blocks.length === 0 || state.totalMemory === 0) {
    mapEl.innerHTML = `
      <div class="memory-empty-state">
        <div class="empty-icon">💾</div>
        <div>Initialize memory to view the allocation map</div>
      </div>`;
    rulerEl.innerHTML = '';
    return;
  }

  mapEl.innerHTML = '';
  const total = state.totalMemory;

  state.blocks.forEach((block, idx) => {
    const widthPct = (block.size / total) * 100;
    if (widthPct < 0.1) return; // Too small to render

    const div = document.createElement('div');
    div.className = 'mem-block';

    if (block.free) {
      div.classList.add('free');
    } else {
      const algoClass = block.processId ? getAlgoClass(
        state.processes.find(p => p.id === block.processId)?.algorithm
      ) : 'used-ff';
      div.classList.add(algoClass);
    }

    div.style.width = `${widthPct}%`;
    div.setAttribute('data-block-id', block.id);

    // Label only if wide enough
    if (widthPct > 5) {
      div.innerHTML = `
        <span class="mem-block-label">${block.free ? 'FREE' : (block.processName || 'P')}</span>
        <span class="mem-block-size">${block.size}KB</span>
      `;
    }

    // Tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'mem-block-tooltip';
    tooltip.textContent = block.free
      ? `Free: ${block.size}KB @ ${block.start}KB`
      : `${block.processName}: ${block.size}KB @ ${block.start}KB`;
    div.appendChild(tooltip);

    // Add animation class for new blocks
    div.classList.add('animate-in');
    setTimeout(() => div.classList.remove('animate-in'), 500);

    mapEl.appendChild(div);
  });

  // Ruler: show tick marks
  rulerEl.innerHTML = '';
  const ticks = 5;
  for (let i = 0; i <= ticks; i++) {
    const span = document.createElement('span');
    span.textContent = `${Math.round((i / ticks) * total)}KB`;
    rulerEl.appendChild(span);
  }
}

function renderProcessTable() {
  const tbody = document.getElementById('procTableBody');
  const countEl = document.getElementById('procCount');

  if (!state.processes || state.processes.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No processes allocated</td></tr>';
    countEl.textContent = '0 processes';
    return;
  }

  countEl.textContent = `${state.processes.length} process${state.processes.length !== 1 ? 'es' : ''}`;

  tbody.innerHTML = state.processes.map(p => `
    <tr>
      <td><code>P${p.id}</code></td>
      <td><strong>${escapeHtml(p.name)}</strong></td>
      <td><code>${p.size} KB</code></td>
      <td><span class="algo-badge ${getAlgoBadgeClass(p.algorithm)}">${getAlgoName(p.algorithm)}</span></td>
      <td>
        <button class="dealloc-btn" onclick="deallocateProcess(${p.id})">Free ✕</button>
      </td>
    </tr>
  `).join('');
}

function renderMetrics() {
  const m = state.metrics || {};

  // Animate values
  animateValue('metUtilization', `${m.utilization || 0}%`);
  animateValue('metFragmentation', `${m.externalFragPercent || 0}%`);
  animateValue('metFreeBlocks', m.freeBlocks || 0);
  animateValue('metSustain', m.sustainabilityScore !== undefined ? `${m.sustainabilityScore}/100` : '--');

  // Progress bars
  setBar('barUtilization', m.utilization || 0);
  setBar('barFrag', m.externalFragPercent || 0);
  setBar('barSustain', m.sustainabilityScore || 0);
}

function setBar(id, value) {
  const el = document.getElementById(id);
  if (el) el.style.width = `${Math.min(100, value)}%`;
}

function animateValue(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = val;
  el.classList.remove('num-pop');
  void el.offsetWidth; // reflow
  el.classList.add('num-pop');
}

function renderCompareResults(data) {
  const container = document.getElementById('compareResults');
  const { results, winner } = data;

  const algoNames = { firstFit: 'First Fit', bestFit: 'Best Fit', worstFit: 'Worst Fit' };
  const algoColors = { firstFit: '#3b82f6', bestFit: '#22c55e', worstFit: '#f59e0b' };

  let html = `
    <h3 style="margin-bottom:16px; font-size:0.9rem; color:var(--text-secondary);">
      Results for ${state.totalMemory}KB memory, ${state.processes.length} processes
    </h3>
    <div class="compare-grid">
  `;

  for (const [algo, result] of Object.entries(results)) {
    const isWinner = algo === winner;
    const m = result.metrics;

    // Build mini memory map
    const total = state.totalMemory;
    const mapBlocks = result.blocks.map(b => {
      const w = (b.size / total) * 100;
      const color = b.free ? 'var(--color-free)' : algoColors[algo];
      return `<div style="width:${w}%;background:${color};height:100%;border-right:1px solid rgba(0,0,0,0.1);"></div>`;
    }).join('');

    html += `
      <div class="compare-card ${isWinner ? 'winner' : ''}">
        ${isWinner ? '<span class="winner-badge">🏆 Best SDG Score</span>' : ''}
        <div class="compare-algo-name" style="color:${algoColors[algo]}">${algoNames[algo]}</div>
        <div class="compare-mem-map">${mapBlocks}</div>
        <div class="compare-stat">Utilization: <strong>${m.utilization}%</strong></div>
        <div class="compare-stat">Ext. Fragmentation: <strong>${m.externalFragPercent}%</strong></div>
        <div class="compare-stat">Free Blocks: <strong>${m.freeBlocks}</strong></div>
        <div class="compare-stat">Allocated: <strong>${result.allocated}/${result.allocated + result.failed}</strong></div>
        <div class="compare-score" style="color:${algoColors[algo]}">${m.sustainabilityScore}/100</div>
        <div style="font-size:0.68rem;color:var(--text-muted)">Sustainability Score</div>
      </div>
    `;
  }

  html += `</div>`;

  // SDG insight
  const bestFitScore = results.bestFit?.metrics.sustainabilityScore || 0;
  const firstFitScore = results.firstFit?.metrics.sustainabilityScore || 0;
  const diff = bestFitScore - firstFitScore;

  html += `
    <div class="insight-banner" style="margin-top:16px;">
      <span class="insight-icon">🌍</span>
      <span>
        <strong>SDG 12 Insight:</strong> 
        ${algoNames[winner]} achieved the best sustainability score.
        ${diff > 0 ? `Best Fit improved resource efficiency by ${diff} points over First Fit.` : ''}
        Higher scores = less memory wastage = more responsible resource consumption.
      </span>
    </div>
  `;

  container.innerHTML = html;
  container.style.display = 'block';
  document.getElementById('compareBody').querySelector('.compare-setup').style.display = 'none';
}

// ========== MODALS ==========

function openCompareModal() {
  const modal = document.getElementById('compareModal');
  document.getElementById('compareMemSize').textContent = state.totalMemory || '--';
  document.getElementById('compareResults').style.display = 'none';
  document.getElementById('compareBody').querySelector('.compare-setup').style.display = 'block';

  if (state.processes.length > 0) {
    document.getElementById('compareProcesses').innerHTML = state.processes.map(p =>
      `<span style="font-size:0.75rem;font-family:JetBrains Mono,monospace;color:var(--text-secondary);
       background:var(--bg-primary);padding:3px 8px;border-radius:4px;border:1px solid var(--border);display:inline-block;margin:3px;">
       ${escapeHtml(p.name)} ${p.size}KB</span>`
    ).join(' ');
  } else {
    document.getElementById('compareProcesses').innerHTML = '<p style="color:var(--text-muted);font-size:0.8rem;">No processes allocated yet. Allocate some processes first.</p>';
  }

  modal.classList.add('open');
}

function runDemo() {
  const scenario = DEMO_SCENARIOS[demoScenarioIndex % DEMO_SCENARIOS.length];
  demoScenarioIndex++;

  // Show step modal with tutorial first
  currentStep = 0;
  document.getElementById('stepModal').classList.add('open');
  renderStep();

  // Also offer to run the demo
  showToast('info', `📚 Tutorial opened! Demo: "${scenario.name}" queued.`);

  // After closing step modal, run the demo
  document.getElementById('closeStep').onclick = async () => {
    document.getElementById('stepModal').classList.remove('open');
    await runDemoScenario(scenario);
  };
}

async function runDemoScenario(scenario) {
  showToast('info', `🎮 Running demo: ${scenario.name}`);

  // Init memory
  document.getElementById('totalMemory').value = scenario.totalMemory;
  await initMemory();

  // Allocate processes with delay for animation
  for (const proc of scenario.processes) {
    await new Promise(r => setTimeout(r, 600));
    document.getElementById('procName').value = proc.name;
    document.getElementById('procSize').value = proc.size;
    await allocateProcess();
  }

  showToast('success', `✅ Demo "${scenario.name}" complete!`);
}

// ========== TUTORIAL STEPS ==========

function renderStep() {
  const step = TUTORIAL_STEPS[currentStep];
  document.getElementById('stepCounter').textContent = `Step ${currentStep + 1} / ${TUTORIAL_STEPS.length}`;

  document.getElementById('prevStep').disabled = currentStep === 0;
  document.getElementById('nextStep').disabled = currentStep === TUTORIAL_STEPS.length - 1;

  document.getElementById('stepContent').innerHTML = `
    <div class="step-title">${step.title}</div>
    <div class="step-desc">${step.desc}</div>
    ${step.highlight ? `
      <div style="background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.2);
           border-radius:8px;padding:10px 14px;font-size:0.8rem;color:var(--accent-blue);
           font-family:JetBrains Mono,monospace;margin-top:8px;">
        ${step.highlight}
      </div>` : ''}
  `;
}

// ========== LOG ==========

function addLog(type, message) {
  const logEl = document.getElementById('logEntries');
  const now = new Date().toLocaleTimeString();

  const div = document.createElement('div');
  div.className = `log-entry log-${type}`;
  div.innerHTML = `<span class="log-time">${now}</span><span class="log-msg">${message}</span>`;

  logEl.prepend(div);

  // Keep max 50 entries
  while (logEl.children.length > 50) {
    logEl.removeChild(logEl.lastChild);
  }
}

function clearLog() {
  document.getElementById('logEntries').innerHTML = `
    <div class="log-entry log-info">
      <span class="log-time">--:--:--</span>
      <span class="log-msg">Log cleared.</span>
    </div>`;
}

// ========== SDG INSIGHTS ==========

function updateSDGInsight(metrics) {
  if (!metrics) return;
  const { utilization, externalFragPercent, sustainabilityScore } = metrics;
  let insight = '';

  if (sustainabilityScore >= 85) {
    insight = `🌟 Excellent! ${sustainabilityScore}/100 sustainability. Memory is being consumed responsibly (SDG 12). Utilization at ${utilization}%, minimal waste.`;
  } else if (sustainabilityScore >= 65) {
    insight = `✅ Good efficiency: ${sustainabilityScore}/100. Utilization ${utilization}%. Consider Best Fit to reduce the ${externalFragPercent}% fragmentation.`;
  } else if (sustainabilityScore >= 40) {
    insight = `⚠️ Moderate wastage detected. Sustainability: ${sustainabilityScore}/100. External fragmentation at ${externalFragPercent}% — memory is being consumed inefficiently.`;
  } else {
    insight = `🔴 High memory wastage! Score: ${sustainabilityScore}/100. ${externalFragPercent}% fragmentation means significant resource waste. Switch to Best Fit algorithm. (SDG 12 violation!)`;
  }

  updateInsight(insight);
}

function updateInsight(text) {
  const el = document.getElementById('insightText');
  el.style.opacity = 0;
  setTimeout(() => {
    el.textContent = text;
    el.style.opacity = 1;
  }, 200);
}

// ========== THEME ==========

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeIcon').textContent = isDark ? '🌙' : '☀️';
}

// ========== TOAST NOTIFICATIONS ==========

function showToast(type, message) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ========== UTILITIES ==========

function getAlgoName(algo) {
  const names = { firstFit: 'First Fit', bestFit: 'Best Fit', worstFit: 'Worst Fit' };
  return names[algo] || algo;
}

function getAlgoClass(algo) {
  const classes = { firstFit: 'used-ff', bestFit: 'used-bf', worstFit: 'used-wf' };
  return classes[algo] || 'used-ff';
}

function getAlgoBadgeClass(algo) {
  const classes = { firstFit: 'badge-ff', bestFit: 'badge-bf', worstFit: 'badge-wf' };
  return classes[algo] || 'badge-ff';
}

function shakeElement(el) {
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = 'shake 0.4s ease';
  el.style.borderColor = 'var(--accent-red)';
  setTimeout(() => {
    el.style.borderColor = '';
    el.style.animation = '';
  }, 600);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}
