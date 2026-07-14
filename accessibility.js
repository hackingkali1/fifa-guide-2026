/* ============================================
   FIFA 2026 StadiumIQ — Accessibility + 
   Multilingual + Sustainability Modules
   accessibility.js
   ============================================ */

'use strict';

// ─── Multilingual Phrases ────────────────────
const MULTILINGUAL_PHRASES = [
  {
    question: 'Where is my seat?',
    translations: {
      en: 'Where is my seat?',
      es: '¿Dónde está mi asiento?',
      fr: 'Où est mon siège?',
      pt: 'Onde é o meu lugar?',
      ar: 'أين مقعدي؟',
      zh: '我的座位在哪里？',
      de: 'Wo ist mein Platz?',
    }
  },
  {
    question: 'Where is the nearest accessible restroom?',
    translations: {
      en: 'Where is the nearest accessible restroom?',
      es: '¿Dónde está el baño accesible más cercano?',
      fr: 'Où sont les toilettes accessibles les plus proches?',
      pt: 'Onde fica o banheiro acessível mais próximo?',
      zh: '最近的无障碍洗手间在哪里？',
      de: 'Wo ist die nächste barrierefreie Toilette?',
      ja: '最寄りのバリアフリートイレはどこですか？',
    }
  },
  {
    question: 'When does the next shuttle leave?',
    translations: {
      en: 'When does the next shuttle leave?',
      es: '¿Cuándo sale el próximo autobús lanzadera?',
      fr: 'Quand part la prochaine navette?',
      pt: 'Quando parte o próximo ônibus?',
      ar: 'متى يغادر الحافلة القادمة؟',
      ko: '다음 셔틀은 언제 출발합니까?',
      hi: 'अगली शटल कब छूटती है?',
    }
  },
  {
    question: 'I need wheelchair assistance.',
    translations: {
      en: 'I need wheelchair assistance.',
      es: 'Necesito asistencia en silla de ruedas.',
      fr: 'J\'ai besoin d\'une assistance en fauteuil roulant.',
      pt: 'Preciso de assistência com cadeira de rodas.',
      de: 'Ich brauche Rollstuhlhilfe.',
      zh: '我需要轮椅协助。',
      ja: '車椅子の介助が必要です。',
    }
  },
  {
    question: 'Is this the right gate for section 204?',
    translations: {
      en: 'Is this the right gate for section 204?',
      es: '¿Es este la puerta correcta para la sección 204?',
      fr: 'Est-ce la bonne porte pour la section 204?',
      ar: 'هل هذا البوابة الصحيحة للقسم 204؟',
      zh: '这是204区的正确入口吗？',
      ru: 'Это правильные ворота для секции 204?',
      it: 'Questo è l\'ingresso giusto per la sezione 204?',
    }
  },
];

const LANG_GRID_ITEMS = [
  { code: 'en', flag: '🇬🇧', name: 'English',    native: 'English'    },
  { code: 'es', flag: '🇪🇸', name: 'Spanish',    native: 'Español'    },
  { code: 'fr', flag: '🇫🇷', name: 'French',     native: 'Français'   },
  { code: 'pt', flag: '🇧🇷', name: 'Portuguese', native: 'Português'  },
  { code: 'ar', flag: '🇸🇦', name: 'Arabic',     native: 'العربية'    },
  { code: 'zh', flag: '🇨🇳', name: 'Chinese',    native: '中文'       },
  { code: 'de', flag: '🇩🇪', name: 'German',     native: 'Deutsch'    },
  { code: 'ja', flag: '🇯🇵', name: 'Japanese',   native: '日本語'     },
  { code: 'hi', flag: '🇮🇳', name: 'Hindi',      native: 'हिन्दी'    },
  { code: 'ko', flag: '🇰🇷', name: 'Korean',     native: '한국어'     },
  { code: 'it', flag: '🇮🇹', name: 'Italian',    native: 'Italiano'   },
  { code: 'nl', flag: '🇳🇱', name: 'Dutch',      native: 'Nederlands' },
  { code: 'ru', flag: '🇷🇺', name: 'Russian',    native: 'Русский'    },
  { code: 'tr', flag: '🇹🇷', name: 'Turkish',    native: 'Türkçe'     },
  { code: 'pl', flag: '🇵🇱', name: 'Polish',     native: 'Polski'     },
  { code: 'sv', flag: '🇸🇪', name: 'Swedish',    native: 'Svenska'    },
];

// ─── Multilingual Section Init ───────────────
function initMultilingualSection() {
  renderLangGrid();
  renderPhrases();
  initLangChart();
}

function renderLangGrid() {
  const grid = document.getElementById('langGrid');
  if (!grid) return;

  grid.innerHTML = LANG_GRID_ITEMS.map(l => `
    <div class="lang-card ${state.currentLanguage === l.code ? 'active' : ''}" 
         data-lang="${l.code}"
         onclick="changeLanguage('${l.code}')"
         role="button"
         tabindex="0"
         aria-label="Select ${l.name} language"
         aria-pressed="${state.currentLanguage === l.code}">
      <div class="lang-flag">${l.flag}</div>
      <div class="lang-name">${l.name}</div>
      <div class="lang-native">${l.native}</div>
    </div>
  `).join('');
}

function renderPhrases() {
  const container = document.getElementById('phrasesGrid');
  if (!container) return;

  const langCode = state.currentLanguage;
  container.innerHTML = MULTILINGUAL_PHRASES.map(p => {
    const translated = p.translations[langCode] || p.translations['en'];
    const isTranslated = langCode !== 'en' && translated !== p.translations['en'];

    return `
    <div style="padding:14px;background:rgba(255,255,255,0.03);border:1px solid var(--glass-border);border-radius:var(--radius-md);">
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">EN: ${p.translations['en']}</div>
      <div style="font-size:14px;font-weight:600;color:${isTranslated ? 'var(--teal-400)' : 'var(--text-primary)'};">
        ${isTranslated ? '🌐 ' : ''}${translated}
      </div>
    </div>`;
  }).join('');
}

// ─── Language Chart ───────────────────────────
let langChartInstance = null;

function initLangChart() {
  const canvas = document.getElementById('langChart');
  if (!canvas) return;
  if (langChartInstance) langChartInstance.destroy();

  const data = {
    labels: ['English', 'Spanish', 'Portuguese', 'French', 'Arabic', 'Chinese', 'German', 'Others'],
    datasets: [{
      data: [28, 22, 14, 10, 8, 7, 5, 6],
      backgroundColor: [
        'rgba(0,212,255,0.7)',
        'rgba(212,175,55,0.7)',
        'rgba(57,255,136,0.7)',
        'rgba(100,149,237,0.7)',
        'rgba(255,51,102,0.7)',
        'rgba(255,169,64,0.7)',
        'rgba(180,100,220,0.7)',
        'rgba(150,150,150,0.5)',
      ],
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
    }]
  };

  langChartInstance = new Chart(canvas, {
    type: 'doughnut',
    data,
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '60%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#9ba8cc',
            font: { size: 11, family: 'Inter' },
            padding: 12,
            usePointStyle: true,
          }
        },
        tooltip: {
          backgroundColor: 'rgba(14,21,53,0.95)',
          borderColor: 'rgba(212,175,55,0.3)',
          borderWidth: 1,
          titleColor: '#f0f4ff',
          bodyColor: '#9ba8cc',
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${ctx.parsed}% of fans`
          }
        }
      },
      animation: { animateRotate: true, duration: 800 }
    }
  });
}

// ─── Sustainability Chart ─────────────────────
let energyChartInstance = null;

function initSustainabilitySection() {
  initEnergyChart();
}

function initEnergyChart() {
  const canvas = document.getElementById('energyChart');
  if (!canvas) return;
  if (energyChartInstance) energyChartInstance.destroy();

  const venues = ['AT&T\nStadium', 'MetLife', 'SoFi', 'Arrowhead', 'Azteca', 'BC Place', 'BMO\nField', 'Levi\'s'];
  const solar  = [1.2, 0.8, 2.4, 0.6, 0.9, 0.4, 0.3, 1.8];
  const grid   = [1.8, 2.1, 0.9, 1.4, 2.2, 1.1, 0.9, 0.7];

  energyChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: venues,
      datasets: [
        {
          label: '🔋 Renewable (MWh)',
          data: solar,
          backgroundColor: 'rgba(57,255,136,0.5)',
          borderColor: '#39ff88',
          borderWidth: 1.5,
          borderRadius: 4,
          stack: 'energy',
        },
        {
          label: '⚡ Grid (MWh)',
          data: grid,
          backgroundColor: 'rgba(0,212,255,0.3)',
          borderColor: '#00d4ff',
          borderWidth: 1.5,
          borderRadius: 4,
          stack: 'energy',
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
        x: {
          stacked: true,
          ticks: { color: '#9ba8cc', font: { size: 10 } },
          grid: { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          stacked: true,
          ticks: { color: '#9ba8cc', font: { size: 11 } },
          grid: { color: 'rgba(255,255,255,0.06)' },
          title: { display: true, text: 'Energy (MWh)', color: '#5a6690', font: { size: 11 } }
        }
      },
      animation: { duration: 700 }
    }
  });
}

// ─── Override changeLanguage to refresh phrases ─
const _origChangeLang = typeof changeLanguage !== 'undefined' ? changeLanguage : null;
// Patch after app.js loads
document.addEventListener('DOMContentLoaded', () => {
  if (typeof changeLanguage === 'function') {
    const origFn = changeLanguage;
    window.changeLanguage = function(lang) {
      origFn(lang);
      // Refresh phrases if multilingual section is visible
      setTimeout(() => {
        renderPhrases();
        renderLangGrid();
      }, 100);
    };
  }
});
