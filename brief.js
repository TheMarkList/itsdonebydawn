// Mockup brief form (/brief). Sends in the background to Formspree as multipart/form-data.
(function () {
  const form = document.getElementById('briefForm');
  if (!form) return;

  const MB = 1024 * 1024;
  const LIMITS = { files: 10, perFile: 25 * MB, total: 60 * MB };
  const SEND_ERROR = document.getElementById('send-error');
  const FILES_ERROR = document.getElementById('files-error');
  const success = document.getElementById('briefSuccess');

  const logo = document.getElementById('f-logo');
  const noLogo = document.getElementById('f-nologo');
  const logoWrap = document.getElementById('logo-wrap');
  const photos = document.getElementById('f-photos');
  const colorsWrap = document.getElementById('colors-wrap');
  const colorInputs = [document.getElementById('f-color1'), document.getElementById('f-color2')];
  const hexInputs = [document.getElementById('f-hex1'), document.getElementById('f-hex2')];
  const COLOR_CHOICE = {
    logo: 'Use the colors in my logo',
    mine: "I'll choose my colors",
    pick: "I don't know, pick for me",
  };

  // ---------- Inline error messages ----------
  function fieldOf(el) { return el.closest('.field'); }
  // A field can hold several inputs (the three services); it shows one message.
  function clearError(el) {
    const field = fieldOf(el);
    if (!field) return;
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
    if (el.type === 'radio') field.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-describedby'));
    if (!field.querySelector('[aria-invalid="true"]')) {
      const msg = field.querySelector(':scope > .field-error');
      if (msg) msg.remove();
    }
  }
  function clearAllErrors() {
    form.querySelectorAll('.field-error').forEach((m) => m.remove());
    form.querySelectorAll('[aria-invalid], [aria-describedby]').forEach((i) => {
      i.removeAttribute('aria-invalid');
      i.removeAttribute('aria-describedby');
    });
  }
  function showError(el, text) {
    const field = fieldOf(el);
    let msg = field.querySelector(':scope > .field-error');
    if (!msg) {
      msg = document.createElement('p');
      msg.className = 'field-error';
      msg.id = (el.id || el.name.replace(/\W+/g, '-')) + '-error';
      msg.textContent = text;
      field.appendChild(msg);
    }
    if (el.type === 'radio') {
      form.querySelectorAll(`input[name="${el.name}"]`).forEach((r) => r.setAttribute('aria-describedby', msg.id));
    } else {
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', msg.id);
    }
  }

  // ---------- Web addresses: accept "example.com" without https:// ----------
  function normalizeUrl(v) {
    v = v.trim();
    if (!v) return '';
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
    return v;
  }
  function looksLikeUrl(v) {
    try {
      const u = new URL(normalizeUrl(v));
      return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) && !/\s/.test(v.trim());
    } catch { return false; }
  }

  // ---------- Logo: "I don't have a logo yet" hides the upload ----------
  function syncLogo() {
    logoWrap.hidden = noLogo.checked;
    if (noLogo.checked) { logo.value = ''; updateFileName(logo, 'logo-name', 'Images, SVG or PDF'); checkFiles(); }
  }
  noLogo.addEventListener('change', syncLogo);

  // ---------- Brand colors: one of three choices; pickers only for "I'll choose my colors" ----------
  const chosen = new Set();
  const colorChoice = () => (form.querySelector('input[name="Brand colors"]:checked') || {}).value || '';
  const choiceRadio = (value) => form.querySelector(`input[name="Brand colors"][value="${value}"]`);
  const hasLogo = () => !noLogo.checked && logo.files.length > 0;

  // Accepts F60, #f60, ff6a00, #FF6A00. Returns #RRGGBB, or '' if not a valid code.
  function parseHex(v) {
    const m = v.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return '';
    let h = m[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return '#' + h.toUpperCase();
  }
  const HEX_MSG = 'Please enter a hex code like #FF6A00 or #F60, or leave it blank.';

  function syncColor(input) {
    const pick = input.closest('.color-pick');
    const isChosen = chosen.has(input.id);
    pick.classList.toggle('unset', !isChosen);
    document.getElementById(input.id + '-val').textContent = isChosen ? input.value.toUpperCase() : 'Not chosen';
    pick.querySelector('.color-clear').hidden = !isChosen;
  }
  colorInputs.forEach((input, i) => {
    const hex = hexInputs[i];
    // Picking a color fills the hex box.
    const mark = () => {
      chosen.add(input.id);
      hex.value = input.value.toUpperCase();
      clearError(hex);
      syncColor(input);
    };
    input.addEventListener('input', mark);
    input.addEventListener('change', mark);
    // Typing a valid code fills the picker's circle.
    hex.addEventListener('input', () => {
      const code = parseHex(hex.value);
      if (code) { input.value = code.toLowerCase(); chosen.add(input.id); }
      else chosen.delete(input.id);
      syncColor(input);
    });
    hex.addEventListener('blur', () => {
      const code = parseHex(hex.value);
      if (hex.value.trim() && !code) showError(hex, HEX_MSG);
      else if (code) hex.value = code;
    });
    syncColor(input);
  });
  form.querySelectorAll('.color-clear').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.clear);
      const hex = hexInputs[colorInputs.indexOf(input)];
      chosen.delete(input.id);
      hex.value = '';
      clearError(hex);
      syncColor(input);
    });
  });
  function syncColorChoice() {
    colorsWrap.hidden = colorChoice() !== COLOR_CHOICE.mine;
    // Switching choices clears any message about the old one.
    clearError(choiceRadio(COLOR_CHOICE.logo));
    hexInputs.forEach(clearError);
  }
  form.querySelectorAll('input[name="Brand colors"]').forEach((r) => r.addEventListener('change', syncColorChoice));
  // Adding a logo (or un-ticking "no logo") answers the "use my logo colors" message.
  [logo, noLogo].forEach((el) => el.addEventListener('change', () => {
    if (colorChoice() === COLOR_CHOICE.logo && hasLogo()) clearError(choiceRadio(COLOR_CHOICE.logo));
  }));

  // ---------- Files: names + limits ----------
  function updateFileName(input, id, empty) {
    const n = input.files.length;
    document.getElementById(id).textContent =
      n === 0 ? empty : n === 1 ? input.files[0].name : `${n} photos chosen`;
  }
  function selectedFiles() {
    const list = [];
    if (!noLogo.checked) list.push(...logo.files);
    list.push(...photos.files);
    return list;
  }
  function fileProblem() {
    const files = selectedFiles();
    if (files.length > LIMITS.files) {
      return `That's ${files.length} files. You can send up to 10 files in all, including your logo. Please remove a few photos.`;
    }
    const big = files.find((f) => f.size > LIMITS.perFile);
    if (big) return `"${big.name}" is too big. Each file can be up to 25 MB.`;
    const total = files.reduce((s, f) => s + f.size, 0);
    if (total > LIMITS.total) {
      return `Your files add up to ${Math.round(total / MB)} MB. The limit is 60 MB in all. Please remove a few photos or send smaller ones.`;
    }
    return '';
  }
  function checkFiles() {
    const problem = fileProblem();
    FILES_ERROR.textContent = problem;
    FILES_ERROR.hidden = !problem;
    return !problem;
  }
  logo.addEventListener('change', () => { updateFileName(logo, 'logo-name', 'Images, SVG or PDF'); checkFiles(); });
  photos.addEventListener('change', () => { updateFileName(photos, 'photos-name', 'You can pick several'); checkFiles(); });

  // Clear an error as soon as the visitor fixes the field.
  form.addEventListener('input', (e) => { if (e.target.closest('.field') && e.target.type !== 'file') clearError(e.target); });
  form.addEventListener('change', (e) => { if (e.target.type === 'radio') clearError(e.target); });

  // ---------- Validate ----------
  function validate() {
    clearAllErrors();
    let first = null;
    const flag = (el, text) => { showError(el, text); if (!first) first = el; };

    form.querySelectorAll('[required]').forEach((el) => {
      if (el.type === 'radio') {
        if (!form.querySelector(`input[name="${el.name}"]:checked`)) flag(el, el.dataset.msg);
      } else if (!el.value.trim()) {
        el.value = '';
        flag(el, el.dataset.msg);
      }
    });

    const email = form.querySelector('[name="email"]');
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      flag(email, 'Please enter a valid email address, like name@example.com.');
    }

    form.querySelectorAll('[data-url]').forEach((el) => {
      if (el.value.trim() && !looksLikeUrl(el.value)) flag(el, 'Please enter a web address, like example.com.');
    });

    if (colorChoice() === COLOR_CHOICE.logo && !hasLogo()) {
      flag(choiceRadio(COLOR_CHOICE.logo), 'Add your logo above, or pick another option.');
    }
    if (colorChoice() === COLOR_CHOICE.mine) {
      hexInputs.forEach((hex) => { if (hex.value.trim() && !parseHex(hex.value)) flag(hex, HEX_MSG); });
    }

    if (!checkFiles() && !first) first = FILES_ERROR;

    if (first) {
      if (first === FILES_ERROR) FILES_ERROR.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else first.focus();
      return false;
    }
    return true;
  }

  // ---------- Build what gets sent ----------
  function buildData() {
    const data = new FormData(form);

    // Drop empty file slots and the logo if they said they don't have one.
    ['Logo', 'Photos'].forEach((name) => {
      const keep = data.getAll(name).filter((f) => f instanceof File && f.size > 0 && f.name);
      data.delete(name);
      if (name === 'Logo' && noLogo.checked) return;
      keep.forEach((f) => data.append(name, f, f.name));
    });

    // Pickers and hex boxes have no name attribute; a color is added only for
    // "I'll choose my colors", and only if one was actually picked or typed.
    if (colorChoice() === COLOR_CHOICE.mine) {
      colorInputs.forEach((input) => {
        if (chosen.has(input.id)) data.append(input.dataset.name, input.value.toUpperCase());
      });
    }

    // Web addresses: add https:// when it was left off.
    form.querySelectorAll('[data-url]').forEach((el) => {
      if (data.has(el.name)) data.set(el.name, normalizeUrl(el.value));
    });

    const business = (form.querySelector('[name="Business name"]').value || '').trim();
    data.set('_subject', 'New mockup brief: ' + business);
    return data;
  }

  // ---------- Send ----------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    SEND_ERROR.hidden = true;
    if (!validate()) return;

    const btn = form.querySelector('button[type="submit"]');
    const text = btn.querySelector('.btn-text');
    const arrow = btn.querySelector('.btn-arrow');
    const label = text.textContent;
    btn.disabled = true;
    text.textContent = 'Sending…';
    arrow.hidden = true;

    const restore = () => {
      btn.disabled = false;
      text.textContent = label;
      arrow.hidden = false;
      SEND_ERROR.hidden = false;
    };

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: buildData(),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return restore();
      form.hidden = true;
      success.hidden = false;
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      success.focus({ preventScroll: true });
    } catch {
      restore();
    }
  });
})();
