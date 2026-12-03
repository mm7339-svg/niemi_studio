const storageKey = 'ng-glass-lab-v1';

const menus = {
 top: ['상단 메뉴와 작업 탭', '.design-header,.studio-views,.dock-primary,#ngPatterns'],
 project: ['프로젝트와 설정', '#ngProjectPanel,#ngMobileProjectDialog,#ngThemeDialog,#ngDesktopFontDialog'],
 arrange: ['트랙 에디터와 편집 도구', '#ngArrange .arrange-window-toolbar,#ngArrange:not([data-window-maximized])'],
 steps: ['스텝 시퀀서', '#ngStepInterface[data-step-window],#ngStepInterface:not([data-studio-popup],[data-step-window]) .track-strip-head'],
 roll: ['피아노롤', '[data-studio-popup="roll"]'],
 sample: ['샘플 에디터', '[data-studio-popup="sample"],#ngStepInterface:not([data-studio-popup]) .design-sample-toolbar'],
 slicer: ['슬라이서', '[data-studio-popup="slicer"],#ngStepInterface:not([data-studio-popup]) .design-slicer-toolbar'],
 mixer: ['믹서와 인서트', '#ngMixer,#ngInsertSettings'],
 library: ['내 샘플', '#ngSampleLibrary,#ngLibraryFolderDialog'],
 dock: ['하단 도구와 가상건반', '#ngTransportDock,.desktop-keyboard-window'],
 dialogs: ['도움말·채팅·저장 창', 'dialog:not(#ngSampleLibrary,#ngLibraryFolderDialog,#ngInsertSettings,#ngMobileProjectDialog,#ngThemeDialog,#ngDesktopFontDialog,.desktop-editor-window),#ngVisitorChat'],
 context: ['우클릭·리전 메뉴', '.arrange-tool-popup'],
};

const settings = {
 blur: { label: '블러 강도', min: 0, max: 32, unit: 'px', initial: 12 },
 opacity: { label: '메뉴 불투명도', min: 35, max: 100, unit: '%', initial: 78 },
 saturation: { label: '배경 채도', min: 70, max: 180, unit: '%', initial: 135 },
};

function cleanValues(values) {
 return Object.fromEntries(Object.entries(settings).flatMap(([key, {min, max}]) => {
  const value = values?.[key];
  return typeof value === 'number' && Number.isFinite(value)
   ? [[key, Math.min(max, Math.max(min, Math.round(value)))]]
   : [];
 }));
}

function readPreferences() {
 try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  return {
   enabled: saved?.enabled === true,
   all: cleanValues(saved?.all),
   menus: Object.fromEntries(Object.keys(menus).map(id => [id, cleanValues(saved?.menus?.[id])])),
  };
 } catch {
  return {enabled: false, all: {}, menus: {}};
 }
}

export function mountGlassLab(root) {
 const style = document.createElement('style');
 const menuRules = Object.entries(menus).map(([id, [, selectors]]) => {
  const scope = id === 'context' ? 'body[data-glass-lab]' : '#ngsMidiAllTracks2026[data-glass-preview]';
  const target = `${scope} :is(${selectors})`;
  return `
   ${target} {
    background: color-mix(in srgb, var(--design-card, #181818) var(--glass-${id}-opacity), transparent);
   }
   @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    ${target} {
     -webkit-backdrop-filter: var(--glass-${id}-filter);
     backdrop-filter: var(--glass-${id}-filter);
    }
   }`;
 });
 style.textContent = menuRules.join('\n');
 document.head.append(style);

 const lab = document.createElement('section');
 lab.id = 'ngGlassLab';
 lab.setAttribute('aria-label', '블러 실험 도구');
 lab.innerHTML = `
  <label><input type="checkbox" id="ngGlassLabEnabled" aria-controls="ngGlassLabPanel"> 블러 적용하기</label>
  <div id="ngGlassLabPanel" hidden>
   <label>적용할 메뉴
    <select data-glass-menu><option value="all">전체 메뉴</option>${Object.entries(menus).map(([id, [label]]) =>
     `<option value="${id}">${label}</option>`).join('')}</select>
   </label>
   ${Object.entries(settings).map(([key, {label, min, max}]) => `
    <label><span>${label}<output for="ngGlassLab-${key}"></output></span>
     <input id="ngGlassLab-${key}" type="range" min="${min}" max="${max}" data-glass-setting="${key}">
    </label>`).join('')}
   <button type="button" class="btn" data-glass-reset>기본값으로</button>
  </div>`;
 root.querySelector('.theme-background-controls').after(lab);
 const enabled = lab.querySelector('#ngGlassLabEnabled');
 const panel = lab.querySelector('#ngGlassLabPanel');
 const menu = lab.querySelector('[data-glass-menu]');
 const sliders = [...panel.querySelectorAll('[data-glass-setting]')];
 const preferences = readPreferences();
 const valueOf = (id, key) => preferences.menus[id]?.[key] ?? preferences.all[key] ?? settings[key].initial;
 const rollFrameSelector = 'iframe[title$=" 피아노롤"]';

 function updateRollToolbar(frame) {
  const doc = frame.contentDocument;
  if (!doc?.head) return;
  let styles = doc.getElementById('ngRollGlassLab');
  if (!preferences.enabled) { styles?.remove(); return; }
  if (!styles) {
   styles = doc.createElement('style');
   styles.id = 'ngRollGlassLab';
   styles.textContent = `
    body > header,.roll-command-row {
     background: color-mix(in srgb, #222 var(--ng-roll-glass-opacity), transparent);
     -webkit-backdrop-filter: var(--ng-roll-glass-filter);
     backdrop-filter: var(--ng-roll-glass-filter);
    }`;
   doc.head.append(styles);
  }
  doc.documentElement.style.setProperty('--ng-roll-glass-opacity', root.style.getPropertyValue('--glass-roll-opacity'));
  doc.documentElement.style.setProperty('--ng-roll-glass-filter', root.style.getPropertyValue('--glass-roll-filter'));
 }

 root.addEventListener('load', event => {
  if (event.target.matches?.(rollFrameSelector)) updateRollToolbar(event.target);
 }, true);

 function render() {
  root.toggleAttribute('data-glass-preview', preferences.enabled);
  document.body.toggleAttribute('data-glass-lab', preferences.enabled);
  enabled.checked = preferences.enabled;
  panel.hidden = !preferences.enabled;
  for (const id of Object.keys(menus)) {
   const host = id === 'context' ? document.body : root;
   const blur = valueOf(id, 'blur');
   const saturation = valueOf(id, 'saturation');
   host.style.setProperty(`--glass-${id}-filter`, blur === 0 && saturation === 100 ? 'none' : `blur(${blur}px) saturate(${saturation}%)`);
   host.style.setProperty(`--glass-${id}-opacity`, `${valueOf(id, 'opacity')}%`);
  }
  root.querySelectorAll(rollFrameSelector).forEach(updateRollToolbar);
  for (const input of sliders) {
   const key = input.dataset.glassSetting;
   input.value = valueOf(menu.value, key);
   lab.querySelector('output[for="' + input.id + '"]').value = input.value + settings[key].unit;
  }
 }

 function save() {
  render();
  try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
 }

 enabled.onchange = () => {
  preferences.enabled = enabled.checked;
  save();
 };
 menu.onchange = render;
 for (const input of sliders) input.oninput = () => {
  const key = input.dataset.glassSetting;
  if (menu.value === 'all') {
   preferences.all[key] = input.valueAsNumber;
   for (const scope of Object.values(preferences.menus)) delete scope[key];
  } else {
   (preferences.menus[menu.value] ??= {})[key] = input.valueAsNumber;
  }
  save();
 };
 panel.querySelector('[data-glass-reset]').onclick = () => {
  if (menu.value === 'all') {
   preferences.all = {};
   preferences.menus = {};
  } else delete preferences.menus[menu.value];
  save();
 };
 render();
}
