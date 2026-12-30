// 좌표는 모두 1080×1920 프레임 기준입니다.
const W = 1080;
const H = 1920;
const FONT = 'EthneStory';
const TEXT_X = 208;
const TEXT_W = 664;
const TITLES = ['오늘의 말씀', '오늘의 묵상']; // 기본 제목. 첫 번째가 기본값.
const NO_TITLE = '__none__'; // '제목 없음' 을 고른 상태
const TITLE_STORE = 'ethne-story-titles';
const TITLE_SIZE = 42;
const TITLE_TOP = 583; // 위치 고정. 구절과 장절은 이 아래로 흐릅니다.
const VERSE_TOP = 699;
const REF_GAP = 50; // 구절 끝과 장절 사이
const REF_LINE = 42;
const TEXT_BOTTOM = 1600; // 아래 로고(y 1670) 위 여백
const LOGO_W = 152;
const LOGO_X = (W - LOGO_W) / 2;
const LOGO_Y = 1670;

const COLORS = {
  offWhite: { name: '오프화이트', value: '#fcfbfa' },
  black: { name: '검정', value: '#0d0600' },
  yellow: { name: '옐로우', value: '#e6f200' },
  gray: { name: '회색', value: '#a3a3a3' },
};

// 배경별로 고를 수 있는 색. 첫 번째가 기본값.
const RULES = {
  black: { text: ['offWhite', 'yellow'], logo: ['offWhite'] },
  white: { text: ['black'], logo: ['gray'] },
  photo: { text: ['offWhite', 'black'], logo: ['offWhite', 'black'] },
};

// 사진 톤 (Figma 사진 시안 3종). text/logo 는 톤을 고를 때의 기본색.
const TONES = {
  fade: { stops: [[0.36745, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0.7)']], text: 'offWhite', logo: 'offWhite' },
  dark: { stops: [[0, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0.6)']], text: 'offWhite', logo: 'offWhite' },
  light: { stops: [[0.36745, 'rgba(255,255,255,0.871)'], [1, 'rgba(255,255,255,0.859)']], text: 'black', logo: 'black' },
};

const state = {
  title: TITLES[0],
  customTitles: [],
  bg: 'black',
  tone: 'fade',
  text: { black: 'offWhite', white: 'black', photo: 'offWhite' },
  logo: { black: 'offWhite', white: 'gray', photo: 'offWhite' },
  photo: null, // ImageBitmap
  zoom: 1,
  pan: { x: 0, y: 0 },
};

// iPadOS 는 Mac 처럼 보이므로 터치 지원으로 구분합니다.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const $ = (id) => document.getElementById(id);
const canvas = $('story');
const ctx = canvas.getContext('2d');
const images = {};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다'));
    img.src = src;
  });
}

async function init() {
  const { fontMedium, ...pictures } = window.STORY_ASSETS;
  const font = new FontFace(FONT, `url(${fontMedium})`, { weight: '500' });
  await Promise.all([
    font.load().then((f) => document.fonts.add(f)),
    ...Object.entries(pictures).map(async ([key, src]) => { images[key] = await loadImage(src); }),
  ]);
  loadTitles();
  bind();
  syncTitles();
  $('save-hint').hidden = !IOS;
  syncControls();
  render();
  $('save').disabled = false;
}

// ---------- 그리기 ----------

function render() {
  ctx.clearRect(0, 0, W, H);
  if (state.bg === 'photo') drawPhotoBackground();
  else drawDefaultBackground();
  drawText();
  drawLogo();
}

function drawDefaultBackground() {
  const black = state.bg === 'black';
  ctx.fillStyle = black ? '#28241f' : '#fcfbfa';
  ctx.fillRect(0, 0, W, H);
  const a = images[black ? 'contoursBlackA' : 'contoursWhiteA'];
  const b = images[black ? 'contoursBlackB' : 'contoursWhiteB'];
  const [ax, ay] = black ? [-752.59, 428.93] : [-751, 407];
  ctx.drawImage(a, ax, ay, 1780.81, 2040.19);
  ctx.drawImage(b, 620.99, -432.98, 869.56, 1601.25);
}

// 사진은 화면을 꽉 채우고(cover), 남는 부분 안에서만 움직입니다.
function photoRect() {
  const { width, height } = state.photo;
  const scale = Math.max(W / width, H / height) * state.zoom;
  const w = width * scale;
  const h = height * scale;
  const maxX = (w - W) / 2;
  const maxY = (h - H) / 2;
  state.pan.x = Math.min(maxX, Math.max(-maxX, state.pan.x));
  state.pan.y = Math.min(maxY, Math.max(-maxY, state.pan.y));
  return [(W - w) / 2 + state.pan.x, (H - h) / 2 + state.pan.y, w, h];
}

function drawPhotoBackground() {
  if (state.photo) {
    ctx.drawImage(state.photo, ...photoRect());
  } else {
    ctx.fillStyle = '#6f6a66';
    ctx.fillRect(0, 0, W, H);
  }
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  for (const [at, color] of TONES[state.tone].stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

function drawLogo() {
  const color = state.logo[state.bg];
  if (color === 'gray') {
    // 회색 로고는 세 조각이라 원래 폭 169.37 을 기준으로 함께 줄입니다.
    const g = LOGO_W / 169.37;
    ctx.drawImage(images.grayWave, LOGO_X, LOGO_Y, 169.37 * g, 16.89 * g);
    ctx.drawImage(images.grayEthne, LOGO_X, LOGO_Y + 22.79 * g, 89.49 * g, 25.52 * g);
    ctx.drawImage(images.grayMovement, LOGO_X, LOGO_Y + 58.84 * g, 169.35 * g, 24.52 * g);
    return;
  }
  // 제공 파일(62×32, 여백 포함)의 물결 폭 54.06 을 로고 폭에 맞춥니다.
  const k = LOGO_W / 54.061;
  const img = images[color === 'black' ? 'logoBlack' : 'logoWhite'];
  ctx.drawImage(img, LOGO_X - 3.92 * k, LOGO_Y - 2.437 * k, 62 * k, 32 * k);
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function superscriptVerseNumbers(text) {
  return text.replace(/^(\d{1,3})(?=\s+\D)/gm, (n) => [...n].map((d) => SUPERSCRIPT[d]).join(''));
}

// 띄어쓰기 단위로 줄바꿈하고, 한 단어가 폭보다 길 때만 글자 단위로 자릅니다.
function wrap(text, maxWidth) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth) { line = next; continue; }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) {
        if (line && ctx.measureText(line + ch).width > maxWidth) { lines.push(line); line = ''; }
        line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}

// CSS 의 line box 처럼 글자를 줄 높이 가운데에 놓습니다.
function fillLine(text, top, lineHeight) {
  const m = ctx.measureText('가Ag');
  const ascent = m.fontBoundingBoxAscent;
  const descent = m.fontBoundingBoxDescent;
  ctx.fillText(text, TEXT_X, top + (lineHeight - ascent - descent) / 2 + ascent);
}

function drawText() {
  ctx.fillStyle = COLORS[state.text[state.bg]].value;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const title = state.title === NO_TITLE ? '' : state.title; // 없어도 구절 위치는 그대로
  let titleSize = TITLE_SIZE;
  ctx.font = `500 ${titleSize}px ${FONT}`;
  const titleWidth = ctx.measureText(title).width;
  if (titleWidth > TEXT_W) titleSize = (titleSize * TEXT_W) / titleWidth;
  ctx.font = `500 ${titleSize}px ${FONT}`;
  fillLine(title, TITLE_TOP, TITLE_SIZE * 1.5);

  const ref = $('ref').value.trim()
    .replace(/\s*[~～〜∼]\s*/g, '-') // 14~15 → 14-15
    .replace(/(\d)\s*[:：]\s*(?=\d)/g, '$1:'); // 10: 14 → 10:14
  const verseBottom = ref ? TEXT_BOTTOM - REF_GAP - REF_LINE : TEXT_BOTTOM;

  // 길면 32px 에서 22px 까지 줄여서 맞춥니다.
  const verse = superscriptVerseNumbers($('verse').value.trim());
  let size = 33;
  let lines;
  let lineHeight;
  do {
    size -= 1;
    ctx.font = `500 ${size}px ${FONT}`;
    lineHeight = size * 1.5;
    lines = wrap(verse, TEXT_W);
  } while (size > 22 && VERSE_TOP + lines.length * lineHeight > verseBottom);

  const fits = Math.floor((verseBottom - VERSE_TOP) / lineHeight);
  const shown = lines.slice(0, fits);
  shown.forEach((line, i) => fillLine(line, VERSE_TOP + i * lineHeight, lineHeight));

  // 장절은 구절이 끝나는 곳을 따라 내려갑니다.
  if (ref) {
    let refSize = 28;
    ctx.font = `500 ${refSize}px ${FONT}`;
    const width = ctx.measureText(ref).width;
    if (width > TEXT_W) refSize = (refSize * TEXT_W) / width;
    ctx.font = `500 ${refSize}px ${FONT}`;
    const refTop = verse ? VERSE_TOP + shown.length * lineHeight + REF_GAP : VERSE_TOP;
    fillLine(ref, refTop, REF_LINE);
  }

  const warn = $('warn');
  warn.hidden = size === 32 && lines.length <= fits;
  warn.textContent = lines.length > fits
    ? `구절이 너무 길어 ${lines.length - fits}줄이 잘렸습니다. 구절을 나눠 주세요.`
    : `구절이 길어 글씨를 ${size}px 로 줄였습니다 (기본 32px).`;
}

// ---------- 조작 ----------

function swatches(container, group, keys, selected, onPick) {
  container.replaceChildren(...keys.map((key) => {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="${group}" value="${key}"><span><i style="background:${COLORS[key].value}"></i>${COLORS[key].name}</span>`;
    const input = label.querySelector('input');
    input.checked = key === selected;
    input.addEventListener('change', () => onPick(key));
    return label;
  }));
}

// 추가한 제목과 마지막 선택은 이 브라우저(localStorage)에만 저장됩니다.
function loadTitles() {
  try {
    const saved = JSON.parse(localStorage.getItem(TITLE_STORE)) || {};
    if (Array.isArray(saved.custom)) {
      state.customTitles = saved.custom.filter((t) => typeof t === 'string' && t.trim() && !TITLES.includes(t));
    }
    if ([...TITLES, ...state.customTitles, NO_TITLE].includes(saved.selected)) state.title = saved.selected;
  } catch { /* 저장소를 못 쓰면 기본 제목으로 시작 */ }
}

function pickTitle(title) {
  state.title = title;
  try {
    localStorage.setItem(TITLE_STORE, JSON.stringify({ custom: state.customTitles, selected: title }));
  } catch { /* 저장이 막혀 있어도 이번 화면에서는 동작 */ }
  syncTitles();
  render();
}

function syncTitles() {
  $('title').replaceChildren(
    ...[...TITLES, ...state.customTitles].map((t) => new Option(t, t, false, t === state.title)),
    new Option('제목 없음', NO_TITLE, false, state.title === NO_TITLE),
    new Option('+ 새 제목 추가', ''), // 빈 값 = 추가 칸 열기
  );
  $('title-new').hidden = true;
  $('title-delete').hidden = !state.customTitles.includes(state.title);
}

function addTitle() {
  const title = $('title-input').value.trim().replace(/\s+/g, ' ');
  if (!title) { $('title-input').focus(); return; }
  if (!TITLES.includes(title) && !state.customTitles.includes(title)) state.customTitles.push(title);
  $('title-input').value = '';
  pickTitle(title);
}

function syncControls() {
  const { bg } = state;
  $('photo-options').hidden = bg !== 'photo';
  canvas.classList.toggle('draggable', bg === 'photo' && !!state.photo);
  swatches($('text-colors'), 'text', RULES[bg].text, state.text[bg], (key) => { state.text[bg] = key; render(); });
  swatches($('logo-colors'), 'logo', RULES[bg].logo, state.logo[bg], (key) => { state.logo[bg] = key; render(); });
}

function showError(message) {
  $('error').textContent = message;
  $('error').hidden = !message;
}

async function setPhoto(file) {
  if (!file) return;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    state.photo?.close();
    state.photo = bitmap;
  } catch {
    showError('이 사진 형식은 브라우저에서 열 수 없습니다. JPG 나 PNG 로 바꿔 주세요. (HEIC 는 Safari 에서만 열립니다)');
    return;
  }
  showError('');
  state.zoom = 1;
  state.pan = { x: 0, y: 0 };
  state.bg = 'photo';
  document.querySelector('input[name=bg][value=photo]').checked = true;
  $('zoom').value = 1;
  $('zoom').disabled = false;
  $('photo-label').textContent = `사진 바꾸기 (${file.name})`;
  syncControls();
  render();
}

function save() {
  if (state.bg === 'photo' && !state.photo) {
    showError('먼저 사진을 선택해 주세요.');
    return;
  }
  showError('');
  const now = new Date();
  const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((n) => String(n).padStart(2, '0')).join('');
  const file = pngFile(`ethne-story-${stamp}.png`);

  // 아이폰·아이패드는 내려받으면 '파일' 앱으로 가므로, 공유 창의 '이미지 저장'으로 갤러리에 넣습니다.
  if (IOS && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch((error) => {
      if (error.name !== 'AbortError') download(file); // AbortError: 사용자가 창을 닫음
    });
    return;
  }
  download(file);
}

// Safari 는 누른 직후에만 공유 창을 열어 주므로, 기다림 없이(toBlob 대신 toDataURL) 만듭니다.
function pngFile(name) {
  const binary = atob(canvas.toDataURL('image/png').split(',')[1]);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new File([bytes], name, { type: 'image/png' });
}

function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

function bind() {
  document.querySelectorAll('input[name=bg]').forEach((input) => input.addEventListener('change', () => {
    state.bg = input.value;
    showError('');
    syncControls();
    render();
  }));
  document.querySelectorAll('input[name=tone]').forEach((input) => input.addEventListener('change', () => {
    state.tone = input.value;
    state.text.photo = TONES[state.tone].text;
    state.logo.photo = TONES[state.tone].logo;
    syncControls();
    render();
  }));
  $('title').addEventListener('change', (e) => {
    if (e.target.value) { pickTitle(e.target.value); return; }
    $('title-new').hidden = false;
    $('title-delete').hidden = true;
    $('title-input').focus();
  });
  $('title-add').addEventListener('click', addTitle);
  $('title-cancel').addEventListener('click', syncTitles);
  $('title-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addTitle(); } // 한글 조합 중 Enter 는 무시
  });
  $('title-delete').addEventListener('click', () => {
    state.customTitles = state.customTitles.filter((t) => t !== state.title);
    pickTitle(TITLES[0]);
  });
  $('ref').addEventListener('input', render);
  $('verse').addEventListener('input', render);
  $('photo').addEventListener('change', (e) => setPhoto(e.target.files[0]));
  $('zoom').addEventListener('input', (e) => { state.zoom = Number(e.target.value); render(); });
  $('save').addEventListener('click', save);

  let last = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (state.bg !== 'photo' || !state.photo) return;
    last = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const k = W / canvas.getBoundingClientRect().width;
    state.pan.x += (e.clientX - last.x) * k;
    state.pan.y += (e.clientY - last.y) * k;
    last = { x: e.clientX, y: e.clientY };
    render();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = null; });

  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    setPhoto(e.dataTransfer.files[0]);
  });
}

init().catch((error) => showError(`불러오기 실패: ${error.message}`));
