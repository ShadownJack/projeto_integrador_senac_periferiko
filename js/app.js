'use strict';
/* ================= Utilitarios ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ================= Armazenamento (localStorage) ================= */
const Store = {
  get(k, def) {
    try { const v = localStorage.getItem('periferiko:' + k); return v === null ? def : JSON.parse(v); }
    catch (e) { return def; }
  },
  set(k, v) {
    try { localStorage.setItem('periferiko:' + k, JSON.stringify(v)); return true; }
    catch (e) { UI.toast('error', 'Não foi possível salvar', 'O navegador bloqueou o armazenamento local (modo privado ou cota cheia).'); return false; }
  },
  del(k) { try { localStorage.removeItem('periferiko:' + k); } catch (e) { /* ignora */ } }
};

/* ================= Edicoes e RGB ================= */
const EDICOES = [
  { id: 'ko-champion', nome: 'K.O. Champion Edition', sub: 'Laranja / Ouro', c1: '#FF6B00', c2: '#FFD700', glow: '#FF9900' },
  { id: 'cyber-modder', nome: 'Cyber Modder Edition', sub: 'Violeta / Ciano', c1: '#8A2BE2', c2: '#00F0FF', glow: '#00F0FF' },
  { id: 'midnight-stealth', nome: 'Midnight Stealth Edition', sub: 'Grafite / Preto', c1: '#3A465E', c2: '#161B26', glow: '#94A2BC' },
  { id: 'arcade-nostalgia', nome: 'Arcade Nostalgia Edition', sub: 'Retrô Neon', c1: '#FF2E97', c2: '#00F0FF', glow: '#FF2E97' }
];
const findEdicao = id => EDICOES.find(e => e.id === id) || EDICOES[0];

const RGB_LABELS = {
  keycaps: 'Com luz RGB nas keycaps',
  sim: 'Com iluminação RGB',
  nao: 'Sem RGB'
};
const rgbInfo = p => {
  const tipo = p && p.rgb ? p.rgb : 'nao';
  return { tipo, tem: tipo !== 'nao', texto: RGB_LABELS[tipo] || RGB_LABELS.nao };
};

function compressImage(file, maxSide = 640, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido'));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL('image/webp', quality);
        if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', quality);
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ================= Catalogo ================= */
const SEED = [
  { id: 'kb75', nome: 'KO-75 Teclado 75% RGB', categoria: 'teclado', preco: 349.9, icone: '⌨️', rgb: 'keycaps', descricao: 'Layout 75%, hot-swap, luz RGB nas keycaps, ideal para atalhos de combo.' },
  { id: 'kb60', nome: 'Octagon 60 Teclado', categoria: 'teclado', preco: 289.9, icone: '⌨️', rgb: 'nao', descricao: 'Compacto, sem RGB, abre espaço para o mouse e para o stick.' },
  { id: 'ms1', nome: 'Jab M1 Mouse Leve', categoria: 'mouse', preco: 169.9, icone: '🖱️', rgb: 'sim', descricao: 'Leve, 6 botões programáveis e iluminação RGB.' },
  { id: 'ms2', nome: 'Clinch M2 Mouse Ergo', categoria: 'mouse', preco: 199.9, icone: '🖱️', rgb: 'nao', descricao: 'Formato ergonômico, sem RGB, DPI ajustável.' },
  { id: 'pad1', nome: 'Hadouken Pad Controle', categoria: 'controle', preco: 259.9, icone: '🎮', rgb: 'sim', descricao: 'Direcional preciso, gatilhos ajustáveis e detalhes RGB.' },
  { id: 'pad2', nome: 'Arena Leverless', categoria: 'controle', preco: 449.9, icone: '🕹️', rgb: 'keycaps', descricao: 'Estilo arcade sem alavanca, botões remapeáveis com luz RGB.' },
  { id: 'mp1', nome: 'Ring XL Mousepad', categoria: 'acessorio', preco: 89.9, icone: '🟪', rgb: 'nao', descricao: 'Superfície speed, sem RGB, base antiderrapante.' }
];
const CATS = { teclado: 'Teclado', mouse: 'Mouse', controle: 'Controle', acessorio: 'Acessório' };
const Catalog = {
  all() { return SEED.concat(Store.get('produtos', [])); },
  find(id) { return this.all().find(p => p.id === id); }
};

/* ================= Interface de erros/avisos ================= */
const UI = {
  toast(type, title, msg) {
    const box = $('#toasts'); if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast ' + type; t.setAttribute('role', type === 'error' ? 'alert' : 'status');
    const icon = { error: '⛔', success: '✅', info: 'ℹ️' }[type] || '';
    t.innerHTML = `<b>${icon} ${esc(title)}</b><span>${esc(msg || '')}</span>`;
    box.appendChild(t); setTimeout(() => t.remove(), 6000);
  },
  alert(el, type, title, list) {
    if (!el) return;
    el.className = 'alert ' + type; el.hidden = false;
    const icon = { error: '⛔', success: '✅', info: 'ℹ️' }[type];
    el.innerHTML = `<span>${icon}</span><div><strong>${esc(title)}</strong>${list && list.length ? '<ul>' + list.map(i => `<li>${esc(i)}</li>`).join('') + '</ul>' : ''}</div>`;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  clearAlert(el) { if (el) { el.hidden = true; el.innerHTML = ''; } },
  setErrors(form, errors) {
    $$('[data-err-for]', form).forEach(s => { s.textContent = ''; s.classList.remove('show'); });
    $$('input,select', form).forEach(i => { i.classList.remove('invalid'); i.removeAttribute('aria-invalid'); });
    Object.entries(errors).forEach(([k, m]) => {
      const s = $(`[data-err-for="${k}"]`, form); if (s) { s.textContent = m; s.classList.add('show'); }
      const i = form.elements[k]; if (i) { i.classList.add('invalid'); i.setAttribute('aria-invalid', 'true'); }
    });
    const first = Object.keys(errors)[0];
    if (first && form.elements[first] && form.elements[first].focus) form.elements[first].focus();
  }
};

/* ================= Validadores ================= */
const V = {
  email: s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s),
  cpf(s) {
    const d = s.replace(/\D/g, ''); if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    const dv = n => { let sum = 0; for (let i = 0; i < n; i++) sum += +d[i] * (n + 1 - i); const r = (sum * 10) % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  },
  luhn(s) {
    const d = s.replace(/\D/g, ''); if (d.length < 13 || d.length > 19) return false;
    let sum = 0, alt = false;
    for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } sum += n; alt = !alt; }
    return sum % 10 === 0;
  },
  senhaForca(s) { let f = 0; if (s.length >= 8) f++; if (/[a-z]/i.test(s) && /\d/.test(s)) f++; if (/[A-Z]/.test(s) && /[^\w]/.test(s)) f++; if (s.length >= 12) f++; return f; },
  preco(s) { const n = parseFloat(String(s).trim().replace(/\./g, '').replace(',', '.')); return isNaN(n) ? null : n; }
};
const MASKS = {
  cpf: v => v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  cep: v => v.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
  card: v => v.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ')
};

/* ================= Autenticacao ================= */
const Auth = {
  async hash(pw, salt) {
    if (!(window.crypto && crypto.subtle)) throw new Error('crypto-indisponivel');
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  },
  users() { return Store.get('usuarios', []); },
  current() { const id = Store.get('sessao', null); return id ? this.users().find(u => u.id === id) || null : null; },
  async register(d) {
    const salt = uid(); const user = { id: uid(), nome: d.nome, apelido: d.apelido, email: d.email.toLowerCase(), cpf: d.cpf, plataforma: d.plataforma, salt, hash: await this.hash(d.senha, salt), criadoEm: new Date().toISOString() };
    const list = this.users(); list.push(user); return Store.set('usuarios', list) ? user : null;
  },
  async login(email, senha) {
    const u = this.users().find(x => x.email === email.toLowerCase());
    if (!u) return { ok: false, campo: 'email', msg: 'Não encontramos uma conta com este e-mail. Verifique a digitação ou crie uma conta.' };
    if (await this.hash(senha, u.salt) !== u.hash) return { ok: false, campo: 'senha', msg: 'Senha incorreta. Tente novamente.' };
    Store.set('sessao', u.id); return { ok: true, user: u };
  },
  logout() { Store.del('sessao'); location.href = 'index.html'; }
};

/* ================= Carrinho ================= */
const Cart = {
  items() { return Store.get('carrinho', []); },
  save(i) { Store.set('carrinho', i); Layout.updateBadge(); },
  add(productId, custom, unit) {
    const items = this.items();
    const key = JSON.stringify(custom || null);
    const ex = items.find(i => i.productId === productId && JSON.stringify(i.custom || null) === key);
    if (ex) ex.qty += 1; else items.push({ id: uid(), productId, qty: 1, custom: custom || null, unit });
    this.save(items);
  },
  count() { return this.items().reduce((s, i) => s + i.qty, 0); },
  total() { return this.items().reduce((s, i) => s + i.qty * i.unit, 0); }
};

/* ================= Layout comum ================= */
const LOGO_FALLBACK = `<svg class="logo-mark" viewBox="0 0 64 64" role="img" aria-label="Logo PERIFERIKO"><defs><linearGradient id="pk-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#00F0FF"/><stop offset="100%" stop-color="#8A2BE2"/></linearGradient><linearGradient id="pk-ko" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFD700"/><stop offset="55%" stop-color="#FF9900"/><stop offset="100%" stop-color="#FF6B00"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#0F141C" stroke="url(#pk-ring)" stroke-width="4"/><path d="M18 44V20h11a7.5 7.5 0 0 1 0 15H18" fill="none" stroke="#E2E9F3" stroke-width="4.5" stroke-linejoin="round"/><path d="M36 20v24M48 20L37 32l11 12" fill="none" stroke="url(#pk-ko)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const Layout = {
  render() {
    const page = document.body.dataset.page, u = Auth.current();
    const link = (href, label, key) => `<a href="${href}" ${page === key ? 'aria-current="page"' : ''}>${label}</a>`;
    $('#site-header').innerHTML = `<div class="topbar">Protótipo para testes: preços e pagamentos são simulados.</div>
      <nav class="nav" aria-label="Principal">
        <a class="brand" href="lista.html" aria-label="PERIFERIKO - início">
          <span class="logo-wrap"><img class="logo-mark" src="img/logo-emblema.png" alt="Mascote PERIFERIKO"></span>
          <span class="brand-stack"><span class="brand-word">PERIFERI<b>KO</b></span><span class="brand-tag">Loja de Periféricos Custom</span></span>
        </a>
        <div class="links">${link('lista.html', 'Produtos', 'lista')}${link('personalizar.html', 'Personalizar', 'personalizar')}
        <a href="carrinho.html" ${page === 'carrinho' ? 'aria-current="page"' : ''} data-testid="nav-carrinho">Carrinho<span class="badge" id="cart-badge">0</span></a>
        ${u ? `<span class="user">Olá, ${esc(u.apelido)}</span><button class="ghost sm" id="btn-logout" data-testid="logout">Sair</button>` : `${link('index.html', 'Entrar', 'login')}${link('cadastro.html', 'Cadastrar', 'cadastro')}`}</div>
      </nav>`;
    const img = $('.logo-mark');
    if (img) img.addEventListener('error', () => { img.outerHTML = LOGO_FALLBACK; }, { once: true });
    $('#site-footer').innerHTML = `<p><strong>PERIFERI<span class="ko">KO</span></strong> · Loja de Periféricos Custom · Controle total. Nocaute na latência.</p><p>Inspirações de gênero: Street Fighter, Tekken, Mortal Kombat, Guilty Gear, UFC. Marcas pertencem aos seus donos; sem afiliação.</p>`;
    const lo = $('#btn-logout'); if (lo) lo.onclick = () => Auth.logout();
    this.updateBadge();
  },
  updateBadge() { const b = $('#cart-badge'); if (b) b.textContent = Cart.count(); }
};

/* ================= Helpers de formulario ================= */
function initMasks() {
  $$('[data-mask]').forEach(i => i.addEventListener('input', () => { i.value = MASKS[i.dataset.mask](i.value); }));
  $$('[data-toggle-pw]').forEach(b => b.addEventListener('click', () => {
    const i = document.getElementById(b.dataset.togglePw); const show = i.type === 'password';
    i.type = show ? 'text' : 'password'; b.textContent = show ? 'Ocultar' : 'Mostrar';
  }));
}
function formData(form) { const d = {}; [...form.elements].forEach(e => { if (e.name) d[e.name] = e.type === 'checkbox' ? e.checked : e.value.trim(); }); return d; }
function requireLogin(msg) {
  if (Auth.current()) return true;
  Store.set('aviso', msg || 'Faça login para continuar.'); Store.set('retorno', location.pathname.split('/').pop() || 'index.html');
  location.href = 'index.html'; return false;
}

/* ================= Pagina: Login ================= */
function pageLogin() {
  const form = $('#form-login'), alert = $('#form-alert');
  const aviso = Store.get('aviso', null); if (aviso) { UI.alert(alert, 'info', aviso); Store.del('aviso'); }
  if (Auth.current()) UI.alert(alert, 'info', 'Você já está logado como ' + Auth.current().apelido + '.', ['Vá para a listagem de produtos ou saia pelo botão no topo.']);
  form.addEventListener('submit', async e => {
    e.preventDefault(); UI.clearAlert(alert);
    const d = formData(form), err = {};
    if (!d.email) err.email = 'Informe seu e-mail.'; else if (!V.email(d.email)) err.email = 'E-mail inválido. Exemplo: nome@dominio.com';
    if (!d.senha) err.senha = 'Informe sua senha.';
    UI.setErrors(form, err);
    if (Object.keys(err).length) return UI.alert(alert, 'error', 'Corrija os campos destacados para entrar.');
    try {
      const r = await Auth.login(d.email, d.senha);
      if (!r.ok) { UI.setErrors(form, { [r.campo]: r.msg }); return UI.alert(alert, 'error', 'Não foi possível entrar', [r.msg]); }
      const back = Store.get('retorno', 'lista.html'); Store.del('retorno'); UI.toast('success', 'Login realizado', 'Bem-vindo, ' + r.user.apelido + '!');
      setTimeout(() => location.href = back, 700);
    } catch (x) { UI.alert(alert, 'error', 'Erro técnico no login', ['Seu navegador não liberou a criptografia (use localhost ou https).']); }
  });
}

/* ================= Pagina: Cadastro ================= */
function pageCadastro() {
  $$('.tab[data-tab]').forEach(t => t.addEventListener('click', () => {
    $$('.tab[data-tab]').forEach(x => { x.classList.toggle('active', x === t); x.setAttribute('aria-selected', x === t); });
    $('#form-conta').hidden = t.dataset.tab !== 'conta'; $('#form-produto').hidden = t.dataset.tab !== 'produto';
  }));
  const fc = $('#form-conta'), ac = $('#alert-conta');
  const cores = ['#3A465E', '#FF4D6D', '#FF9900', '#00F0FF', '#22E58A'];
  fc.elements.senha.addEventListener('input', e => { const f = V.senhaForca(e.target.value); const b = $('#meter-bar'); b.style.width = (f * 25) + '%'; b.style.background = cores[f]; });
  fc.addEventListener('submit', async e => {
    e.preventDefault(); UI.clearAlert(ac);
    const d = formData(fc), err = {};
    if (d.nome.length < 3 || !d.nome.includes(' ')) err.nome = 'Informe nome e sobrenome (mín. 3 letras).';
    if (!/^\w{3,16}$/.test(d.apelido)) err.apelido = 'Use 3 a 16 caracteres: letras, números ou _.';
    if (!V.email(d.email)) err.email = 'E-mail inválido. Exemplo: nome@dominio.com';
    else if (Auth.users().some(u => u.email === d.email.toLowerCase())) err.email = 'Este e-mail já está cadastrado. Faça login.';
    if (!V.cpf(d.cpf)) err.cpf = 'CPF inválido. Confira os 11 dígitos.';
    else if (Auth.users().some(u => u.cpf === d.cpf)) err.cpf = 'Este CPF já está cadastrado.';
    if (d.senha.length < 8 || !/[a-z]/i.test(d.senha) || !/\d/.test(d.senha)) err.senha = 'Mínimo 8 caracteres, com pelo menos uma letra e um número.';
    if (d.confirma !== d.senha || !d.confirma) err.confirma = 'As senhas não coincidem.';
    if (!d.plataforma) err.plataforma = 'Escolha sua plataforma principal.';
    if (!d.termos) err.termos = 'Você precisa aceitar os termos para criar a conta.';
    UI.setErrors(fc, err);
    if (Object.keys(err).length) return UI.alert(ac, 'error', `Encontramos ${Object.keys(err).length} problema(s) no formulário`, Object.values(err));
    try {
      const u = await Auth.register(d); if (!u) return;
      Store.set('sessao', u.id); UI.alert(ac, 'success', 'Conta criada com sucesso!', ['Redirecionando para os produtos...']);
      setTimeout(() => location.href = 'lista.html', 1200);
    } catch (x) { UI.alert(ac, 'error', 'Erro técnico ao criar conta', ['Seu navegador não liberou a criptografia (use localhost ou https).']); }
  });

  const fp = $('#form-produto'), ap = $('#alert-produto');
  const imgInput = $('#p-imgs'), imgPreview = $('#p-imgs-preview'), imgCount = $('#p-imgs-count');
  let prodImgs = [];

  function renderImgPreview() {
    if (imgCount) {
      imgCount.textContent = `${prodImgs.length}/4 imagens adicionadas. A ordem 1–4 corresponde às edições (K.O. Champion, Cyber Modder, Midnight Stealth e Arcade Nostalgia) na personalização.`;
    }
    if (!imgPreview) return;
    imgPreview.innerHTML = prodImgs.map((src, i) => `
      <div class="img-preview-item">
        <img src="${src}" alt="Imagem ${i + 1} do produto">
        <span class="img-slot">${i + 1} · ${esc(EDICOES[i].nome.replace(' Edition', ''))}</span>
        <button type="button" class="img-rm" data-rm-img="${i}" aria-label="Remover imagem ${i + 1}">×</button>
      </div>
    `).join('');
  }

  if (imgInput) {
    imgInput.addEventListener('change', async e => {
      const files = [...(e.target.files || [])];
      const errSpan = $('[data-err-for="imagens"]', fp);
      if (errSpan) { errSpan.textContent = ''; errSpan.classList.remove('show'); }
      imgInput.classList.remove('invalid');

      const validFiles = files.filter(f => f.type.startsWith('image/'));
      if (validFiles.length !== files.length) {
        UI.toast('error', 'Arquivo inválido', 'Envie apenas arquivos de imagem (PNG, JPG, WebP).');
      }
      const vagas = 4 - prodImgs.length;
      if (vagas <= 0) {
        if (errSpan) { errSpan.textContent = 'Limite máximo de 4 imagens atingido. Remova alguma para trocar.'; errSpan.classList.add('show'); }
        imgInput.classList.add('invalid');
        imgInput.value = '';
        return;
      }
      if (validFiles.length > vagas) {
        if (errSpan) { errSpan.textContent = `Você pode adicionar no máximo 4 imagens. Apenas ${vagas} imagem(ns) restante(s) foi(ram) adicionada(s).`; errSpan.classList.add('show'); }
      }
      for (const file of validFiles.slice(0, vagas)) {
        try {
          const dataUrl = await compressImage(file);
          prodImgs.push(dataUrl);
        } catch (err) {
          UI.toast('error', 'Erro na imagem', 'Não foi possível processar ' + file.name);
        }
      }
      imgInput.value = '';
      renderImgPreview();
    });
  }

  if (imgPreview) {
    imgPreview.addEventListener('click', e => {
      const b = e.target.closest('[data-rm-img]'); if (!b) return;
      prodImgs.splice(+b.dataset.rmImg, 1);
      renderImgPreview();
    });
  }

  fp.addEventListener('submit', e => {
    e.preventDefault(); UI.clearAlert(ap);
    if (!Auth.current()) return UI.alert(ap, 'error', 'Login necessário', ['Entre na sua conta para cadastrar produtos.']);
    const d = formData(fp), err = {}, preco = V.preco(d.preco);
    if (d.nome.length < 3) err.nome = 'Nome com no mínimo 3 caracteres.';
    if (!d.categoria) err.categoria = 'Selecione uma categoria.';
    if (preco === null || preco <= 0) err.preco = 'Informe um preço maior que zero. Ex.: 199,90';
    if (!d.rgb) err.rgb = 'Informe se o produto possui iluminação RGB.';
    if (d.descricao.length < 5) err.descricao = 'Descreva em pelo menos 5 caracteres.';
    if (prodImgs.length > 4) err.imagens = 'Máximo de 4 imagens por produto.';
    UI.setErrors(fp, err);
    if (Object.keys(err).length) return UI.alert(ap, 'error', 'Corrija os campos para cadastrar', Object.values(err));
    const icons = { teclado: '⌨️', mouse: '🖱️', controle: '🎮', acessorio: '🎒' };
    const list = Store.get('produtos', []);
    list.push({
      id: 'u' + uid(),
      nome: d.nome,
      categoria: d.categoria,
      preco,
      rgb: d.rgb,
      descricao: d.descricao,
      imagens: prodImgs.slice(0, 4),
      icone: icons[d.categoria],
      autor: Auth.current().id
    });
    if (!Store.set('produtos', list)) return;
    fp.reset(); prodImgs = []; renderImgPreview();
    UI.alert(ap, 'success', 'Produto cadastrado!', ['Ele já aparece na página de listagem.']);
    UI.toast('success', 'Produto cadastrado', d.nome);
  });
}

/* ================= Pagina: Listagem ================= */
function pageLista() {
  const grid = $('#grid'), q = $('#busca'), cat = $('#filtro-cat'), ord = $('#ordem');
  const galIdx = {};

  function draw() {
    let list = Catalog.all().filter(p => (!cat.value || p.categoria === cat.value) && p.nome.toLowerCase().includes(q.value.trim().toLowerCase()));
    if (ord.value === 'menor') list.sort((a, b) => a.preco - b.preco);
    if (ord.value === 'maior') list.sort((a, b) => b.preco - a.preco);
    if (ord.value === 'nome') list.sort((a, b) => a.nome.localeCompare(b.nome));
    $('#contagem').textContent = list.length + ' produto(s) encontrado(s)';
    $('#vazio').hidden = list.length > 0;
    grid.innerHTML = list.map(p => {
      const r = rgbInfo(p);
      const imgs = Array.isArray(p.imagens) && p.imagens.length ? p.imagens : null;
      const idx = imgs ? (galIdx[p.id] || 0) % imgs.length : 0;
      const thumbInner = imgs
        ? `<img class="thumb-img" src="${imgs[idx]}" alt="${esc(p.nome)}">` +
          (imgs.length > 1
            ? `<div class="thumb-dots" aria-label="Galeria de imagens">${imgs.map((_, i) => `<button type="button" class="thumb-dot ${i === idx ? 'active' : ''}" data-gal-pid="${esc(p.id)}" data-gal-idx="${i}" aria-label="Ver imagem ${i + 1}"></button>`).join('')}</div>`
            : '')
        : p.icone;
      return `<article class="product" data-testid="produto-${esc(p.id)}"><div class="thumb ${imgs ? 'has-img' : ''}">${thumbInner}${p.autor ? '<span class="tag">Cadastrado por você</span>' : ''}</div>
      <div class="pbody"><div class="pmeta"><span class="cat">${CATS[p.categoria]}</span><span class="rgb-badge ${r.tem ? 'on' : 'off'}">${r.tem ? '✨ ' : ''}${esc(r.texto)}</span></div>
      <h3>${esc(p.nome)}</h3><p class="muted">${esc(p.descricao)}</p><div class="price">${brl(p.preco)}</div>
      <div class="actions">${p.categoria !== 'acessorio' ? `<a class="btn ghost" href="personalizar.html?produto=${esc(p.id)}">Personalizar</a>` : ''}
      <button class="btn primary" data-add="${esc(p.id)}">Adicionar ao carrinho</button></div></div></article>`;
    }).join('');
  }
  [q, cat, ord].forEach(el => el.addEventListener('input', draw));
  $('#limpar').onclick = () => { q.value = ''; cat.value = ''; ord.value = ''; draw(); };
  grid.addEventListener('click', e => {
    const dot = e.target.closest('[data-gal-pid]');
    if (dot) {
      galIdx[dot.dataset.galPid] = +dot.dataset.galIdx;
      draw();
      return;
    }
    const b = e.target.closest('[data-add]'); if (!b) return; const p = Catalog.find(b.dataset.add);
    Cart.add(p.id, null, p.preco); UI.toast('success', 'Adicionado ao carrinho', p.nome);
  });
  draw();
}

/* ================= Pagina: Personalizacao ================= */
const ACOES = {
  teclado: { Soco_Leve: 'U', Soco_Medio: 'I', Soco_Forte: 'O', Chute_Leve: 'J', Chute_Medio: 'K', Chute_Forte: 'L', Cima: 'W', Baixo: 'S', Esquerda: 'A', Direita: 'D' },
  mouse: { 'Botão esquerdo': 'Clique', 'Botão direito': 'Clique direito', 'Botão lateral 1': 'Voltar', 'Botão lateral 2': 'Avançar', 'Roda (clique)': 'Clique do meio' },
  controle: { 'Botão A': 'A', 'Botão B': 'B', 'Botão X': 'X', 'Botão Y': 'Y', 'LB': 'LB', 'RB': 'RB', 'LT': 'LT', 'RT': 'RT' }
};
const OPCOES_MOUSE = ['Clique', 'Clique direito', 'Clique do meio', 'Voltar', 'Avançar', 'DPI +', 'DPI -', 'Macro 1', 'Macro 2', 'Desativado'];
const OPCOES_PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'L3', 'R3', 'Macro 1', 'Macro 2', 'Desativado'];
const PRESETS = {
  teclado: {
    'Street Fighter (6 botões)': { Soco_Leve: 'U', Soco_Medio: 'I', Soco_Forte: 'O', Chute_Leve: 'J', Chute_Medio: 'K', Chute_Forte: 'L' },
    'Tekken (4 botões)': { Soco_Leve: 'U', Soco_Medio: 'I', Soco_Forte: 'J', Chute_Leve: 'K', Chute_Medio: 'L', Chute_Forte: 'H' },
    'Mortal Kombat (setas)': { Cima: 'ArrowUp', Baixo: 'ArrowDown', Esquerda: 'ArrowLeft', Direita: 'ArrowRight' }
  },
  mouse: {
    'Treino de combos (macros)': { 'Botão lateral 1': 'Macro 1', 'Botão lateral 2': 'Macro 2' },
    'Padrão FPS/Geral': { 'Botão lateral 1': 'Voltar', 'Botão lateral 2': 'Avançar' }
  },
  controle: {
    'Fightpad (soco em cima)': { 'Botão X': 'X', 'Botão Y': 'Y', 'RB': 'RB', 'Botão A': 'A', 'Botão B': 'B', 'RT': 'RT' },
    'Gatilhos como chutes': { 'Botão A': 'LT', 'Botão B': 'RT', 'Botão X': 'LB', 'Botão Y': 'RB', 'LT': 'A', 'RT': 'B', 'LB': 'X', 'RB': 'Y' }
  }
};
const EXTRA = { cor: 15, switch: 40 };
const DEFAULT_RGB = '#00f0ff';

function pageCustom() {
  const params = new URLSearchParams(location.search);
  let kind = 'teclado', prod = null, cfg = null, capturing = null, previewImgIdx = null;
  const base = k => ({
    map: Object.assign({}, ACOES[k]),
    edicao: EDICOES[0].id,
    cor: DEFAULT_RGB,
    dpi: 1600,
    polling: 1000,
    deadzone: 8,
    gatilho: 50,
    switchTipo: 'Linear',
    nomeTeclado: ''
  });
  const alertEl = $('#alert-custom');
  const ed = $('#editor');

  function prods() { return Catalog.all().filter(p => p.categoria === kind); }

  function renderEdicoes() {
    const box = $('#edicoes');
    if (!box) return;
    box.innerHTML = EDICOES.map(e => `
      <button type="button" class="edition-card ${cfg.edicao === e.id ? 'active' : ''}" data-edicao="${e.id}" data-testid="edicao-${e.id}">
        <span class="edition-swatch" style="background:linear-gradient(135deg, ${e.c1}, ${e.c2})"></span>
        <span class="edition-info">
          <strong>${esc(e.nome)}</strong>
          <small>${esc(e.sub)}</small>
        </span>
      </button>
    `).join('');
  }

  function setKind(k, pid) {
    kind = k;
    previewImgIdx = null;
    capturing = null;
    $$('#kind-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.kind === k));
    const list = prods();
    $('#sel-produto').innerHTML = list.map(p => `<option value="${esc(p.id)}">${esc(p.nome)} — ${brl(p.preco)}</option>`).join('');
    prod = list.find(p => p.id === pid) || list[0];
    $('#sel-produto').value = prod.id;
    cfg = base(k);
    $('#presets').innerHTML = Object.keys(PRESETS[k]).map(n => `<button class="chip" data-preset="${esc(n)}">${esc(n)}</button>`).join('');
    UI.clearAlert(alertEl);
    renderEdicoes();
    render();
  }

  function extra() {
    const r = rgbInfo(prod);
    return (r.tem && cfg.cor.toLowerCase() !== DEFAULT_RGB ? EXTRA.cor : 0) + (kind === 'teclado' && cfg.switchTipo !== 'Linear' ? EXTRA.switch : 0);
  }

  function dupes() {
    const seen = {};
    Object.entries(cfg.map).forEach(([acao, valor]) => {
      if (kind !== 'teclado' && valor === 'Desativado') return;
      (seen[valor] = seen[valor] || []).push(acao);
    });
    return Object.entries(seen)
      .filter(([, botoes]) => botoes.length > 1)
      .map(([valor, botoes]) => ({ valor, botoes }));
  }

  function render() {
    const r = rgbInfo(prod);
    let h = '';
    if (kind === 'controle') {
      h += `<div class="software-note" role="note">ℹ️ <strong>Mapeamento via software:</strong> o controle vem de fábrica com os botões mapeados no padrão original (A, B, X, Y, LB, RB, LT, RT), mas configuramos no software dele o mapeamento exato que você escolher abaixo.</div>`;
    } else if (kind === 'mouse') {
      h += `<div class="software-note" role="note">ℹ️ <strong>Mapeamento via software:</strong> o mouse mantém os botões físicos no padrão original, mas configuramos no software dele as funções e DPI escolhidos abaixo.</div>`;
    }

    if (kind === 'teclado') {
      h += Object.entries(cfg.map).map(([a, k]) => `<div class="row"><span>${esc(a.replace(/_/g, ' '))}</span><div class="keyrow"><span class="keycap" data-key-acao="${esc(a)}">${esc(k)}</span><button class="ghost sm ${capturing === a ? 'capturing' : ''}" data-cap="${esc(a)}">${capturing === a ? 'Pressione uma tecla... (Esc cancela)' : 'Gravar tecla'}</button></div></div>`).join('');
      h += `<div class="row"><label for="sw">Tipo de switch (+${brl(EXTRA.switch)} se não for Linear)</label><select id="sw"><option>Linear</option><option>Tátil</option><option>Clicky</option></select></div>`;
    } else {
      const ops = kind === 'mouse' ? OPCOES_MOUSE : OPCOES_PAD;
      h += Object.entries(cfg.map).map(([a, v]) => `<div class="row"><label for="m-${esc(a)}">${esc(a)}</label><select id="m-${esc(a)}" data-map="${esc(a)}">${ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`).join('');
      if (kind === 'mouse') h += `<div class="row"><label for="dpi">DPI: <b id="dpiv">${cfg.dpi}</b></label><input id="dpi" type="range" min="400" max="16000" step="100" value="${cfg.dpi}"></div><div class="row"><label for="poll">Taxa de polling</label><select id="poll">${[125, 500, 1000].map(n => `<option ${n === cfg.polling ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
      else h += `<div class="row"><label for="dz">Zona morta: <b id="dzv">${cfg.deadzone}%</b></label><input id="dz" type="range" min="0" max="30" value="${cfg.deadzone}"></div><div class="row"><label for="gat">Sensibilidade do gatilho: <b id="gatv">${cfg.gatilho}%</b></label><input id="gat" type="range" min="10" max="100" value="${cfg.gatilho}"></div>`;
    }

    if (r.tem) {
      const rgbLabel = r.tipo === 'keycaps' ? 'Cor da luz RGB nas keycaps' : 'Cor da iluminação RGB';
      h += `<div class="row"><label for="cor">${rgbLabel} (+${brl(EXTRA.cor)} se personalizada)</label><input id="cor" type="color" value="${cfg.cor}"></div>`;
    } else {
      h += `<div class="row"><span>Iluminação RGB</span><span class="muted">Este modelo não possui RGB</span></div>`;
    }
    if (kind === 'teclado') {
      h += `<div class="row"><label for="nome-teclado">Texto ou nome para gravar no teclado</label><input id="nome-teclado" type="text" value="${esc(cfg.nomeTeclado)}" placeholder="Digite o texto ou nome"></div>`;
    }

    ed.innerHTML = h;
    if ($('#sw')) $('#sw').value = cfg.switchTipo;
    validate(false);
    summary();
  }

  function summary() {
    const edicao = findEdicao(cfg.edicao);
    const r = rgbInfo(prod);
    const imgs = Array.isArray(prod.imagens) && prod.imagens.length ? prod.imagens : null;
    const prev = $('#preview');
    const thumbs = $('#preview-thumbs');
    const glowColor = r.tem ? cfg.cor : edicao.glow;

    prev.style.boxShadow = `0 0 38px ${glowColor}66, inset 0 0 0 2px ${edicao.c1}`;
    prev.style.background = `radial-gradient(circle, ${edicao.c1}33, #0C1018 72%)`;

    if (imgs) {
      const edIdx = EDICOES.findIndex(e => e.id === edicao.id);
      const chosenIdx = previewImgIdx !== null ? Math.min(previewImgIdx, imgs.length - 1) : (imgs[edIdx] ? edIdx : 0);
      prev.classList.add('has-img');
      prev.innerHTML = `<img class="preview-img" src="${imgs[chosenIdx]}" alt="${esc(prod.nome)}"><span class="preview-ed" style="border-color:${edicao.c1}">${esc(edicao.nome)}</span>`;
      if (thumbs) {
        if (imgs.length > 1) {
          thumbs.hidden = false;
          thumbs.innerHTML = imgs.map((src, i) => `<button type="button" class="preview-thumb ${i === chosenIdx ? 'active' : ''}" data-prev-img="${i}" aria-label="Ver imagem ${i + 1}"><img src="${src}" alt="Miniatura ${i + 1}"></button>`).join('');
        } else {
          thumbs.hidden = true;
          thumbs.innerHTML = '';
        }
      }
    } else {
      prev.classList.remove('has-img');
      prev.innerHTML = `<span class="preview-ico">${prod.icone}</span><span class="preview-ed" style="border-color:${edicao.c1}">${esc(edicao.nome)}</span>`;
      if (thumbs) { thumbs.hidden = true; thumbs.innerHTML = ''; }
    }

    const rows = [
      ['Produto', prod.nome],
      ['Edição', edicao.nome],
      ['Iluminação', r.texto],
      ['Base', brl(prod.preco)],
      ['Personalização', brl(extra())]
    ];
    if (kind === 'teclado' && cfg.nomeTeclado.trim()) rows.push(['Texto ou nome no teclado', cfg.nomeTeclado.trim()]);
    if (kind === 'mouse') rows.push(['DPI / polling', cfg.dpi + ' / ' + cfg.polling + ' Hz'], ['Mapeamento', 'Configurado via software']);
    if (kind === 'controle') rows.push(['Zona morta / gatilho', cfg.deadzone + '% / ' + cfg.gatilho + '%'], ['Mapeamento', 'Padrão de fábrica + software']);
    if (kind === 'teclado') rows.push(['Switch', cfg.switchTipo]);
    $('#resumo').innerHTML = rows.map(row => `<div><dt>${row[0]}</dt><dd>${esc(row[1])}</dd></div>`).join('');
    $('#total').textContent = brl(prod.preco + extra());
  }

  function validate(scroll = true) {
    const d = dupes();
    const dupeSet = new Set(d.flatMap(g => g.botoes));
    $$('[data-map]', ed).forEach(s => {
      const isDupe = dupeSet.has(s.dataset.map);
      s.classList.toggle('invalid', isDupe);
      if (isDupe) s.setAttribute('aria-invalid', 'true');
      else s.removeAttribute('aria-invalid');
    });
    $$('.keycap[data-key-acao]', ed).forEach(k => k.classList.toggle('invalid', dupeSet.has(k.dataset.keyAcao)));

    if (d.length) {
      const titulo = kind === 'teclado' ? 'Teclas duplicadas' : 'Botões duplicados';
      const msgs = d.map(g => {
        const nomes = g.botoes.map(b => b.replace(/_/g, ' ')).join(', ');
        return kind === 'teclado'
          ? `A tecla "${g.valor}" está duplicada em: ${nomes}.`
          : `O botão/função "${g.valor}" está duplicado em: ${nomes}. Escolha funções diferentes (ou "Desativado") para evitar conflito.`;
      });
      if (scroll) {
        UI.alert(alertEl, 'error', titulo, msgs);
      } else {
        alertEl.className = 'alert error';
        alertEl.hidden = false;
        alertEl.innerHTML = `<span>⛔</span><div><strong>${esc(titulo)}</strong><ul>${msgs.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
      }
      return false;
    }
    UI.clearAlert(alertEl);
    return true;
  }

  $$('#kind-tabs .tab').forEach(t => t.addEventListener('click', () => setKind(t.dataset.kind)));
  $('#sel-produto').addEventListener('change', e => {
    prod = Catalog.find(e.target.value);
    previewImgIdx = null;
    render();
  });

  if ($('#edicoes')) {
    $('#edicoes').addEventListener('click', e => {
      const b = e.target.closest('[data-edicao]'); if (!b) return;
      cfg.edicao = b.dataset.edicao;
      previewImgIdx = null;
      renderEdicoes();
      summary();
    });
  }

  if ($('#preview-thumbs')) {
    $('#preview-thumbs').addEventListener('click', e => {
      const b = e.target.closest('[data-prev-img]'); if (!b) return;
      previewImgIdx = +b.dataset.prevImg;
      summary();
    });
  }

  $('#presets').addEventListener('click', e => {
    const b = e.target.closest('[data-preset]'); if (!b) return;
    cfg.map = Object.assign({}, ACOES[kind], PRESETS[kind][b.dataset.preset]);
    $$('.chip').forEach(c => c.classList.toggle('on', c === b));
    UI.toast('info', 'Preset aplicado', b.dataset.preset + ' — revise e ajuste.');
    render();
    validate(true);
  });

  ed.addEventListener('click', e => { const b = e.target.closest('[data-cap]'); if (!b) return; capturing = b.dataset.cap; render(); });

  const handleEditorChange = e => {
    const t = e.target;
    if (t.dataset.map) { cfg.map[t.dataset.map] = t.value; validate(false); }
    if (t.id === 'cor') cfg.cor = t.value;
    if (t.id === 'nome-teclado') cfg.nomeTeclado = t.value;
    if (t.id === 'sw') cfg.switchTipo = t.value;
    if (t.id === 'dpi') { cfg.dpi = +t.value; $('#dpiv').textContent = t.value; }
    if (t.id === 'poll') cfg.polling = +t.value;
    if (t.id === 'dz') { cfg.deadzone = +t.value; $('#dzv').textContent = t.value + '%'; }
    if (t.id === 'gat') { cfg.gatilho = +t.value; $('#gatv').textContent = t.value + '%'; }
    summary();
  };
  ed.addEventListener('input', handleEditorChange);
  ed.addEventListener('change', handleEditorChange);

  document.addEventListener('keydown', e => {
    if (!capturing) return; e.preventDefault();
    if (e.key === 'Escape') { capturing = null; return render(); }
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    cfg.map[capturing] = e.key.length === 1 ? e.key.toUpperCase() : (e.key === ' ' ? 'Space' : e.key);
    capturing = null;
    render();
    validate(true);
  });

  const snapshot = () => ({ productId: prod.id, kind, nome: prod.nome, cfg: JSON.parse(JSON.stringify(cfg)) });

  $('#btn-reset').onclick = () => {
    cfg = base(kind);
    previewImgIdx = null;
    $$('.chip').forEach(c => c.classList.remove('on'));
    UI.clearAlert(alertEl);
    renderEdicoes();
    render();
    UI.toast('info', 'Configuração restaurada', 'Valores padrão aplicados.');
  };

  $('#btn-add').onclick = () => {
    if (!validate(true)) {
      UI.toast('error', 'Duplicidade detectada', 'Corrija os botões/teclas repetidos antes de adicionar ao carrinho.');
      return;
    }
    Cart.add(prod.id, snapshot(), prod.preco + extra());
    UI.toast('success', 'Adicionado ao carrinho', prod.nome + ' (' + findEdicao(cfg.edicao).nome + ').');
  };

  $('#btn-save').onclick = () => {
    if (!Auth.current()) return UI.alert(alertEl, 'error', 'Login necessário para salvar', ['Entre na sua conta para guardar setups. Você ainda pode adicionar ao carrinho.']);
    if (!validate(true)) {
      UI.toast('error', 'Duplicidade detectada', 'Corrija os botões/teclas repetidos antes de salvar o setup.');
      return;
    }
    const list = Store.get('setups', []);
    list.push(Object.assign({ id: uid(), userId: Auth.current().id, em: new Date().toLocaleString('pt-BR') }, snapshot()));
    if (Store.set('setups', list)) { UI.toast('success', 'Setup salvo', prod.nome); drawSaved(); }
  };

  function drawSaved() {
    const u = Auth.current(), box = $('#saved');
    if (!u) { box.innerHTML = '<p class="muted">Faça login para ver e salvar seus setups.</p>'; return; }
    const list = Store.get('setups', []).filter(s => s.userId === u.id);
    box.innerHTML = list.length ? list.map(s => {
      const edNome = s.cfg && s.cfg.edicao ? ' · ' + findEdicao(s.cfg.edicao).nome : '';
      return `<div class="saved-item"><span><b>${esc(s.nome)}</b>${esc(edNome)} · ${esc(s.em)}</span><button class="ghost sm" data-load="${s.id}">Carregar</button><button class="ghost sm" data-del="${s.id}">Excluir</button></div>`;
    }).join('') : '<p class="muted">Nenhum setup salvo ainda.</p>';
  }

  $('#saved').addEventListener('click', e => {
    const l = e.target.closest('[data-load]'), d = e.target.closest('[data-del]'), all = Store.get('setups', []);
    if (l) {
      const s = all.find(x => x.id === l.dataset.load);
      if (!s) return;
      setKind(s.kind, s.productId);
      cfg = Object.assign(base(s.kind), JSON.parse(JSON.stringify(s.cfg)));
      renderEdicoes();
      render();
      UI.toast('success', 'Setup carregado', s.nome);
    }
    if (d) { Store.set('setups', all.filter(x => x.id !== d.dataset.del)); drawSaved(); UI.toast('info', 'Setup excluído', ''); }
  });

  const p0 = Catalog.find(params.get('produto'));
  setKind(p0 && ACOES[p0.categoria] ? p0.categoria : 'teclado', p0 && p0.id);
  drawSaved();
}

/* ================= Pagina: Carrinho / Compra ================= */
function pageCarrinho() {
  if (!requireLogin('Faça login para acessar o carrinho e finalizar a compra.')) return;
  const items = Cart.items();
  if (!items.length) {
    Store.set('aviso', 'Seu carrinho está vazio. Adicione produtos antes de comprar.');
    $('#checkout-area').innerHTML = `<div class="empty"><h3>Carrinho vazio</h3><p>A compra só é liberada com produtos no carrinho.</p><a class="btn primary" href="lista.html">Ver produtos</a></div>`;
    Store.del('aviso'); return;
  }
  const box = $('#cart-items');
  function draw() {
    const its = Cart.items();
    if (!its.length) return location.reload();
    box.innerHTML = its.map(i => {
      const p = Catalog.find(i.productId);
      const nome = p ? p.nome : 'Produto removido';
      const r = p ? rgbInfo(p) : null;
      const detalhes = [];
      if (i.custom) {
        detalhes.push('Personalizado');
        if (i.custom.cfg && i.custom.cfg.edicao) detalhes.push(findEdicao(i.custom.cfg.edicao).nome);
        if (r) detalhes.push(r.tem ? `${r.texto} (${i.custom.cfg.cor})` : r.texto);
        if (i.custom.kind === 'controle' || i.custom.kind === 'mouse') detalhes.push('mapeamento configurado via software');
      } else if (r) {
        detalhes.push(r.texto);
      }
      return `<div class="cart-row"><div><b>${esc(nome)}</b>${detalhes.length ? `<small>${esc(detalhes.join(' · '))}</small>` : ''}<small>${brl(i.unit)} cada</small></div>
      <div class="qty"><button data-dec="${i.id}" aria-label="Diminuir">−</button><span>${i.qty}</span><button data-inc="${i.id}" aria-label="Aumentar">+</button></div>
      <button class="ghost sm" data-rem="${i.id}">Remover</button></div>`;
    }).join('');
    $('#cart-total').textContent = brl(Cart.total()); Layout.updateBadge();
  }
  box.addEventListener('click', e => {
    const its = Cart.items(), g = a => e.target.closest(`[data-${a}]`);
    const inc = g('inc'), dec = g('dec'), rem = g('rem');
    if (inc) { const it = its.find(i => i.id === inc.dataset.inc); if (it) it.qty++; }
    if (dec) { const it = its.find(i => i.id === dec.dataset.dec); if (it && it.qty > 1) it.qty--; }
    if (rem) { const idx = its.findIndex(i => i.id === rem.dataset.rem); if (idx >= 0) its.splice(idx, 1); }
    if (inc || dec || rem) { Cart.save(its); draw(); }
  });
  const f = $('#form-compra'), a = $('#alert-compra');
  f.elements.pagamento.addEventListener('change', e => { $('#card-box').hidden = e.target.value !== 'cartao'; });
  f.addEventListener('submit', e => {
    e.preventDefault(); UI.clearAlert(a);
    if (!Auth.current()) return requireLogin();
    if (!Cart.count()) return UI.alert(a, 'error', 'Carrinho vazio', ['Adicione produtos para comprar.']);
    const d = formData(f), err = {};
    if (!/^\d{5}-\d{3}$/.test(d.cep)) err.cep = 'CEP inválido. Formato: 00000-000';
    if (d.endereco.length < 5) err.endereco = 'Informe rua e bairro (mín. 5 caracteres).';
    if (!d.numero) err.numero = 'Informe o número (ou S/N).';
    if (!d.pagamento) err.pagamento = 'Escolha a forma de pagamento.';
    if (d.pagamento === 'cartao' && !V.luhn(d.cartao)) err.cartao = 'Número de cartão inválido (verifique os dígitos).';
    UI.setErrors(f, err);
    if (Object.keys(err).length) return UI.alert(a, 'error', 'Revise os dados da compra', Object.values(err));
    const pedido = { id: 'PK-' + Date.now().toString().slice(-8), userId: Auth.current().id, itens: Cart.items(), total: Cart.total(), pagamento: d.pagamento, entrega: { cep: d.cep, endereco: d.endereco, numero: d.numero }, em: new Date().toLocaleString('pt-BR') };
    const lista = Store.get('pedidos', []); lista.push(pedido); if (!Store.set('pedidos', lista)) return;
    Cart.save([]); $('#checkout-area').hidden = true; const s = $('#success'); s.hidden = false;
    s.innerHTML = `<h2>✅ Pedido ${esc(pedido.id)} confirmado!</h2><p>Total: <b>${brl(pedido.total)}</b> · ${esc(d.pagamento.toUpperCase())}</p><p class="muted">Compra simulada: nenhum pagamento real foi processado.</p><a class="btn primary" href="lista.html">Continuar comprando</a>`;
  });
  draw();
}

/* ================= Inicializacao ================= */
document.addEventListener('DOMContentLoaded', () => {
  Layout.render(); initMasks();
  const pages = { login: pageLogin, cadastro: pageCadastro, lista: pageLista, personalizar: pageCustom, carrinho: pageCarrinho };
  const fn = pages[document.body.dataset.page];
  if (fn) { try { fn(); } catch (e) { console.error(e); UI.toast('error', 'Erro inesperado', 'Algo falhou ao carregar a página. Veja o console (F12).'); } }
});