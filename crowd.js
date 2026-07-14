/* ============================================
   FIFA 2026 StadiumIQ — Crowd Management Module
   crowd.js  |  DIM-ICE Framework Implementation
   ============================================ */

'use strict';

// Constants are defined in app.js (DENSITY_WARN, DENSITY_CRITICAL, FLOW_MIN)
// and shared across all modules via the global scope.

// ─── Crowd Data ─────────────────────────────
const VENUES_ZONES = [
  { id: 'gate-a', label: 'Gate A — North',    density: 1.8, flow: 82, status: 'safe'   },
  { id: 'gate-b', label: 'Gate B — NE',       density: 2.4, flow: 74, status: 'safe'   },
  { id: 'gate-c', label: 'Gate C — East',     density: 4.1, flow: 28, status: 'warn'   },
  { id: 'gate-d', label: 'Gate D — SE',       density: 3.6, flow: 41, status: 'warn'   },
  { id: 'gate-e', label: 'Gate E — South',    density: 2.1, flow: 88, status: 'safe'   },
  { id: 'gate-f', label: 'Gate F — SW',       density: 1.4, flow: 96, status: 'safe'   },
  { id: 'gate-g', label: 'Gate G — West',     density: 4.7, flow: 19, status: 'danger' },
  { id: 'gate-h', label: 'Gate H — NW',       density: 1.9, flow: 78, status: 'safe'   },
  { id: 'concourseA', label: 'Concourse A',   density: 2.7, flow: 65, status: 'safe'   },
  { id: 'concourseB', label: 'Concourse B',   density: 3.8, flow: 35, status: 'warn'   },
  { id: 'fanzone',    label: 'Fan Zone Ext.', density: 1.2, flow: 110,status: 'safe'   },
  { id: 'metro',      label: 'Metro Exit',    density: 2.0, flow: 88, status: 'safe'   },
];

let densityChart = null;
let flowChart = null;
let crowdSimInterval = null;

// ─── Translations for Dynamic Alerts ─────────
const CROWD_ALERTS_LANG = {
  en: {
    criticalTitle: 'CRITICAL — {zone} · Incident Command Activated',
    criticalDesc: 'Density <strong>{density} p/m²</strong> exceeds 4.5 threshold. Flow at <strong>{flow} pax/min</strong> (below 25 pax/min minimum). Automatic escalation triggered per DIM-ICE protocol. Ground stewards redirecting to Gate H.',
    warnTitle: 'WARNING — {zone} · Monitor Required',
    warnDesc: 'Density at <strong>{density} p/m²</strong>. Flow: <strong>{flow} pax/min</strong>. AI recommends redistributing fans to adjacent gates. Stewards on standby.',
    safeTitle: 'All Zones Within Safe Parameters',
    safeDesc: 'No critical or warning conditions active. Average density: 2.8 p/m². All flows above 25 pax/min minimum threshold.'
  },
  es: {
    criticalTitle: 'CRÍTICO — {zone} · Mando de incidentes activado',
    criticalDesc: 'La densidad de <strong>{density} p/m²</strong> supera el umbral de 4.5. Flujo a <strong>{flow} pax/min</strong> (por debajo del mínimo de 25 pax/min). Escalamiento automático activado según el protocolo DIM-ICE. Orientadores redirigiendo a la Puerta H.',
    warnTitle: 'ADVERTENCIA — {zone} · Monitoreo requerido',
    warnDesc: 'Densidad a <strong>{density} p/m²</strong>. Flujo: <strong>{flow} pax/min</strong>. La IA recomienda redistribuir a los aficionados a las puertas adyacentes. Orientadores en espera.',
    safeTitle: 'Todas las zonas dentro de parámetros seguros',
    safeDesc: 'No hay condiciones críticas o de advertencia activas. Densidad promedio: 2.8 p/m². Todos los flujos superan el umbral mínimo de 25 pax/min.'
  },
  fr: {
    criticalTitle: 'CRITIQUE — {zone} · Poste de commandement activé',
    criticalDesc: 'La densité de <strong>{density} p/m²</strong> dépasse le seuil de 4.5. Débit à <strong>{flow} pax/min</strong> (inférieur au minimum de 25 pax/min). Escalade automatique déclenchée selon le protocole DIM-ICE. Les stadiers redirigent vers la Porte H.',
    warnTitle: 'AVERTISSEMENT — {zone} · Surveillance requise',
    warnDesc: 'Densité à <strong>{density} p/m²</strong>. Débit: <strong>{flow} pax/min</strong>. L\'IA recommande de redistribuer les spectateurs vers les portes adjacentes. Stadiers en attente.',
    safeTitle: 'Toutes les zones dans les paramètres de sécurité',
    safeDesc: 'Aucune condition critique ou d\'avertissement active. Densité moyenne: 2.8 p/m². Tous les flux sont supérieurs au seuil minimum de 25 pax/min.'
  },
  pt: {
    criticalTitle: 'CRÍTICO — {zone} · Comando de incidentes ativado',
    criticalDesc: 'A densidade de <strong>{density} p/m²</strong> excede o limite de 4.5. Fluxo em <strong>{flow} pax/min</strong> (abaixo do mínimo de 25 pax/min). Escala automática acionada conforme protocolo DIM-ICE. Orientadores redirecionando para o Portão H.',
    warnTitle: 'AVISO — {zone} · Monitoramento necessário',
    warnDesc: 'Densidade em <strong>{density} p/m²</strong>. Fluxo: <strong>{flow} pax/min</strong>. IA recomenda redistribuir torcedores para portões adjacentes. Orientadores em prontidão.',
    safeTitle: 'Todas as zonas dentro dos parâmetros de segurança',
    safeDesc: 'Nenhuma condição crítica ou de aviso ativa. Densidade média: 2.8 p/m². Todos os fluxos acima do limite mínimo de 25 pax/min.'
  }
};

// ─── Zone Grid Render ────────────────────────
function renderZoneGrid() {
  const grid = document.getElementById('zoneGrid');
  if (!grid) return;

  const hasChildren = grid.children.length > 0;
  if (!hasChildren) {
    grid.innerHTML = VENUES_ZONES.map(z => {
      const { status, label, density, flow } = z;
      const statusColor = { safe: 'var(--green-400)', warn: 'var(--amber-400)', danger: 'var(--red-400)' }[status];
      const statusIcon  = { safe: '🟢', warn: '🟡', danger: '🔴' }[status];
      const statusText  = { safe: 'SAFE', warn: 'WARNING', danger: 'CRITICAL' }[status];

      return `
      <div class="zone-card ${status}" id="zone-${z.id}">
        <div class="zone-status-dot"></div>
        <div style="font-size:12px;font-weight:700;color:var(--text-primary);margin-bottom:6px;">${label}</div>
        <div class="zone-density-val" style="font-size:22px;font-weight:900;font-family:'Outfit',sans-serif;color:${statusColor};">${density.toFixed(1)}</div>
        <div style="font-size:10px;color:var(--text-muted);margin-bottom:4px;">p/m² density</div>
        <div style="font-size:12px;color:var(--text-secondary);">Flow: <strong class="zone-flow-val" style="color:${statusColor}">${flow}</strong> pax/min</div>
        <div class="zone-status-text" style="font-size:10px;font-weight:700;letter-spacing:0.08em;margin-top:8px;color:${statusColor};">${statusIcon} ${statusText}</div>
      </div>`;
    }).join('');
  } else {
    // Retain existing translated elements, only update values (prevents resetting translation!)
    VENUES_ZONES.forEach(z => {
      const card = document.getElementById(`zone-${z.id}`);
      if (!card) return;

      const statusColor = { safe: 'var(--green-400)', warn: 'var(--amber-400)', danger: 'var(--red-400)' }[z.status];
      const statusIcon  = { safe: '🟢', warn: '🟡', danger: '🔴' }[z.status];
      const statusText  = { safe: 'SAFE', warn: 'WARNING', danger: 'CRITICAL' }[z.status];

      card.className = `zone-card ${z.status}`;

      const densEl = card.querySelector('.zone-density-val');
      if (densEl) {
        densEl.textContent = z.density.toFixed(1);
        densEl.style.color = statusColor;
      }

      const flowEl = card.querySelector('.zone-flow-val');
      if (flowEl) {
        flowEl.textContent = z.flow;
        flowEl.style.color = statusColor;
      }

      const statusEl = card.querySelector('.zone-status-text');
      if (statusEl) {
        statusEl.innerHTML = `${statusIcon} ${statusText}`;
        statusEl.style.color = statusColor;
      }
    });
  }
}

// ─── Alert Banners ───────────────────────────
function renderCrowdAlerts() {
  const container = document.getElementById('crowdAlerts');
  if (!container) return;

  const dangerZones = VENUES_ZONES.filter(z => z.status === 'danger');
  const warnZones   = VENUES_ZONES.filter(z => z.status === 'warn');
  let html = '';

  const activeLang = state.currentLanguage || 'en';
  const dict = CROWD_ALERTS_LANG[activeLang] || CROWD_ALERTS_LANG['en'];

  dangerZones.forEach(z => {
    const title = dict.criticalTitle.replace('{zone}', z.label);
    const desc = dict.criticalDesc.replace('{density}', z.density.toFixed(1)).replace('{flow}', z.flow);
    html += `
    <div class="alert-banner danger">
      <div class="alert-icon">🚨</div>
      <div class="alert-body">
        <h4>${title}</h4>
        <p>${desc}</p>
      </div>
    </div>`;
  });

  warnZones.forEach(z => {
    const title = dict.warnTitle.replace('{zone}', z.label);
    const desc = dict.warnDesc.replace('{density}', z.density.toFixed(1)).replace('{flow}', z.flow);
    html += `
    <div class="alert-banner warn">
      <div class="alert-icon">⚠️</div>
      <div class="alert-body">
        <h4>${title}</h4>
        <p>${desc}</p>
      </div>
    </div>`;
  });

  if (!html) {
    html = `<div class="alert-banner success"><div class="alert-icon">✅</div><div class="alert-body"><h4>${dict.safeTitle}</h4><p>${dict.safeDesc}</p></div></div>`;
  }

  container.innerHTML = html;

  // Update stat badges
  const dangerCount = document.getElementById('crowdDangerCount');
  const warnCount   = document.getElementById('crowdWarnCount');
  const safeCount   = document.getElementById('crowdSafeCount');
  if (dangerCount) dangerCount.textContent = dangerZones.length;
  if (warnCount)   warnCount.textContent   = warnZones.length;
  if (safeCount)   safeCount.textContent   = VENUES_ZONES.filter(z => z.status === 'safe').length;
}


// ─── Density Chart ───────────────────────────
function initDensityChart() {
  const canvas = document.getElementById('densityChart');
  if (!canvas) return;
  if (densityChart) densityChart.destroy();

  const labels = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const t = new Date(now - i * 60000);
    labels.push(t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
  }

  const generateData = (base, variance, spike = null) => {
    return labels.map((_, i) => {
      let v = base + (Math.random() - 0.5) * variance;
      if (spike && i >= 20 && i <= 27) v += spike;
      return Math.max(0.5, Math.min(5.5, v));
    });
  };

  densityChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Gate C Density (p/m²)',
          data: generateData(3.2, 0.8, 0.9),
          borderColor: '#ff3366',
          backgroundColor: 'rgba(255,51,102,0.08)',
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 2,
        },
        {
          label: 'Gate A Density (p/m²)',
          data: generateData(1.8, 0.5),
          borderColor: '#39ff88',
          backgroundColor: 'rgba(57,255,136,0.05)',
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 2,
        },
        {
          label: 'Threshold (4.5)',
          data: Array(30).fill(4.5),
          borderColor: 'rgba(255,169,64,0.7)',
          borderWidth: 1.5,
          borderDash: [6, 4],
          pointRadius: 0,
          fill: false,
        },
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          labels: { color: '#9ba8cc', font: { size: 11, family: 'Inter' } }
        },
        tooltip: {
          backgroundColor: 'rgba(14,21,53,0.95)',
          borderColor: 'rgba(212,175,55,0.3)',
          borderWidth: 1,
          titleColor: '#f0f4ff',
          bodyColor: '#9ba8cc',
        }
      },
      scales: {
        x: {
          ticks: { color: '#5a6690', font: { size: 10 }, maxTicksLimit: 8 },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          ticks: { color: '#9ba8cc', font: { size: 11 } },
          grid: { color: 'rgba(255,255,255,0.06)' },
          min: 0, max: 6,
          title: { display: true, text: 'Density (p/m²)', color: '#5a6690', font: { size: 11 } }
        }
      },
      animation: { duration: 600 }
    }
  });
}

// ─── Flow Chart ──────────────────────────────
function initFlowChart() {
  const canvas = document.getElementById('flowChart');
  if (!canvas) return;
  if (flowChart) flowChart.destroy();

  const gates = ['Gate A', 'Gate B', 'Gate C', 'Gate D', 'Gate E', 'Gate F', 'Gate G', 'Gate H'];
  const flowData = [82, 74, 28, 41, 88, 96, 19, 78];
  const colors = flowData.map(v => v < 25 ? '#ff3366' : v < 45 ? '#ffa940' : '#39ff88');

  flowChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: gates,
      datasets: [
        {
          label: 'Flow (pax/min)',
          data: flowData,
          backgroundColor: colors.map(c => c + '66'),
          borderColor: colors,
          borderWidth: 2,
          borderRadius: 6,
        },
        {
          label: 'Min Threshold (25)',
          data: Array(8).fill(25),
          type: 'line',
          borderColor: 'rgba(255,169,64,0.8)',
          borderWidth: 1.5,
          borderDash: [6, 4],
          pointRadius: 0,
          fill: false,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#9ba8cc', font: { size: 11, family: 'Inter' } } },
        tooltip: {
          backgroundColor: 'rgba(14,21,53,0.95)',
          borderColor: 'rgba(212,175,55,0.3)',
          borderWidth: 1,
          titleColor: '#f0f4ff',
          bodyColor: '#9ba8cc',
        }
      },
      scales: {
        x: { ticks: { color: '#9ba8cc', font: { size: 11 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: {
          ticks: { color: '#9ba8cc', font: { size: 11 } },
          grid: { color: 'rgba(255,255,255,0.06)' },
          min: 0, max: 120,
          title: { display: true, text: 'Flow (pax/min)', color: '#5a6690', font: { size: 11 } }
        }
      },
      animation: { duration: 600 }
    }
  });
}

// ─── Chart Selector ──────────────────────────
function updateCrowdChart() {
  const venue = document.getElementById('venueChartSelect')?.value;
  // Destroy and reinit with slightly varied data
  if (densityChart) densityChart.destroy();
  initDensityChart();
}

// ─── Live Simulation ─────────────────────────
function simulateCrowdUpdate() {
  // Randomly tweak density and flow values
  VENUES_ZONES.forEach(z => {
    z.density = Math.max(0.5, Math.min(5.5, z.density + (Math.random() - 0.5) * 0.4));
    z.flow    = Math.max(5,   Math.min(120, z.flow    + (Math.random() - 0.5) * 12));
    // Use named constants instead of magic numbers
    if      (z.density > DENSITY_CRITICAL) z.status = 'danger';
    else if (z.density > DENSITY_WARN)     z.status = 'warn';
    else                                   z.status = 'safe';
  });

  renderZoneGrid();
  renderCrowdAlerts();

  // Update avg density
  const avg = (VENUES_ZONES.reduce((a, z) => a + z.density, 0) / VENUES_ZONES.length).toFixed(1);
  const avgEl = document.getElementById('avgDensityVal');
  if (avgEl) avgEl.textContent = avg;

  // Update badge on nav
  const hasDanger = VENUES_ZONES.some(z => z.status === 'danger');
  const badge = document.getElementById('crowdAlertBadge');
  if (badge) {
    badge.style.display = hasDanger ? '' : 'none';
    badge.textContent = hasDanger ? '!' : '';
  }

  if (hasDanger) {
    showToast('🚨', 'Crowd Alert', 'Zone density exceeded 4.5 p/m². Incident Command activated.', 'danger');
  } else {
    showToast('✅', 'Crowd Update', 'Zone status updated. All zones within parameters.', 'success');
  }
}

/**
 * Initialises the crowd management section:
 * renders zone grid, alert banners, and live charts.
 * Also starts a 15-second simulation interval.
 */
function initCrowdSection() {
  renderZoneGrid();
  renderCrowdAlerts();

  // Init charts with a small delay for DOM readiness
  setTimeout(() => {
    initDensityChart();
    initFlowChart();
  }, 100);

  // E7: Clean up any existing interval before creating a new one
  if (crowdSimInterval) clearInterval(crowdSimInterval);
  crowdSimInterval = setInterval(() => {
    if (state.activeSection === 'crowd') simulateCrowdUpdate();
  }, 15000);
}
