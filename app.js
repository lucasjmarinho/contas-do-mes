// Contas do Mês — app de contas mensais compartilhado (PWA).
// Modo nuvem: Firebase Auth (e-mail/senha) + Firestore, documento único casas/{CASA}.
// Modo local: se firebase-config.js não tiver configuração, salva só no aparelho (localStorage).
import { firebaseConfig, CASA } from './firebase-config.js';

const VERSAO = '1.24.0';
// Demonstração: abrir com ?demo usa dados fictícios só nesta aba (sessionStorage), sem login e sem nuvem.
const DEMO = new URLSearchParams(location.search).has('demo');
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pad = n => String(n).padStart(2, '0');
const ymOf = (y, m) => y + '-' + pad(m + 1);
const ymOk = v => /^\d{4}-\d{2}$/.test(v);
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const hojeStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
let today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
let vy = today.getFullYear(), vm = today.getMonth(), filt = 'todas', selDay = null, tipoC = 'contas';

// ---------- ícones e categorias ----------
const P = {
  sacola: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
  casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  luz: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  carro: '<path d="M3 13l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 8l2 5v4a1 1 0 0 1-1 1h-1M5 18H4a1 1 0 0 1-1-1v-4h18M9.3 18h5.4"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  saude: '<path d="M12 21s-8-5-8-11a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 6-8 11-8 11z"/>',
  edu: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>',
  out: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>',
  bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/>',
  moto: '<circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17l4-7h5l4 7M9.5 10L8 7H5M14.5 10l1.5-4h3"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 11.4a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 1.9-1.4L21 7H6"/>',
  beleza: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
  familia: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9.5" r="2.5"/><path d="M16 14.6a5 5 0 0 1 6 4.9"/>',
  cofre: '<path d="M19 9.5c1.2.8 2 2 2 3.5v1.5h-1.6l-1.4 2.2V19h-2.6v-1.6h-4.8V19H8v-2.4A6.5 6.5 0 0 1 11.5 6.5h4.2l1.8-1.5v3.2z"/><circle cx="15.2" cy="11" r="1"/><path d="M3 10.5c0 1.4 1 2.5 2.4 2.6"/>',
  entrada: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  ia: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>'
};
// Categorias: [ícone, cor do ícone, fundo]. A ordem aqui é a ordem no formulário.
const CATS = {
  'Moradia': ['casa', '#1240e0', '#e8edff'], 'Mercado': ['cart', '#e8590c', '#ffe8d9'], 'Serviços': ['luz', '#b25e00', '#fff1d9'], 'Cartão': ['card', '#2f3a56', '#e7eaf2'],
  'Carro': ['carro', '#0f7a8a', '#dcf3f5'], 'Moto': ['moto', '#8c6d1f', '#f6efd9'], 'Saúde': ['saude', '#d92d20', '#fde6e4'], 'Beleza': ['beleza', '#c026d3', '#fae8ff'],
  'Família': ['familia', '#2f7d4a', '#e3f4e8'], 'Assinaturas': ['play', '#c2185b', '#fce4ef'], 'IA': ['ia', '#4c6ef5', '#e7ebff'], 'Reserva': ['cofre', '#0b7285', '#d3f9f0'], 'Outros': ['out', '#5a6478', '#eceef3']
};
const cat = c => CATS[c] || CATS.Outros;
// Cor forte de cada categoria, para os cartões coloridos de "Próximas contas" (texto branco legível).
const FORTE = { 'Moradia': '#1971c2', 'Mercado': '#d9480f', 'Serviços': '#b35c00', 'Cartão': '#495057', 'Carro': '#0c8599', 'Moto': '#8c6d1f', 'Saúde': '#c92a2a',
  'Beleza': '#9c36b5', 'Família': '#2b8a3e', 'Assinaturas': '#c2255c', 'IA': '#4263eb', 'Reserva': '#0b7285', 'Outros': '#5c677d' };
const forte = c => FORTE[c] || FORTE.Outros;
const icon = c => { const [k, fg, bg] = cat(c); return `<span class="ic" style="color:${fg};background:${bg}"><svg viewBox="0 0 24 24">${P[k]}</svg></span>`; };
const CK = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
const SAMPLE = [
  { id: 's1', name: 'Aluguel', amount: 1800, day: 5, cat: 'Moradia', note: '' },
  { id: 's2', name: 'Condomínio', amount: 520, day: 10, cat: 'Moradia', note: '' },
  { id: 's3', name: 'Conta de luz', amount: 210.4, day: 15, cat: 'Serviços', note: '' },
  { id: 's4', name: 'Internet', amount: 119.9, day: 20, cat: 'Serviços', note: 'Débito automático' },
  { id: 's5', name: 'Cartão de crédito', amount: 1350, day: 25, cat: 'Cartão', note: '' },
  { id: 's6', name: 'Streaming', amount: 55.9, day: 28, cat: 'Assinaturas', note: '' }];

// ---------- estado ----------
// S é compartilhado (nuvem). Preferências do aparelho ficam em PREF.
let S = { bills: [], incomes: [], compras: [], pessoas: [], paid: {}, membros: {}, sample: false };
let PREF = { aviso: 1, tema: 'sistema', nome: '', verUp: false, verPg: false, email: '' };
try { PREF = { ...PREF, ...JSON.parse(localStorage.getItem('contas-pref') || '{}') }; } catch (e) { }
if (DEMO) { try { PREF = { ...PREF, ...JSON.parse(sessionStorage.getItem('contas-demo-pref') || '{}') }; } catch (e) { } PREF.nome = 'Ana'; PREF.verUp = PREF.verUp || false; }
const savePref = () => { try { (DEMO ? sessionStorage : localStorage).setItem(DEMO ? 'contas-demo-pref' : 'contas-pref', JSON.stringify(PREF)); } catch (e) { } };
let modo = 'local';           // 'local' | 'nuvem'
let sairConta = null;
let F = null, ref = null, uid = null, auth = null, editId = null, formCat = 'Moradia', undoState = null;
const clone = o => JSON.parse(JSON.stringify(o));

function carregarLocal() {
  // O app começa vazio. Contas de exemplo de versões antigas (ids s1…s6) são removidas.
  try {
    const t = localStorage.getItem('contas-local');
    if (t) {
      S = { membros: {}, incomes: [], compras: [], pessoas: [], ...JSON.parse(t) };
      if (S.sample) {
        const ex = new Set(SAMPLE.map(b => b.id)); S.bills = (S.bills || []).filter(b => !ex.has(b.id));
        for (const ym of Object.keys(S.paid || {})) { for (const id of ex) delete S.paid[ym][id]; if (!Object.keys(S.paid[ym]).length) delete S.paid[ym]; }
        S.sample = false; salvarLocal();
      }
      return;
    }
  } catch (e) { }
  S = { bills: [], incomes: [], compras: [], pessoas: [], paid: {}, membros: {}, sample: false };
}
const salvarLocal = () => { try { (DEMO ? sessionStorage : localStorage).setItem(DEMO ? 'contas-demo' : 'contas-local', JSON.stringify(S)); } catch (e) { } };
// Dados fictícios da demonstração: um casal (Ana e Bruno) usando o app há 4 meses.
function dadosDemo() {
  const cur = ymOf(today.getFullYear(), today.getMonth()), ini = ymAdd(cur, -4), dia = today.getDate();
  const c = (id, name, amount, day, cat, quem, extra = {}) => ({ id, name, amount, day, cat, quem, note: '', rec: true, start: ini, ...extra });
  const bills = [
    c('d1', 'Aluguel', 1800, 5, 'Moradia', ''), c('d2', 'Condomínio', 520, 8, 'Moradia', ''),
    c('d3', 'Luz', 210, 12, 'Serviços', '', { vals: { [ymAdd(cur, -3)]: 245.3, [ymAdd(cur, -1)]: 198.7, [cur]: 232.4 } }),
    c('d4', 'Água', 95, 15, 'Serviços', ''), c('d5', 'Internet', 119.9, 10, 'Serviços', 'Bruno'),
    c('d6', 'Mercado', 1200, 3, 'Mercado', ''), c('d7', 'Cartão de crédito', 950, 20, 'Cartão', 'Ana', { vals: { [ymAdd(cur, -2)]: 1180, [ymAdd(cur, -1)]: 1040 } }),
    c('d8', 'Academia', 99.9, 10, 'Saúde', 'Ana'), c('d9', 'Streaming', 55.9, 18, 'Assinaturas', ''),
    c('d10', 'Celular', 60, 22, 'Serviços', 'Bruno'), c('d11', 'Seguro do carro', 180, 25, 'Carro', 'Bruno'),
    c('d12', 'Parcela do sofá', 350, 15, 'Moradia', '', { parc: 10, start: ymAdd(cur, -6), end: ymAdd(cur, 3), from: ini }),
    { id: 'd13', name: 'Presente de aniversário', amount: 150, day: 27, cat: 'Família', quem: 'Ana', note: '', rec: false, ym: cur }];
  const incomes = [{ id: 'e1', name: 'Salário', amount: 4800, day: 5, quem: 'Ana', note: '', rec: true, start: ini },
    { id: 'e2', name: 'Salário', amount: 3900, day: 6, quem: 'Bruno', note: '', rec: true, start: ini },
    { id: 'e3', name: 'Freela', amount: 600, day: 15, quem: 'Bruno', note: '', rec: false, ym: ymAdd(cur, -1), rcb: ymAdd(cur, -1) + '-15' },
    { id: 'e4', name: 'Venda da bicicleta', amount: 450, day: dia, quem: 'Ana', note: '', rec: false, ym: cur }];
  const paid = {};
  for (let ym = ini; ym <= cur; ym = ymAdd(ym, 1)) { paid[ym] = {}; for (const b of bills) if (visivel(b, ym) && (ym < cur || b.day < dia)) paid[ym][b.id] = { d: ym + '-' + pad(Math.min(b.day, 28)) }; }
  const ha = n => { const d = new Date(today); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const compras = [{ id: 'k1', name: 'Pneus do carro', amount: 1200, prio: 'urg', quem: 'Bruno', note: 'Trocar os dois da frente', criado: ha(10) },
    { id: 'k2', name: 'Cortina da sala', amount: 0, prio: 'dia', quem: '', note: '', criado: ha(30) },
    { id: 'k3', name: 'Tênis de corrida', amount: 380, prio: 'logo', quem: 'Ana', note: '', criado: ha(5) },
    { id: 'k4', name: 'Ventilador', amount: 220, prio: 'logo', quem: '', note: '', criado: ha(40), done: ha(3) }];
  return { bills, incomes, compras, pessoas: ['Ana', 'Bruno'], paid, membros: {}, sample: false };
}

// Grava campos de nível superior (substitui o campo inteiro).
async function gravar(campos) {
  if (modo === 'local') { salvarLocal(); return; }
  try { await F.updateDoc(ref, campos); }
  catch (e) { toast(e && e.code === 'permission-denied' ? 'Sem permissão para alterar.' : 'Não salvou. Tente de novo.'); }
}
// Marca/desmarca pagamento só naquele campo, para não atropelar a outra pessoa.
async function gravarPago(ym, id, valor) {
  if (modo === 'local') { salvarLocal(); return; }
  try { await F.updateDoc(ref, new F.FieldPath('paid', ym, id), valor === null ? F.deleteField() : valor); }
  catch (e) { toast('Não salvou. Tente de novo.'); }
}

// ---------- regras de datas e status ----------
const dueDate = (b, y, m) => new Date(y, m, Math.min(b.day, dim(y, m)));
// Recorrência: rec !== false → repete todo mês de `start` até `end` (AAAA-MM, opcionais).
// rec === false → aparece só no mês `ym`. Contas antigas (sem `rec`) são recorrentes.
const isRec = b => b.rec !== false;
const visivel = (b, ym) => isRec(b) ? ((!b.start || b.start <= ym) && (!b.from || b.from <= ym) && (!b.end || ym <= b.end)) : b.ym === ym;
// vals: { "AAAA-MM": valor } — valor diferente só naquele mês (luz, água, cartão…).
const temVal = (b, ym) => !!(b.vals && typeof b.vals[ym] === 'number');
const comVal = ym => b => temVal(b, ym) ? { ...b, amount: b.vals[ym], base: b.amount } : b;
const doMes = (y, m) => { const ym = ymOf(y, m); return S.bills.filter(b => visivel(b, ym)).map(comVal(ym)); };
// Entradas (salários e rendas extras) seguem a mesma regra de repetição das contas.
const entMes = (y, m) => { const ym = ymOf(y, m); return (S.incomes || []).filter(b => visivel(b, ym)).map(comVal(ym)).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name)); };
// Entrada recebida: as que repetem contam a partir do dia de recebimento; as pontuais só depois de confirmadas (rcb).
const recebida = (b, y, m) => isRec(b) ? (dueDate(b, y, m) <= today || !!(b.rcbm && b.rcbm[ymOf(y, m)])) : !!b.rcb;
// Entrada fixa marcada como recebida antes do dia previsto (rcbm['AAAA-MM']).
const adiantada = (b, y, m) => isRec(b) && dueDate(b, y, m) > today && !!(b.rcbm && b.rcbm[ymOf(y, m)]);
const somaRec = (l, y, m) => l.filter(b => recebida(b, y, m)).reduce((a, b) => a + b.amount, 0);
// Pontuais cuja data já chegou e ainda não foram confirmadas ("Recebeu?"); "Ainda não" adia para o dia seguinte.
const aConfirmar = () => (S.incomes || []).filter(b => !isRec(b) && !b.rcb && b.ym && b.adiado !== hojeStr() && (() => { const [y, m] = b.ym.split('-').map(Number); return dueDate(b, y, m - 1) <= today; })());
const pessoas = () => (S.pessoas || []).filter(Boolean);
// De quem é: um nome da lista de pessoas; vazio = da casa (dos dois).
const quemDe = b => b.quem && pessoas().includes(b.quem) ? b.quem : '';
const QMC = ['#1971c2', '#c2255c', '#2b8a3e', '#d9480f'];
const corQuem = q => q ? QMC[Math.max(0, pessoas().indexOf(q)) % QMC.length] : '#5c677d';
// Aritmética de meses em 'AAAA-MM'.
const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const t = y * 12 + (m - 1) + n; return ymOf(Math.floor(t / 12), t % 12); };
const ymDiff = (a, b) => { const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number); return (yb * 12 + mb) - (ya * 12 + ma); };
const isParc = b => isRec(b) && b.parc > 0 && !!b.start;
const parcN = (b, ym) => ymDiff(b.start, ym) + 1;   // número da parcela no mês ym
const prevYm = (y, m) => m === 0 ? ymOf(y - 1, 11) : ymOf(y, m - 1);
const nomeMes = ym => { const [y, m] = ym.split('-').map(Number); return MES[m - 1] + ' de ' + y; };
const REC = '<svg class="rec" viewBox="0 0 24 24" aria-label="Repete todo mês"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>';
const pagoInfo = (b, ym) => (S.paid[ym] && S.paid[ym][b.id]) || null;
const isPaid = (b, ym) => !!pagoInfo(b, ym);
const meuNome = () => modo === 'nuvem' ? ((S.membros && uid && S.membros[uid]) || '') : (PREF.nome || '');
// Período do dia: muda a saudação e o topo (noite das 18h às 5h).
const periodo = () => { const h = new Date().getHours(); return h < 5 ? 'noite' : h < 12 ? 'dia' : h < 18 ? 'tarde' : 'noite'; };
function aplicarPeriodo() { const p = periodo(); document.documentElement.classList.toggle('noite', p === 'noite'); return p; }
function nomeDe(u) { if (!u) return ''; if (u === uid) return 'você'; return (S.membros && S.membros[u]) || ''; }
function status(b) {
  const ym = ymOf(vy, vm), p = pagoInfo(b, ym);
  if (p) { const n = typeof p === 'object' ? nomeDe(p.by) : ''; return ['ok', n ? 'Pago por ' + n : 'Pago']; }
  const d = Math.round((dueDate(b, vy, vm) - today) / 864e5);
  if (d < 0) return ['late', `Atrasada ${-d} dia${d === -1 ? '' : 's'}`];
  if (d === 0) return ['soon', 'Vence hoje'];
  if (d === 1) return ['soon', 'Vence amanhã'];
  if (d <= Math.max(3, +PREF.aviso)) return ['soon', `Em ${d} dias`];
  return ['', 'Dia ' + Math.min(b.day, dim(vy, vm))];
}

// ---------- desenho ----------
const row = b => {
  const p = isPaid(b, ymOf(vy, vm)); const [c, t] = status(b);
  return `<div class="it${p ? ' paid' : ''}" data-open="${esc(b.id)}" role="button" tabindex="0">${icon(b.cat)}<div><div class="nm">${esc(b.name)}${isParc(b) ? `<small class="pq0">${parcN(b, ymOf(vy, vm))}/${b.parc}</small>` : isRec(b) ? REC : ''}</div><span class="tag ${c}">${esc(t)}</span>${quemDe(b) ? `<span class="qm" style="color:${corQuem(quemDe(b))}">${esc(quemDe(b))}</span>` : ''}</div><div class="amt">${brl(b.amount)}${b.base != null ? '<small>só este mês</small>' : ''}</div><button class="ck" data-pay="${esc(b.id)}" aria-label="${p ? 'Desmarcar' : 'Marcar como paga'}: ${esc(b.name)}">${CK}</button></div>`;
};
const rowInc = b => `<div class="it inc" data-inc="${esc(b.id)}" role="button" tabindex="0"><span class="ic" style="color:#2b8a3e;background:light-dark(#dff5e3,#16321f)"><svg viewBox="0 0 24 24">${P.entrada}</svg></span><div><div class="nm">${esc(b.name)}${isRec(b) ? REC : ''}</div>${(() => { const r = recebida(b, vy, vm), d = Math.min(b.day, dim(vy, vm)), adi = adiantada(b, vy, vm), conf = !isRec(b) && !r && dueDate(b, vy, vm) <= today; return `<span class="tag ${r ? 'ok' : conf ? 'late' : 'soon'}">${r ? (adi ? 'Recebido antes' : isRec(b) ? 'Recebido' : 'Extra · recebido') : conf ? 'Recebeu?' : 'A receber · dia ' + d}</span>`; })()}${quemDe(b) ? `<span class="qm" style="color:${corQuem(quemDe(b))}">${esc(quemDe(b))}</span>` : ''}</div><div class="amt ${recebida(b, vy, vm) ? 'pos' : 'arec'}">+ ${brl(b.amount)}${b.base != null ? '<small>só este mês</small>' : ''}</div><button class="ck${recebida(b, vy, vm) ? ' on' : ''}" data-rcbq="${esc(b.id)}" aria-label="${recebida(b, vy, vm) ? 'Recebida' : 'Marcar como recebida'}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>`;
const sorted = () => doMes(vy, vm).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name));

// Anima o número do topo do valor antigo até o novo.
const grande = n => { const t = brl(n), i = t.lastIndexOf(','); return esc(t.slice(0, i)) + '<span>' + esc(t.slice(i)) + '</span>'; };
function contar(el, alvo) {
  const de = +el.dataset.v || 0; el.dataset.v = alvo;
  if (de === alvo || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.innerHTML = grande(alvo); return; }
  const t0 = performance.now(), dur = 600; cancelAnimationFrame(el._raf);
  const passo = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.innerHTML = grande(de + (alvo - de) * e); if (k < 1) el._raf = requestAnimationFrame(passo); };
  el._raf = requestAnimationFrame(passo);
}
// Reinicia as animações de entrada (sol/lua no topo e os itens da tela).
function animarEntrada(v) {
  const sec = $('v-' + v); if (!sec) return;
  sec.classList.remove('entra'); void sec.offsetWidth; sec.classList.add('entra');
  clearTimeout(sec._t); sec._t = setTimeout(() => sec.classList.remove('entra'), 1200);
}
// Primeiro mês com dados no app (para o gráfico e a busca não inventarem meses antigos).
function inicioApp() {
  let m = ymOf(today.getFullYear(), today.getMonth());
  for (const b of [...S.bills, ...(S.incomes || [])]) { const x = isRec(b) ? (b.from && (!b.start || b.from > b.start) ? b.from : b.start) : b.ym; if (x && x < m) m = x; }
  for (const k of Object.keys(S.paid || {})) if (ymOk(k) && k < m) m = k;
  return m;
}
let histSel = null;
function drawHist() {
  const fim = ymOf(vy, vm), ini = inicioApp(), meses = [];
  for (let i = 5; i >= 0; i--) { const ym = ymAdd(fim, -i); if (ym >= ini) meses.push(ym); }
  const dados = meses.map(ym => { const [y, m] = ym.split('-').map(Number); const bs = doMes(y, m - 1); return { ym, m: m - 1, e: somaRec(entMes(y, m - 1), y, m - 1), c: bs.reduce((a, b) => a + b.amount, 0), p: bs.filter(b => isPaid(b, ym)).reduce((a, b) => a + b.amount, 0) }; });
  $('histw').hidden = !dados.some(d => d.e || d.c);
  if ($('histw').hidden) return;
  if (!histSel || !meses.includes(histSel)) histSel = fim;
  const mx = Math.max(...dados.map(d => Math.max(d.e, d.c)), 1), sel = dados.find(d => d.ym === histSel);
  const curta = n => n >= 1000 ? (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : Math.round(n).toString();
  $('hist').innerHTML = `<div class="hlg"><span><i style="background:var(--g-ent)"></i>Entradas</span><span><i style="background:var(--g-con)"></i>Contas</span></div>
  <div class="hcols">${dados.map(d => `<button class="hcol${d.ym === histSel ? ' on' : ''}" data-hist="${d.ym}" aria-label="${nomeMes(d.ym)}: entradas ${brl(d.e)}, contas ${brl(d.c)}"><div class="hb"><i class="e" style="height:${d.e / mx * 100}%"></i><i class="c" style="height:${d.c / mx * 100}%"></i></div><span>${MES[d.m].slice(0, 3)}</span></button>`).join('')}</div>
  ${dados.length < 2 ? '<p class="sub hnota">O gráfico vai enchendo conforme os meses passam.</p>' : ''}
  <div class="hdet"><b>${nomeMes(sel.ym).replace(/^./, c => c.toUpperCase())}</b><div class="bt3"><div><span>Entradas</span><b class="pos">${brl(sel.e)}</b></div><div><span>Contas</span><b>${brl(sel.c)}</b></div><div><span>${sel.e - sel.c < 0 ? 'Falta' : 'Sobra'}</span><b class="${sel.e - sel.c < 0 ? 'neg' : 'sob'}">${brl(Math.abs(sel.e - sel.c))}</b></div></div>
  ${(() => { const i = dados.indexOf(sel), a = dados[i - 1]; if (!a || !a.c) return ''; const dif = sel.c - a.c; return `<p class="sub" style="margin:8px 0 0">${Math.abs(dif) < 0.5 ? 'Contas iguais a ' + MES[a.m] : `Contas ${dif > 0 ? 'subiram' : 'caíram'} ${brl(Math.abs(dif))} em relação a ${MES[a.m]}`}</p>`; })()}
  ${sel.ym !== fim ? `<button class="link" data-irmes="${sel.ym}">Abrir ${MES[sel.m]} ›</button>` : ''}</div>`;
}
// Busca: contas e entradas por nome, observação, categoria ou pessoa, com o histórico dos últimos meses.
const semAc = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function drawBusca() {
  const q = semAc($('busca').value.trim()); $('buscax').hidden = !q; $('bres').hidden = !q; $('vcw').hidden = !!q;
  if (!q) return;
  const ok = b => [b.name, b.note, b.cat, b.quem, b.cat ? '' : 'entrada'].some(x => semAc(x).includes(q));
  const ini = inicioApp(), fim = ymOf(vy, vm);
  const hist = (b, conta) => { const r = []; for (let i = 5; i >= 0; i--) { const ym = ymAdd(fim, -i); if (ym < ini || !visivel(b, ym)) continue; const v = temVal(b, ym) ? b.vals[ym] : b.amount, pg = conta && isPaid(b, ym); r.push(`<span class="hc${pg ? ' p' : ''}">${MES[+ym.slice(5) - 1].slice(0, 3)} ${brl(v)}${conta ? (pg ? ' ✓' : '') : ''}</span>`); } return r.join(''); };
  const card = (b, conta) => `<div class="it br" ${conta ? `data-open="${esc(b.id)}"` : `data-inc="${esc(b.id)}"`} role="button" tabindex="0">${conta ? icon(b.cat) : `<span class="ic" style="color:#2b8a3e;background:light-dark(#dff5e3,#16321f)"><svg viewBox="0 0 24 24">${P.entrada}</svg></span>`}<div><div class="nm">${esc(b.name)}</div><span class="sub">${conta ? '' : 'Entrada · '}${esc(repTxt(b))}${quemDe(b) ? ' · ' + esc(quemDe(b)) : ''}</span></div><div class="amt${conta ? '' : ' pos'}">${conta ? '' : '+ '}${brl(b.amount)}</div><div class="hcs">${hist(b, conta) || '<span class="sub">Não aparece nos últimos meses</span>'}</div></div>`;
  const bs = S.bills.filter(ok), es = (S.incomes || []).filter(ok);
  $('bres').innerHTML = bs.length + es.length ? `<p class="sub" style="margin:4px 4px 10px">${bs.length + es.length} resultado${bs.length + es.length > 1 ? 's' : ''} · valores dos últimos meses, ✓ = pago</p><div class="list">${[...bs.map(b => card(b, true)), ...es.map(b => card(b, false))].join('')}</div>` : '<div class="empty">Nada encontrado.</div>';
}
$('busca').addEventListener('input', drawBusca);
$('buscax').onclick = () => { $('busca').value = ''; drawBusca(); $('busca').focus(); };
// Seletor de mês (tocando no nome do mês).
// Folha de uma categoria: contas do mês dessa categoria, quanto foi pago e comparação com o mês anterior.
function openCat(k) {
  const ym = ymOf(vy, vm), todas = sorted(), bs = todas.filter(b => (CATS[b.cat] ? b.cat : 'Outros') === k);
  const tot = bs.reduce((a, b) => a + b.amount, 0), pg = bs.filter(b => isPaid(b, ym)).reduce((a, b) => a + b.amount, 0), totM = todas.reduce((a, b) => a + b.amount, 0);
  const pym = prevYm(vy, vm), [py, pm] = pym.split('-').map(Number), ant = pym >= inicioApp() ? doMes(py, pm - 1).filter(b => (CATS[b.cat] ? b.cat : 'Outros') === k).reduce((a, b) => a + b.amount, 0) : null;
  const dif = ant === null ? null : tot - ant;
  $('det').innerHTML = `<div class="grab"></div><button class="link volta" data-volcat>‹ Todas as categorias</button>
  <div class="dh">${icon(k)}<div><div class="nm" style="font-size:18px">${esc(k)}</div><span class="sub">${MES[vm][0].toUpperCase() + MES[vm].slice(1)} de ${vy} · ${totM ? Math.round(tot / totM * 100) : 0}% das contas</span></div></div>
  <div class="bt3" style="margin-top:14px"><div><span>Total</span><b>${brl(tot)}</b></div><div><span>Pago</span><b class="pos">${brl(pg)}</b></div><div><span>Falta pagar</span><b class="${tot - pg > 0 ? 'neg' : 'sob'}">${brl(tot - pg)}</b></div></div>
  ${dif === null ? '' : `<p class="sub" style="margin:10px 4px 0">${Math.abs(dif) < 0.5 ? `Igual a ${MES[pm - 1]}` : `${dif > 0 ? 'Subiu' : 'Caiu'} ${brl(Math.abs(dif))} em relação a ${MES[pm - 1]} (${brl(ant)})`}</p>`}
  <h2>Contas <small class="sub">${bs.length} conta${bs.length === 1 ? '' : 's'}</small></h2>
  <div class="list">${bs.length ? bs.map(row).join('') : '<div class="empty">Nenhuma conta desta categoria neste mês.</div>'}</div>
  <button class="bt s" data-act="fechar" style="margin-top:16px">Fechar</button>`;
  $('det').dataset.modo = 'cat'; $('det').dataset.cat = k; $('ovd').classList.add('on'); $('det').scrollTop = 0;
}
const RST = { bal: 'Balanço do mês', cat: 'Para onde vai o dinheiro', hist: 'Gráfico dos últimos meses' };
function openResumo(k) {
  const corpo = k === 'bal' ? `<div class="bal">${$('bal').innerHTML}</div><p class="sub" style="margin:10px 4px 0">Toque numa pessoa para ver as contas dela.</p>` : k === 'cat' ? `<div class="cats">${$('catb').innerHTML}</div><p class="sub" style="margin:10px 4px 0">Toque numa categoria para ver as contas dela.</p>` : `<div class="hist">${$('hist').innerHTML}</div>`;
  $('det').innerHTML = `<div class="grab"></div><h1 style="font-size:22px;margin:0 0 4px">${RST[k]}</h1><p class="sub" style="margin:0 0 14px">${MES[vm][0].toUpperCase() + MES[vm].slice(1)} de ${vy}</p>${corpo}<button class="bt s" data-act="fechar" style="margin-top:16px">Fechar</button>`;
  $('det').dataset.modo = 'resumo'; $('det').dataset.rs = k; $('ovd').classList.add('on');
}
// Menu do +: escolher o que adicionar.
const ADD = [['conta', 'Conta', 'aluguel, luz, cartão…', 'c', '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'],
  ['entrada', 'Entrada', 'salário, extra…', 'e', '<path d="M12 19V5M6 11l6-6 6 6"/>'],
  ['compra', 'Compra', 'algo que ainda vai comprar', 'p', '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>']];
function openAdd() {
  $('det').innerHTML = `<div class="grab"></div><h1 class="mt">Adicionar</h1>${ADD.map(([k, t, d, c, svg]) => `<button class="mi" data-addk="${k}"><span class="mic ${c}"><svg viewBox="0 0 24 24">${svg}</svg></span><span><b>${t}</b><small>${d}</small></span><svg class="mch" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`).join('')}`;
  $('det').dataset.modo = 'add'; $('ovd').classList.add('on');
}
let pickY = vy;
function openMes() {
  const ini = inicioApp(), hoje = ymOf(today.getFullYear(), today.getMonth());
  $('det').innerHTML = `<div class="grab"></div><div class="pmh"><button data-py="-1" aria-label="Ano anterior">‹</button><b>${pickY}</b><button data-py="1" aria-label="Próximo ano">›</button></div>
  <div class="pmg">${MES.map((n, i) => { const ym = ymOf(pickY, i); return `<button data-pm="${i}" class="${ym === hoje ? 'hj0' : ''}${ym < ini ? ' vz' : ''}" aria-pressed="${pickY === vy && i === vm}">${n.slice(0, 3)}</button>`; }).join('')}</div>
  ${ymOf(vy, vm) !== hoje ? '<button class="bt s" data-pm="hoje" style="margin-top:14px">Voltar para o mês atual</button>' : ''}`;
  $('det').dataset.modo = 'mes'; $('ovd').classList.add('on');
}
// ---------- compras futuras (não entram no balanço) ----------
const ORD = { urg: 0, logo: 1, dia: 2 };
const dataBR = d => { const [y, m, dd] = d.split('-').map(Number); return dd + ' de ' + MES[m - 1].slice(0, 3); };
const rowCompra = c => `<div class="it cp${c.done ? ' paid' : ''}" data-compra="${esc(c.id)}" role="button" tabindex="0"><span class="ic" style="color:${c.prio === 'urg' ? '#c92a2a' : c.prio === 'logo' ? '#b35c00' : '#5c6678'};background:${c.prio === 'urg' ? 'light-dark(#ffe3e3,#3b1d22)' : c.prio === 'logo' ? 'light-dark(#fff0db,#3a2a14)' : 'light-dark(#eef1f5,#232c3d)'}"><svg viewBox="0 0 24 24">${P.sacola}</svg></span><div><div class="nm">${esc(c.name)}</div>${c.done ? `<span class="tag ok">Comprado em ${dataBR(c.done)}</span>` : `<span class="tag ${PRIO[c.prio][1]}">${PRIO[c.prio][0]}</span>`}${quemDe(c) ? `<span class="qm" style="color:${corQuem(quemDe(c))}">${esc(quemDe(c))}</span>` : ''}${c.note ? `<div class="cnote">${esc(c.note)}</div>` : ''}</div><div class="amt">${c.amount ? brl(c.amount) : '<span class="sub">sem valor</span>'}</div><button class="ck" data-comprei="${esc(c.id)}" aria-label="${c.done ? 'Desmarcar' : 'Marcar como comprado'}: ${esc(c.name)}">${CK}</button></div>`;
function renderCompras() {
  const cs = S.compras || [], ab = cs.filter(c => !c.done).sort((a, b) => ORD[a.prio] - ORD[b.prio] || a.criado.localeCompare(b.criado)), fe = cs.filter(c => c.done).sort((a, b) => b.done.localeCompare(a.done));
  const tot = ab.reduce((a, c) => a + c.amount, 0), sv = ab.filter(c => !c.amount).length;
  $('ctop').innerHTML = `<div><span>Falta comprar</span><b>${brl(tot)}</b><small>${ab.length} ite${ab.length === 1 ? 'm' : 'ns'}${sv ? ` · ${sv} sem valor` : ''}</small></div><p>Lista de lembretes. Não entra no balanço do mês.</p>`;
  $('cl').innerHTML = ab.length ? ab.map(rowCompra).join('') : '<div class="empty">Nada para comprar por enquanto.<br>Toque no + para anotar uma compra.</div>';
  $('cdt').hidden = !fe.length; $('cd').hidden = !fe.length || !PREF.verCd;
  $('cdbtn').innerHTML = `Já comprados <small>${fe.length}</small><span class="chev">${PREF.verCd ? '▴' : '▾'}</span>`;
  $('cd').innerHTML = fe.map(rowCompra).join('');
}
let cPrio = 'logo', cQuem = '';
function openCompra(id) {
  const c = id ? (S.compras || []).find(x => x.id === id) : null; cPrio = c ? c.prio : 'logo'; cQuem = c ? quemDe(c) : '';
  $('det').innerHTML = `<div class="grab"></div><h1 style="font-size:22px">${c ? 'Editar compra' : 'Nova compra'}</h1>
  <label for="c-nome">O que comprar</label><input id="c-nome" placeholder="Ex.: Pneu da moto, Geladeira" autocomplete="off" value="${c ? esc(c.name) : ''}">
  <label for="c-val">Valor estimado (opcional)</label><input id="c-val" inputmode="decimal" placeholder="R$ 0,00" autocomplete="off" value="${c && c.amount ? c.amount.toFixed(2).replace('.', ',') : ''}">
  <span class="lbl">Prioridade</span><div class="seg" id="c-prio" style="margin:6px 0 0">${Object.entries(PRIO).map(([k, [t]]) => `<button type="button" data-cprio="${k}" aria-pressed="${k === cPrio}">${t}</button>`).join('')}</div>
  ${pessoas().length ? `<span class="lbl">Para quem</span><div class="opts" id="c-quem" style="margin-top:6px">${[...pessoas(), ''].map(q => `<button type="button" data-cquem="${esc(q)}" aria-pressed="${q === cQuem}">${q ? esc(q) : 'Da casa'}</button>`).join('')}</div>` : ''}
  <label for="c-obs">Observação</label><input id="c-obs" placeholder="Onde comprar, modelo, link…" autocomplete="off" value="${c ? esc(c.note) : ''}">
  <button class="bt p" data-act="csave" style="margin-top:18px">Salvar</button>
  ${c ? `<button class="bt s" data-act="cdone">${c.done ? 'Voltar para a lista' : 'Marcar como comprado'}</button><button class="bt d" data-act="cdel">Excluir</button>` : '<button class="bt s" data-act="fechar">Cancelar</button>'}`;
  $('det').dataset.modo = 'compra'; $('det').dataset.id = id || ''; $('ovd').classList.add('on');
  if (!c) setTimeout(() => $('c-nome').focus(), 250);
}
function toggleCompra(id) {
  const prev = snap(), c = S.compras.find(x => x.id === id); if (!c) return;
  S.compras = S.compras.map(x => { if (x.id !== id) return x; const n = { ...x }; if (n.done) delete n.done; else n.done = hojeStr(); return n; });
  render(); gravar({ compras: S.compras }); toast(c.done ? `“${c.name}” voltou para a lista` : `“${c.name}”: comprado ✓`, prev);
}
const LIM = 6;   // quantos cartões de "Próximas contas" aparecem antes de "Ver mais"
// Folha com as contas e entradas de uma pessoa no mês (tocando no balanço).
function openPessoa(q) {
  const ym = ymOf(vy, vm), bs = sorted().filter(b => quemDe(b) === q), es = entMes(vy, vm).filter(b => quemDe(b) === q);
  const tb = bs.reduce((a, b) => a + b.amount, 0), te = somaRec(es, vy, vm), fp = bs.filter(b => !isPaid(b, ym)).reduce((a, b) => a + b.amount, 0);
  $('det').innerHTML = `<div class="grab"></div><div class="dh"><span class="ic" style="background:${corQuem(q)};color:#fff;font-weight:700;font-size:20px">${q ? esc(q.charAt(0).toUpperCase()) : '⌂'}</span><div><div class="nm" style="font-size:18px">${q ? esc(q) : 'Da casa (dos dois)'}</div><span class="sub">${MES[vm][0].toUpperCase() + MES[vm].slice(1)} de ${vy}</span></div></div>
  <div class="bt3" style="margin-top:14px"><div><span>Entradas</span><b class="pos">${brl(te)}</b></div><div><span>Contas</span><b>${brl(tb)}</b></div><div><span>${te - tb < 0 ? 'Falta' : 'Sobra'}</span><b class="${te - tb < 0 ? 'neg' : 'sob'}">${brl(Math.abs(te - tb))}</b></div></div>
  ${es.length ? `<h2>Entradas</h2><div class="list">${es.map(rowInc).join('')}</div>` : ''}
  <h2>Contas <small class="sub">${fp ? 'falta pagar ' + brl(fp) : bs.length ? 'tudo pago' : ''}</small></h2>
  <div class="list">${bs.length ? bs.map(row).join('') : '<div class="empty">Nenhuma conta neste mês.</div>'}</div>
  <button class="bt s" data-act="fechar" style="margin-top:16px">Fechar</button>`;
  $('det').dataset.pessoa = q; $('det').dataset.modo = 'pessoa'; $('ovd').classList.add('on');
}
function render() {
  const ym = ymOf(vy, vm), bills = sorted();
  $('mes').textContent = MES[vm].slice(0, 3) + ' ' + vy;
  let tot = 0, pago = 0; const late = [];
  for (const b of bills) { tot += b.amount; if (isPaid(b, ym)) pago += b.amount; else if (dueDate(b, vy, vm) < today) late.push(b); }
  const pct = tot ? Math.round(pago / tot * 100) : 0;
  const open = bills.filter(b => !isPaid(b, ym)), paidL = bills.filter(b => isPaid(b, ym));
  aplicarPeriodo();
  const nomeM = MES[vm][0].toUpperCase() + MES[vm].slice(1);
  $('hmes').innerHTML = `${nomeM}${vy !== today.getFullYear() ? ' ' + vy : ''} <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>`;
  $('av0').textContent = (meuNome() || (auth && auth.currentUser && auth.currentUser.email) || '?').charAt(0).toUpperCase();
  contar($('pend'), tot - pago); $('barra').style.width = pct + '%';
  const no = open.length;
  $('frase').textContent = !bills.length ? 'Nenhuma conta neste mês' : !no ? 'Tudo pago!' : `${pct}% pago · falta${no > 1 ? 'm' : ''} ${no} conta${no > 1 ? 's' : ''}`;
  $('sample').hidden = !S.sample;
  // Balanço do mês: entradas − contas, no total e por pessoa.
  const ents = entMes(vy, vm), totE = somaRec(ents, vy, vm), aRec = ents.reduce((a, b) => a + b.amount, 0) - totE, sobra = totE - tot;
  if (!ents.length) $('bal').innerHTML = bills.length ? `<button class="bal0" data-novaent><span>Cadastre as entradas do mês (salários e extras) para ver quanto sobra</span><b>+ Entrada</b></button>` : '';
  else {
    const grupos = [...pessoas(), ''].map(q => { const e = somaRec(ents.filter(b => quemDe(b) === q), vy, vm), c = bills.filter(b => quemDe(b) === q).reduce((a, b) => a + b.amount, 0); return { q, e, c }; }).filter(g => g.e || g.c);
    const porPessoa = pessoas().length && grupos.length > 1 ? `<div class="bp">${grupos.map(g => `<button data-pessoa="${esc(g.q)}" aria-label="Ver contas de ${g.q ? esc(g.q) : 'da casa'}"><span class="dot" style="background:${corQuem(g.q)}"></span><b>${g.q ? esc(g.q) : 'Da casa'}</b><small>${g.e ? 'recebeu ' + brl(g.e) + ' · ' : ''}contas ${brl(g.c)}</small><em class="${g.e - g.c < 0 ? 'neg' : ''}">${g.e - g.c < 0 ? '− ' : ''}${brl(Math.abs(g.e - g.c))}</em><i class="chev">›</i></button>`).join('')}</div>` : '';
    $('bal').innerHTML = `<div class="bt3"><div><span>Entradas</span><b class="pos">${brl(totE)}</b></div><div><span>Contas</span><b>${brl(tot)}</b></div><div><span>${sobra < 0 ? 'Falta' : 'Sobra'}</span><b class="${sobra < 0 ? 'neg' : 'sob'}">${brl(Math.abs(sobra))}</b></div></div>${aRec > 0.004 ? `<p class="arecl">Ainda a receber: <b>${brl(aRec)}</b>. Quando tudo cair, ${sobra + aRec < 0 ? 'faltam' : 'sobram'} <b>${brl(Math.abs(sobra + aRec))}</b>.</p>` : ''}${porPessoa}`;
  }
  // Blocos ao lado: "Sobra" (balanço) e "Hoje" (atrasadas, vence hoje/amanhã, próxima ou tudo pago).
  const atual = vy === today.getFullYear() && vm === today.getMonth();
  const dd = b => Math.round((dueDate(b, vy, vm) - today) / 864e5);
  const quando = b => { if (!atual) return ['', 'dia ' + Math.min(b.day, dim(vy, vm))]; const d = dd(b); if (d < 0) return ['lt', `atrasada ${-d} dia${d === -1 ? '' : 's'}`]; if (d === 0) return ['', 'vence hoje']; if (d === 1) return ['', 'amanhã']; if (d <= 7) return ['', `em ${d} dias`]; return ['', 'dia ' + Math.min(b.day, dim(vy, vm))]; };
  const brl0 = n => brl(n).replace(/,\d\d$/, '');
  const tsob = $('tsob'), thj = $('thj');
  for (const el of [tsob, thj]) for (const k of ['rs', 'novaent', 'ir', 'open', 'novaconta']) delete el.dataset[k];
  if (ents.length) {
    const fim = sobra + aRec;
    tsob.className = 'tile ' + (fim < 0 ? 'neg' : 'sob'); tsob.dataset.rs = 'bal';
    tsob.innerHTML = sobra >= 0 ? `<div class="hl">Sobra</div><div class="mid">${brl0(sobra)}</div><div class="ts">${aRec > 0.004 ? 'a receber ' + brl0(aRec) : 'no mês'} ›</div>`
      : `<div class="hl">${fim < 0 ? 'Vai faltar' : 'Vai sobrar'}</div><div class="mid">${brl0(Math.abs(fim))}</div><div class="ts">${aRec > 0.004 ? 'quando cair ' + brl0(aRec) : 'no mês'} ›</div>`;
  } else { tsob.className = 'tile sob'; tsob.dataset.novaent = ''; tsob.innerHTML = '<div class="hl">Entradas</div><div class="mid">Cadastrar</div><div class="ts">para ver a sobra ›</div>'; }
  const hojeL = atual ? open.filter(b => dd(b) === 0) : [], amanha = atual ? open.filter(b => dd(b) === 1) : [];
  let destId = null;
  if (late.length) {
    thj.className = 'tile atr'; thj.dataset.ir = 'atr';
    thj.innerHTML = `<div class="hl"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg> Atrasada${late.length > 1 ? 's' : ''}</div><div class="mid">${late.length} conta${late.length > 1 ? 's' : ''}</div><div class="ts">${brl(late.reduce((a, b) => a + b.amount, 0))} ›</div>`;
  } else if (hojeL.length || amanha.length) {
    const l = hojeL.length ? hojeL : amanha, b = l[0]; destId = b.id; thj.className = 'tile hj'; thj.dataset.open = b.id;
    thj.innerHTML = `<div class="hl">${hojeL.length ? 'Vence hoje' : 'Vence amanhã'}${l.length > 1 ? ` · +${l.length - 1}` : ''}</div><div class="mid">${esc(b.name)}</div><div class="row"><span class="ts">${brl(b.amount)}</span><button class="tck" data-pay="${esc(b.id)}" aria-label="Marcar como paga: ${esc(b.name)}">${CK}</button></div>`;
  } else if (no && atual) {
    const b = open[0]; destId = b.id; thj.className = 'tile prox'; thj.dataset.open = b.id;
    thj.innerHTML = `<div class="hl">Próxima</div><div class="mid">${esc(b.name)}</div><div class="ts">${quando(b)[1]} · ${brl0(b.amount)}</div>`;
  } else if (no) {
    thj.className = 'tile prox'; thj.dataset.ir = 'apagar';
    thj.innerHTML = `<div class="hl">Falta pagar</div><div class="mid">${no} conta${no > 1 ? 's' : ''}</div><div class="ts">${brl(tot - pago)} ›</div>`;
  } else if (bills.length) { thj.className = 'tile ok'; thj.innerHTML = `<div class="hl">${nomeM}</div><div class="mid">Tudo pago</div><div class="ts">nada pendente</div>`; }
  else { thj.className = 'tile prox'; thj.dataset.novaconta = ''; thj.innerHTML = '<div class="hl">Comece aqui</div><div class="mid">Nova conta</div><div class="ts">toque para adicionar ›</div>'; }
  // Próximas: as 3 seguintes que faltam pagar, com a data em destaque.
  const prox = open.filter(b => b.id !== destId && !late.includes(b)).slice(0, 3);
  const mesC = MES[vm].slice(0, 3).toUpperCase();
  $('upt').hidden = !prox.length; $('up').hidden = !prox.length && bills.length > 0;
  $('up').innerHTML = !bills.length ? '<div class="empty">Nenhuma conta ainda.<br>Toque no + para adicionar.</div>'
    : prox.map(b => { const [c, t] = quando(b); return `<div class="it ip" data-open="${esc(b.id)}" role="button" tabindex="0"><span class="dt"><b>${String(Math.min(b.day, dim(vy, vm))).padStart(2, '0')}</b><small>${mesC}</small></span><div><div class="nm">${esc(b.name)}</div><span class="sub2 ${c}">${esc(t)}${quemDe(b) ? ' · ' + esc(quemDe(b)) : ''}</span></div><div class="amt">${brl(b.amount)}</div></div>`; }).join('');
  drawHist(); drawBusca(); renderCompras();
  const cm = {}; for (const b of bills) cm[b.cat] = (cm[b.cat] || 0) + b.amount;
  const cs = Object.entries(cm).sort((a, b) => b[1] - a[1]);
  // Páginas do bloco grande (deslizar para o lado): entradas, categorias e gráfico.
  const pe = $('pg-ent'), recPct = totE + aRec ? Math.round(totE / (totE + aRec) * 100) : 0;
  delete pe.dataset.ir; delete pe.dataset.novaent;
  if (ents.length) { pe.dataset.ir = 'entradas'; pe.innerHTML = `<div class="hl">Entradas do mês <span class="chv">›</span></div><div class="big">${grande(totE)}</div><div class="bar"><i class="g" style="width:${recPct}%"></i></div><div class="hs">${aRec > 0.004 ? 'a receber ' + brl(aRec) : 'tudo recebido'}</div>`; }
  else { pe.dataset.novaent = ''; pe.innerHTML = `<div class="hl">Entradas do mês</div><div class="big">${grande(0)}</div><div class="hs">Toque para cadastrar salários e extras</div>`; }
  $('pg-cat').innerHTML = cs.length ? `<div class="hl">Para onde vai o dinheiro <span class="chv">›</span></div><div class="mid2">${esc(cs[0][0])} <span>${Math.round(cs[0][1] / tot * 100)}%</span></div><div class="stk2">${cs.map(([k, v]) => `<i style="flex:${v};background:${forte(k)}"></i>`).join('')}</div><div class="lg2">${cs.slice(0, 3).map(([k, v]) => `<span><i style="background:${forte(k)}"></i>${esc(k)} ${Math.round(v / tot * 100)}%</span>`).join('')}</div>` : '<div class="hl">Para onde vai o dinheiro</div><div class="hs" style="margin-top:auto">Sem contas neste mês.</div>';
  {
    const fim = ymOf(vy, vm), ini = inicioApp(), ms = [];
    for (let i = 5; i >= 0; i--) { const k = ymAdd(fim, -i); if (k >= ini) { const [y, m] = k.split('-').map(Number); ms.push([k, m - 1, doMes(y, m - 1).reduce((a, b) => a + b.amount, 0)]); } }
    const mx = Math.max(...ms.map(x => x[2]), 1), ant = ms.length > 1 ? ms[ms.length - 2] : null, dif = ant ? tot - ant[2] : 0;
    $('pg-hist').innerHTML = `<div class="hl">Últimos meses <span class="chv">›</span></div><div class="graf">${ms.map(([k, m, v]) => `<div><i style="height:${Math.max(4, v / mx * 100)}%"${k === fim ? ' class="on"' : ''}></i><small>${MES[m].slice(0, 3)}</small></div>`).join('')}</div><div class="hs">${!ant || !ant[2] ? 'vai enchendo mês a mês' : Math.abs(dif) < 0.5 ? 'contas iguais a ' + MES[ant[1]] : `contas ${dif > 0 ? '+' : '−'} ${brl(Math.abs(dif))} desde ${MES[ant[1]]}`}</div>`;
  }
  $('stk').innerHTML = cs.map(([k, v]) => `<i data-catf="${esc(k)}" style="flex:${v};background:${cat(k)[1]}"></i>`).join('') || '<i style="flex:1;background:var(--line)"></i>';
  $('lg').innerHTML = cs.map(([k, v]) => `<button data-catf="${esc(k)}" aria-label="Ver contas de ${esc(k)}"><i style="background:${cat(k)[1]}"></i><span>${esc(k)}</span><em>${Math.round(v / tot * 100)}%</em><b>${brl(v)}</b><u>›</u></button>`).join('') || '<div class="sub">Sem dados.</div>';
  $('ent').innerHTML = ents.length ? ents.map(rowInc).join('') : '<div class="empty">Nenhuma entrada neste mês.<br>Toque no + para adicionar salário ou renda extra.</div>';
  $('entot').innerHTML = ents.length ? `Recebido em ${MES[vm]}: <b>${brl(totE)}</b>${aRec > 0.004 ? ` · a receber: <b>${brl(aRec)}</b>` : ''}` : '';
  // "Recebeu?": entradas pontuais cuja data chegou (de qualquer mês).
  $('rcb').innerHTML = aConfirmar().map(b => { const [y, m] = b.ym.split('-').map(Number), dt = dueDate(b, y, m - 1), hj = +dt === +today; return `<div class="al"><span class="ald"></span><div class="q"><b>Recebeu ${esc(b.name)}?</b><small>${brl(b.amount)} · ${hj ? 'previsto para hoje' : 'previsto para ' + dt.getDate() + ' de ' + MES[dt.getMonth()].slice(0, 3)}${quemDe(b) ? ' · ' + esc(quemDe(b)) : ''}</small></div><button class="sim" data-rcbsim="${esc(b.id)}">Sim</button><button class="nao" data-rcbnao="${esc(b.id)}">Não</button></div>`; }).join('');
  for (const x of document.querySelectorAll('[data-tc]')) x.setAttribute('aria-pressed', x.dataset.tc === tipoC);
  $('vc-entradas').hidden = tipoC !== 'entradas'; $('vc-contas').hidden = tipoC !== 'contas'; $('vc-cal').hidden = tipoC !== 'calendario';
  if (document.activeElement !== $('f-pessoas')) $('f-pessoas').value = pessoas().join(', ');
  const nAp = open.length, nAt = late.length;
  $('tri').innerHTML = [['apagar', nAp, 'falta pagar'], ['pagas', paidL.length, paidL.length === 1 ? 'paga' : 'pagas'], ['atr', nAt, nAt === 1 ? 'atrasada' : 'atrasadas']].map(([k, n, t]) => `<button data-f="${k}" aria-pressed="${filt === k}" class="${k === 'atr' && n ? 'red' : ''}"><b>${n}</b><span>${t}</span></button>`).join('');
  const fl = bills.filter(b => filt === 'todas' || (filt === 'atr' ? late.includes(b) : (filt === 'pagas') === isPaid(b, ym)));
  $('all').innerHTML = fl.length ? fl.map(row).join('') : `<div class="empty">${filt === 'atr' ? 'Nenhuma conta atrasada.' : filt === 'pagas' ? 'Nenhuma conta paga ainda.' : filt === 'apagar' ? 'Tudo pago neste mês.' : 'Nada por aqui.'}</div>`;
  const first = new Date(vy, vm, 1).getDay(), n = dim(vy, vm);
  let h = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<div class="h">${x}</div>`).join('');
  for (let i = 0; i < first; i++) h += '<div class="dy e"></div>';
  for (let d = 1; d <= n; d++) {
    const on = bills.filter(b => Math.min(b.day, n) === d), en = ents.filter(b => Math.min(b.day, n) === d);
    const td = vy === today.getFullYear() && vm === today.getMonth() && d === today.getDate();
    h += `<button class="dy${td ? ' td' : ''}${selDay === d ? ' sel' : ''}" data-day="${d}" aria-label="Dia ${d}${on.length ? ', ' + on.length + ' conta(s)' : ''}${en.length ? ', ' + en.length + ' entrada(s)' : ''}">${d}<span class="ds">${on.slice(0, en.length ? 2 : 3).map(b => `<i class="${isPaid(b, ym) ? 'p' : ''}"></i>`).join('')}${en.length ? `<i class="e${en.every(b => recebida(b, vy, vm)) ? ' r' : ''}"></i>` : ''}</span></button>`;
  }
  $('cal').innerHTML = h;
  const dl = selDay ? bills.filter(b => Math.min(b.day, n) === selDay) : bills, de = selDay ? ents.filter(b => Math.min(b.day, n) === selDay) : ents;
  $('dayt').textContent = selDay ? `Dia ${selDay} de ${MES[vm]}` : 'Todas neste mês';
  $('dayl').innerHTML = (dl.length || de.length) ? dl.map(row).join('') + (de.length ? `<div class="lsub">Entradas previstas</div>` + de.map(rowInc).join('') : '') : '<div class="empty">Nada neste dia.</div>';
  $('opts').innerHTML = [[0, 'No dia'], [1, '1 dia antes'], [2, '2 dias'], [3, '3 dias'], [5, '5 dias'], [7, '1 semana']].map(([v, t]) => `<button data-av="${v}" aria-pressed="${+PREF.aviso === v}">${t}</button>`).join('');
  const gb = S.bills.filter(aindaVale);
  $('gl').innerHTML = gb.length ? gb.map(b => `<a href="${esc(gcal(b))}" target="_blank" rel="noopener">${esc(b.name)}<span>+ Adicionar</span></a>`).join('') : '<div class="sub">Cadastre contas primeiro.</div>';
  // ajustes
  if (location.hash === '#ajustes') drawPush();
  $('nosync').hidden = modo === 'nuvem'; $('sair').hidden = modo !== 'nuvem';
  if (modo === 'local') {
    $('who').textContent = PREF.nome || 'Este aparelho'; $('whoe').textContent = 'Modo local'; $('av').textContent = (PREF.nome || '?').charAt(0).toUpperCase();
    if (document.activeElement !== $('f-meunome')) $('f-meunome').value = PREF.nome || '';
  }
  if (modo === 'nuvem' && auth && auth.currentUser) {
    const meu = (S.membros && S.membros[uid]) || '';
    $('who').textContent = meu || 'Sem nome'; $('whoe').textContent = auth.currentUser.email || '';
    $('av').textContent = (meu || auth.currentUser.email || '?').charAt(0).toUpperCase();
    if (document.activeElement !== $('f-meunome')) $('f-meunome').value = meu;
  }
}

// ---------- abas ----------
const TABS = [
  ['inicio', 'Início', '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'],
  ['contas', 'Contas', '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'],
  ['compras', 'Compras', '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>'],
  ['ajustes', 'Ajustes', '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>']];
const TT = { inicio: 'Resumo', contas: 'Contas', compras: 'Compras', ajustes: 'Ajustes' };
function route() {
  if (location.hash === '#calendario') { tipoC = 'calendario'; history.replaceState(null, '', '#contas'); render(); }
  const h = location.hash.slice(1), v = TABS.some(t => t[0] === h) ? h : 'inicio';
  for (const [t] of TABS) $('v-' + t).hidden = t !== v;
  $('vt').textContent = TT[v]; $('add').hidden = v === 'ajustes'; document.querySelector('.hd').hidden = v === 'inicio'; document.querySelector('.hd .mon').style.display = v === 'compras' || v === 'ajustes' ? 'none' : '';
  const ab = TABS.map(([k, l, s]) => `<a href="#${k}"${k === v ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24">${s}</svg>${l}</a>`);
  ab.splice(2, 0, '<span aria-hidden="true"></span>'); $('tabs').innerHTML = ab.join('');
  if (v === 'ajustes') { drawPush(); drawTrava(); }
  animarEntrada(v);
  scrollTo(0, 0);
}
addEventListener('hashchange', route);
$('car').addEventListener('scroll', () => { const c = $('car'), n = Math.round(c.scrollLeft / Math.max(1, c.clientWidth)); [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i === n)); }, { passive: true });

// ---------- calendário (iPhone .ics e Google Agenda) ----------
const ymd = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
function nextDue(b) { if (!isRec(b)) { const [yy, mm] = b.ym.split('-').map(Number); return dueDate(b, yy, mm - 1); } let y = today.getFullYear(), m = today.getMonth(), d = dueDate(b, y, m); if (d < today) { m++; if (m > 11) { m = 0; y++; } d = dueDate(b, y, m); } return d; }
function rrule(b) { if (b.day <= 28) return 'FREQ=MONTHLY;BYMONTHDAY=' + b.day; const l = []; for (let i = 28; i <= b.day; i++) l.push(i); return 'FREQ=MONTHLY;BYMONTHDAY=' + l.join(',') + ';BYSETPOS=-1'; }
const ttl = b => `Vencimento: ${b.name} (${brl(b.amount)})`;
const desc = b => `Valor: ${brl(b.amount)}\nCategoria: ${b.cat}${b.note ? '\n' + b.note : ''}`;
// RRULE com UNTIL quando a conta recorrente tem mês final.
function rruleFull(b) { if (!b.end) return rrule(b); const [y, m] = b.end.split('-').map(Number); return rrule(b) + ';UNTIL=' + y + pad(m) + pad(dim(y, m - 1)); }
const aindaVale = b => isRec(b) ? (!b.end || b.end >= ymOf(today.getFullYear(), today.getMonth())) : nextDue(b) >= today;
function gcal(b) {
  const d = nextDue(b), e = new Date(d); e.setDate(e.getDate() + 1);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ttl(b)) + '&dates=' + ymd(d) + '/' + ymd(e) + (isRec(b) ? '&recur=' + encodeURIComponent('RRULE:' + rruleFull(b)) : '') + '&details=' + encodeURIComponent(desc(b));
}
const ie = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/i.test(navigator.userAgent);
function baixarIcs(lista, nome) {
  const blob = new Blob([ics(lista)], { type: 'text/calendar' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function ics(lista = S.bills.filter(aindaVale)) {
  const n = +PREF.aviso, st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), tr = n === 0 ? 'PT9H' : `-P${n - 1}DT15H`;
  const al = (t, d) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie(d), 'TRIGGER:' + t, 'END:VALARM'];
  const ev = lista.map(b => {
    const d = nextDue(b), e = new Date(d); e.setDate(e.getDate() + 1);
    return ['BEGIN:VEVENT', 'UID:conta-' + b.id + '@contas-do-mes', 'DTSTAMP:' + st, 'DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(e), ...(isRec(b) ? ['RRULE:' + rruleFull(b)] : []), 'SUMMARY:' + ie(ttl(b)), 'DESCRIPTION:' + ie(desc(b)), 'TRANSP:TRANSPARENT',
      ...al(tr, n ? `${b.name} vence em ${n} dia(s)` : `${b.name} vence hoje`), ...(n ? al('PT9H', b.name + ' vence hoje') : []), 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Contas do Mes//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Contas do mês', ...ev, 'END:VCALENDAR'].join('\r\n');
}

// ---------- aviso rápido ----------
let tt;
function toast(m, undo) { $('tmsg').textContent = m; $('undo').hidden = !undo; undoState = undo || null; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 4500); }
$('undo').onclick = () => { if (undoState) { S.bills = undoState.bills; S.incomes = undoState.incomes; S.paid = undoState.paid; S.sample = undoState.sample; S.compras = undoState.compras; undoState = null; render(); gravar({ bills: S.bills, incomes: S.incomes, compras: S.compras, paid: S.paid, sample: S.sample }); } $('toast').classList.remove('on'); };
const snap = () => clone({ bills: S.bills, incomes: S.incomes || [], compras: S.compras || [], paid: S.paid, sample: S.sample });

function togglePay(id) {
  const ym = ymOf(vy, vm); S.paid[ym] = S.paid[ym] || {};
  const b = S.bills.find(x => x.id === id);
  if (S.paid[ym][id]) { delete S.paid[ym][id]; render(); gravarPago(ym, id, null); toast('Marcada como não paga'); }
  else {
    const v = { d: hojeStr(), by: uid || '' }; S.paid[ym][id] = v; render(); gravarPago(ym, id, v);
    const falta = doMes(vy, vm).filter(x => !isPaid(x, ym)).length;
    toast(falta ? `${b ? b.name : 'Conta'}: paga ✓` : 'Tudo pago neste mês!'); if (!falta) confete();
    for (const el of document.querySelectorAll(`[data-pay="${CSS.escape(id)}"]`)) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 400); }
  }
}

function confete() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'conf'; const cores = ['#ff7a45', '#c9e4a7', '#1a1a1a', '#ffb48f', '#8fbf6a', '#e6dfd2'];
  for (let i = 0; i < 70; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + '%'; e.style.background = cores[i % cores.length]; e.style.animationDelay = Math.random() * .6 + 's'; e.style.animationDuration = 1.4 + Math.random() + 's'; c.appendChild(e); }
  document.body.appendChild(c); setTimeout(() => c.remove(), 3200);
}

// ---------- detalhe ----------
function repTxt(b) {
  if (!isRec(b)) return 'Só em ' + nomeMes(b.ym);
  if (isParc(b)) return `${b.parc}x · ${nomeMes(b.start)} a ${nomeMes(ymAdd(b.start, b.parc - 1))}`;
  return 'Todo mês' + (b.end ? ' até ' + nomeMes(b.end) : '');
}
// Parcelas ainda não pagas (do início até o fim), com o valor total.
function faltam(b) {
  const fim = b.end && b.end < ymAdd(b.start, b.parc - 1) ? b.end : ymAdd(b.start, b.parc - 1);
  let n = 0; for (let ym = b.from && b.from > b.start ? b.from : b.start; ym <= fim; ym = ymAdd(ym, 1)) if (!isPaid(b, ym)) n++;
  return n ? `${n} parcela${n > 1 ? 's' : ''} · ${brl(n * b.amount)}` : 'Nada, tudo quitado!';
}
function openDet(id) {
  const b0 = S.bills.find(x => x.id === id); if (!b0) return;
  const ymv = ymOf(vy, vm), b = comVal(ymv)(b0), p = isPaid(b, ymv); const [c, t] = status(b);
  $('det').innerHTML = `<div class="grab"></div><div class="dh">${icon(b.cat)}<div><div class="nm" style="font-size:18px">${esc(b.name)}</div><span class="tag ${c}">${esc(t)}</span></div></div>
  <div class="dv">${brl(b.amount)}</div>
  <div class="kv">${b.base != null ? `<div><span>Valor normal</span><b>${brl(b.base)} <small class="sub">(${MES[vm]} está diferente)</small></b></div>` : ''}<div><span>Repetição</span><b>${repTxt(b)}</b></div>${isParc(b) ? `<div><span>Neste mês</span><b>Parcela ${parcN(b, ymOf(vy, vm))} de ${b.parc}</b></div><div><span>Faltam pagar</span><b>${faltam(b)}</b></div>` : ''}<div><span>Vence</span><b>${isRec(b) ? 'todo dia ' + b.day : 'dia ' + b.day}</b></div><div><span>Categoria</span><b>${esc(b.cat)}</b></div>${pessoas().length ? `<div><span>De quem</span><b>${esc(quemDe(b) || 'Da casa (dos dois)')}</b></div>` : ''}<div><span>Vencimento</span><b>${dueDate(b, vy, vm).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'long' })}</b></div>${b.note ? `<div><span>Obs.</span><b>${esc(b.note)}</b></div>` : ''}</div>
  <button class="bt p" data-act="pay">${p ? 'Desmarcar pagamento' : 'Marcar como paga'}</button>
  ${isRec(b) ? (b.base != null ? `<button class="bt s" data-act="valnorm">Voltar ao valor normal em ${MES[vm]}</button>` : `<button class="bt s" data-act="valmes">Valor diferente só em ${MES[vm]}</button>`) : ''}
  <button class="bt s" data-act="edit">Editar</button>
  ${IOS ? '<button class="bt s" data-act="ics1">Adicionar ao calendário do iPhone</button>' : `<a class="bt s" style="text-decoration:none" href="${esc(gcal(b))}" target="_blank" rel="noopener">Adicionar à Google Agenda</a>`}
  ${isRec(b) ? `<button class="bt d" data-act="stop">${isParc(b) ? 'Encerrar parcelas a partir deste mês' : 'Parar de repetir a partir deste mês'}</button>` : ''}
  <button class="bt d" data-act="del">${isRec(b) ? 'Excluir de todos os meses' : 'Excluir conta'}</button>`;
  $('det').dataset.id = id; $('det').dataset.modo = 'conta'; $('ovd').classList.add('on');
}
function marcarRecebida(id, sim) {
  const prev = snap(), b = S.incomes.find(x => x.id === id); if (!b) return;
  S.incomes = S.incomes.map(x => { if (x.id !== id) return x; const n = { ...x }; if (sim === null) delete n.rcb; else if (sim) { n.rcb = hojeStr(); delete n.adiado; } else n.adiado = hojeStr(); return n; });
  render(); gravar({ incomes: S.incomes });
  toast(sim === null ? `“${b.name}” voltou para a receber` : sim ? `“${b.name}” recebida ✓ Já conta no balanço` : 'Tudo bem, pergunto de novo amanhã', prev);
}
// Entrada fixa: marca/desmarca o recebimento só no mês que está na tela.
function marcarMes(id, sim) {
  const prev = snap(), b = S.incomes.find(x => x.id === id), ym = ymOf(vy, vm); if (!b) return;
  S.incomes = S.incomes.map(x => { if (x.id !== id) return x; const n = { ...x, rcbm: { ...x.rcbm } }; if (sim) n.rcbm[ym] = hojeStr(); else delete n.rcbm[ym]; if (!Object.keys(n.rcbm).length) delete n.rcbm; return n; });
  render(); gravar({ incomes: S.incomes });
  toast(sim ? `“${b.name}” de ${MES[vm]} recebida ✓ Já conta no balanço` : `“${b.name}” de ${MES[vm]} voltou para a receber`, prev);
}
// Botão de check na lista de entradas.
function toggleRecebida(id) {
  const b = (S.incomes || []).find(x => x.id === id); if (!b) return;
  if (!isRec(b)) { marcarRecebida(id, b.rcb ? null : true); return; }
  if (dueDate(b, vy, vm) <= today && !adiantada(b, vy, vm)) { toast(`“${b.name}” já conta desde o dia ${Math.min(b.day, dim(vy, vm))}`); return; }
  marcarMes(id, !adiantada(b, vy, vm));
}
function openInc(id) {
  const b0 = (S.incomes || []).find(x => x.id === id); if (!b0) return;
  const b = comVal(ymOf(vy, vm))(b0);
  $('det').innerHTML = `<div class="grab"></div><div class="dh"><span class="ic" style="color:#2b8a3e;background:light-dark(#dff5e3,#16321f)"><svg viewBox="0 0 24 24">${P.entrada}</svg></span><div><div class="nm" style="font-size:18px">${esc(b.name)}</div><span class="tag ok">${isRec(b) ? 'Entrada todo mês' : 'Entrada extra'}</span></div></div>
  <div class="dv pos">+ ${brl(b.amount)}</div>
  <div class="kv">${b.base != null ? `<div><span>Valor normal</span><b>+ ${brl(b.base)} <small class="sub">(${MES[vm]} está diferente)</small></b></div>` : ''}<div><span>Repetição</span><b>${repTxt(b)}</b></div><div><span>Recebe</span><b>${isRec(b) ? 'todo dia ' + b.day : 'dia ' + b.day}</b></div>${pessoas().length ? `<div><span>De quem</span><b>${esc(quemDe(b) || 'Da casa (dos dois)')}</b></div>` : ''}${b.note ? `<div><span>Obs.</span><b>${esc(b.note)}</b></div>` : ''}</div>
  ${isRec(b) ? (b.base != null ? `<button class="bt s" data-act="ivalnorm">Voltar ao valor normal em ${MES[vm]}</button>` : `<button class="bt s" data-act="ivalmes">Valor diferente só em ${MES[vm]}</button>`) : ''}
  ${!isRec(b) ? (b.rcb ? '<button class="bt s" data-act="irnao">Desmarcar recebimento</button>' : '<button class="bt p" data-act="irsim">Sim, já recebi</button>') : adiantada(b, vy, vm) ? `<button class="bt s" data-act="irmnao">Desmarcar recebimento de ${MES[vm]}</button>` : !recebida(b, vy, vm) ? `<button class="bt p" data-act="irmsim">Já recebi a de ${MES[vm]}</button>` : ''}
  <button class="bt s" data-act="iedit">Editar</button>
  ${isRec(b) ? '<button class="bt d" data-act="istop">Parar de repetir a partir deste mês</button>' : ''}
  <button class="bt d" data-act="idel">${isRec(b) ? 'Excluir de todos os meses' : 'Excluir entrada'}</button>`;
  $('det').dataset.id = id; $('det').dataset.modo = 'inc'; $('ovd').classList.add('on');
}
$('det').onclick = e => {
  if ($('det').dataset.modo === 'compra') {
    const pr = e.target.closest('[data-cprio]'); if (pr) { e.stopPropagation(); cPrio = pr.dataset.cprio; for (const x of document.querySelectorAll('[data-cprio]')) x.setAttribute('aria-pressed', x === pr); return; }
    const cq = e.target.closest('[data-cquem]'); if (cq) { e.stopPropagation(); cQuem = cq.dataset.cquem; for (const x of document.querySelectorAll('[data-cquem]')) x.setAttribute('aria-pressed', x === cq); return; }
    const ac = e.target.closest('[data-act]'), id = $('det').dataset.id;
    if (ac && ac.dataset.act === 'csave') {
      e.stopPropagation(); const nome = $('c-nome').value.trim(); if (!nome) { toast('Escreva o que comprar.'); $('c-nome').focus(); return; }
      let raw = $('c-val').value.replace(/[^\d,.]/g, ''); raw = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw; const v = parseFloat(raw) || 0;
      const old = id ? S.compras.find(x => x.id === id) : null;
      const c = limpaCompra({ ...(old || {}), id: id || ('k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)), name: nome, amount: v, prio: cPrio, quem: cQuem, note: $('c-obs').value.trim() });
      S.compras = old ? S.compras.map(x => x.id === id ? c : x) : [...(S.compras || []), c];
      closeAll(); render(); gravar({ compras: S.compras }); toast(old ? 'Compra atualizada' : 'Compra anotada'); return;
    }
    if (ac && ac.dataset.act === 'cdone') { e.stopPropagation(); closeAll(); toggleCompra(id); return; }
    if (ac && ac.dataset.act === 'cdel') { e.stopPropagation(); const prev = snap(), c = S.compras.find(x => x.id === id); S.compras = S.compras.filter(x => x.id !== id); closeAll(); render(); gravar({ compras: S.compras }); toast(`“${c.name}” excluída`, prev); return; }
  }
  if ($('det').dataset.modo === 'resumo') {
    const cf = e.target.closest('[data-catf]'); if (cf) { e.stopPropagation(); openCat(cf.dataset.catf); return; }
    const pe = e.target.closest('[data-pessoa]'); if (pe) { e.stopPropagation(); openPessoa(pe.dataset.pessoa); return; }
    const hs = e.target.closest('[data-hist]'); if (hs) { e.stopPropagation(); histSel = hs.dataset.hist; drawHist(); openResumo('hist'); return; }
    const im = e.target.closest('[data-irmes]'); if (im) { e.stopPropagation(); const [y, m] = im.dataset.irmes.split('-').map(Number); vy = y; vm = m - 1; selDay = null; closeAll(); render(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
  }
  if ($('det').dataset.modo === 'add') {
    const k = e.target.closest('[data-addk]'); if (k) { e.stopPropagation(); closeAll(); if (k.dataset.addk === 'compra') openCompra(null); else openForm(null, k.dataset.addk); return; }
  }
  if ($('det').dataset.modo === 'mes') {
    const py = e.target.closest('[data-py]'); if (py) { e.stopPropagation(); pickY += +py.dataset.py; openMes(); return; }
    const pm = e.target.closest('[data-pm]'); if (pm) { e.stopPropagation(); if (pm.dataset.pm === 'hoje') { vy = today.getFullYear(); vm = today.getMonth(); } else { vy = pickY; vm = +pm.dataset.pm; } selDay = null; closeAll(); render(); return; }
  }
  if ($('det').dataset.modo === 'cat') {
    if (e.target.closest('[data-volcat]')) { e.stopPropagation(); openResumo('cat'); return; }
    const pay = e.target.closest('[data-pay]'); if (pay) { e.stopPropagation(); togglePay(pay.dataset.pay); openCat($('det').dataset.cat); return; }
    const o = e.target.closest('[data-open]'); if (o) { e.stopPropagation(); openDet(o.dataset.open); return; }
  }
  if ($('det').dataset.modo === 'pessoa') {
    const q = $('det').dataset.pessoa, pay = e.target.closest('[data-pay]'), rq = e.target.closest('[data-rcbq]');
    if (rq) { e.stopPropagation(); toggleRecebida(rq.dataset.rcbq); openPessoa(q); return; }
    if (pay) { e.stopPropagation(); togglePay(pay.dataset.pay); openPessoa(q); return; }
    const o = e.target.closest('[data-open]'); if (o) { e.stopPropagation(); openDet(o.dataset.open); return; }
    const i = e.target.closest('[data-inc]'); if (i) { e.stopPropagation(); openInc(i.dataset.inc); return; }
  }
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'fechar') { e.stopPropagation(); closeAll(); return; } e.stopPropagation(); const id = $('det').dataset.id;
  if (a.dataset.act === 'pay') { closeAll(); togglePay(id); }
  if (a.dataset.act === 'ics1') { const b = S.bills.find(x => x.id === id); if (!aindaVale(b)) { toast('Essa conta já passou.'); return; } baixarIcs([b], 'conta.ics'); }
  if (a.dataset.act === 'valmes' || a.dataset.act === 'ivalmes') { const ent = a.dataset.act === 'ivalmes'; closeAll(); openForm((ent ? S.incomes : S.bills).find(x => x.id === id), ent ? 'entrada' : 'conta', 'mes'); }
  if (a.dataset.act === 'valnorm' || a.dataset.act === 'ivalnorm') {
    const ent = a.dataset.act === 'ivalnorm', k = ent ? 'incomes' : 'bills', ym = ymOf(vy, vm), prev = snap();
    S[k] = S[k].map(x => { if (x.id !== id) return x; const n = { ...x, vals: { ...x.vals } }; delete n.vals[ym]; if (!Object.keys(n.vals).length) delete n.vals; return n; });
    closeAll(); render(); gravar({ [k]: S[k] }); toast(`Valor normal de volta em ${MES[vm]}`, prev);
  }
  if (a.dataset.act === 'irmsim' || a.dataset.act === 'irmnao') { closeAll(); marcarMes(id, a.dataset.act === 'irmsim'); return; }
  if (a.dataset.act === 'irsim' || a.dataset.act === 'irnao') { closeAll(); marcarRecebida(id, a.dataset.act === 'irsim' ? true : null); return; }
  if (a.dataset.act === 'iedit') { closeAll(); openForm(S.incomes.find(x => x.id === id), 'entrada'); }
  if (a.dataset.act === 'istop') {
    const prev = snap(), b = S.incomes.find(x => x.id === id), end = prevYm(vy, vm);
    S.incomes = (b.start && end < b.start) ? S.incomes.filter(x => x.id !== id) : S.incomes.map(x => x.id === id ? { ...x, end } : x);
    closeAll(); render(); gravar({ incomes: S.incomes }); toast(`“${b.name}” não repete mais a partir de ${MES[vm]}`, prev);
  }
  if (a.dataset.act === 'idel') {
    const prev = snap(), b = S.incomes.find(x => x.id === id);
    S.incomes = S.incomes.filter(x => x.id !== id); closeAll(); render(); gravar({ incomes: S.incomes }); toast(`“${b.name}” excluída`, prev);
  }
  if (a.dataset.act === 'edit') { closeAll(); openForm(S.bills.find(x => x.id === id)); }
  if (a.dataset.act === 'stop') {
    const prev = snap(), b = S.bills.find(x => x.id === id), end = prevYm(vy, vm);
    S.bills = (b.start && end < b.start) ? S.bills.filter(x => x.id !== id) : S.bills.map(x => x.id === id ? { ...x, end } : x);
    closeAll(); render(); gravar({ bills: S.bills }); toast(isParc(b) ? `Parcelas de “${b.name}” encerradas a partir de ${MES[vm]}` : `“${b.name}” não repete mais a partir de ${MES[vm]}`, prev);
  }
  if (a.dataset.act === 'del') {
    const prev = snap(), b = S.bills.find(x => x.id === id);
    S.bills = S.bills.filter(x => x.id !== id); closeAll(); render(); gravar({ bills: S.bills }); toast(`“${b.name}” excluída`, prev);
  }
};

// ---------- formulário ----------
function drawCats() { $('cg').innerHTML = Object.keys(CATS).map(c => `<button type="button" data-cat="${c}" aria-pressed="${c === formCat}">${icon(c)}${c}</button>`).join(''); }
$('cg').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { e.stopPropagation(); formCat = b.dataset.cat; drawCats(); } };
let formTipo = 'conta', formQuem = '';
function drawQuem() {
  const ps = pessoas(); $('f-quemw').hidden = !ps.length;
  $('f-quem').innerHTML = [...ps, ''].map(q => `<button type="button" data-quem="${esc(q)}" aria-pressed="${q === formQuem}">${q ? esc(q) : 'Da casa'}</button>`).join('');
}
$('f-quem').onclick = e => { const b = e.target.closest('[data-quem]'); if (b) { e.stopPropagation(); formQuem = b.dataset.quem; drawQuem(); } };
function setTipo(t) {
  formTipo = t; const ent = t === 'entrada';
  for (const x of document.querySelectorAll('[data-ftipo]')) x.setAttribute('aria-pressed', x.dataset.ftipo === t);
  $('ft').textContent = (editId ? 'Editar ' : 'Nova ') + (ent ? 'entrada' : 'conta');
  $('f-catw').hidden = ent; document.querySelector('[data-mode=parc]').hidden = ent;
  if (ent && formMode === 'parc') formMode = 'mensal';
  $('f-quemt').textContent = ent ? 'De quem é a entrada' : 'De quem é a conta';
  $('f-nome').placeholder = ent ? 'Ex.: Salário, Freela, Aluguel recebido' : 'Ex.: Conta de luz';
  recHint();
}
$('f-tipo').onclick = e => { const b = e.target.closest('[data-ftipo]'); if (b && !editId) { e.stopPropagation(); setTipo(b.dataset.ftipo); } };
let formVq = 'todos';
function drawVq() {
  for (const x of document.querySelectorAll('[data-vq]')) x.setAttribute('aria-pressed', x.dataset.vq === formVq);
  const old = editId ? (formTipo === 'entrada' ? (S.incomes || []) : S.bills).find(x => x.id === editId) : null;
  $('f-valqw').hidden = !(old && isRec(old) && formMode !== 'unica');
  $('f-vqmes').textContent = 'Só ' + MES[vm];
  $('f-vqh').textContent = formVq === 'mes' ? `Os outros meses continuam com ${old ? brl(old.amount) : 'o valor normal'}. Nome, dia e categoria mudam em todos.` : 'O valor muda em todos os meses.';
}
$('f-valq').onclick = e => { const b = e.target.closest('[data-vq]'); if (b) { e.stopPropagation(); formVq = b.dataset.vq; drawVq(); } };
function openForm(b, tipo, vq) {
  editId = b ? b.id : null; $('f-tipo').hidden = !!b;
  const ymv = ymOf(vy, vm), vAtual = b ? (temVal(b, ymv) ? b.vals[ymv] : b.amount) : 0;
  formVq = vq || (b && temVal(b, ymv) ? 'mes' : 'todos');
  $('f-nome').value = b ? b.name : ''; $('f-val').value = b ? vAtual.toFixed(2).replace('.', ',') : ''; $('f-dia').value = b ? b.day : ''; $('f-obs').value = b ? b.note : '';
  formMode = !b ? (tipo === 'entrada' ? 'mensal' : 'unica') : isParc(b) ? 'parc' : isRec(b) ? 'mensal' : 'unica';
  $('f-pn').value = b && isParc(b) ? b.parc : ''; $('f-pk').value = b && isParc(b) ? Math.max(1, Math.min(b.parc, parcN(b, ymOf(vy, vm)))) : 1;
  recHint();
  formCat = b && b.cat ? (CATS[b.cat] ? b.cat : 'Outros') : 'Moradia'; drawCats();
  formQuem = b ? quemDe(b) : ''; drawQuem(); setTipo(tipo || 'conta'); drawVq(); $('ovf').classList.add('on');
  if (!b) setTimeout(() => $('f-nome').focus(), 250);
  if (vq === 'mes') setTimeout(() => { $('f-val').focus(); $('f-val').select(); }, 250);
}
const closeAll = () => { $('ovf').classList.remove('on'); $('ovd').classList.remove('on'); };
// Arrastar a janela para baixo (pela barrinha do topo, ou com o conteúdo já no topo) fecha.
function arrastarFecha(sh) {
  let y0 = null, dy = 0, t0 = 0, ativo = false;
  sh.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea')) { y0 = null; return; }
    const topo = e.touches[0].clientY - sh.getBoundingClientRect().top < 48;
    if (sh.scrollTop > 0 && !topo) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); ativo = false;
  }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (y0 == null) return; const d = e.touches[0].clientY - y0;
    if (!ativo) { if (d > 8) { ativo = true; sh.style.transition = 'none'; } else { if (d < -8) y0 = null; return; } }
    dy = Math.max(0, d); sh.style.transform = `translateY(${dy}px)`; sh.parentElement.style.background = `rgba(10,13,24,${Math.max(0, .5 - dy / 800)})`; e.preventDefault();
  }, { passive: false });
  const fim = () => {
    if (y0 == null || !ativo) { y0 = null; return; } y0 = null; ativo = false;
    sh.style.transition = ''; sh.parentElement.style.background = '';
    const vel = dy / Math.max(1, Date.now() - t0);
    if (dy > 120 || (vel > .5 && dy > 40)) { sh.style.transform = 'translateY(105%)'; closeAll(); setTimeout(() => { sh.style.transform = ''; }, 320); }
    else sh.style.transform = '';
  };
  sh.addEventListener('touchend', fim); sh.addEventListener('touchcancel', fim);
}
arrastarFecha($('det')); arrastarFecha($('form'));
// Gesto/botão de voltar fecha a janela aberta: ao abrir uma janela, cria um passo no histórico;
// voltar consome esse passo e fecha; fechar de outro jeito (arrastar, Fechar, tocar fora) desfaz o passo.
const algumaAberta = () => $('ovd').classList.contains('on') || $('ovf').classList.contains('on');
const obsJanela = new MutationObserver(() => {
  const aberta = algumaAberta(), marcada = !!(history.state && history.state.janela);
  if (aberta && !marcada) history.pushState({ janela: true }, '');
  else if (!aberta && marcada) history.back();   // fechou sem ser pelo voltar: desfaz o passo
});
for (const o of [$('ovd'), $('ovf')]) obsJanela.observe(o, { attributes: true, attributeFilter: ['class'] });
addEventListener('popstate', e => {
  if (algumaAberta()) { closeAll(); return; }   // o passo já saiu do histórico
  if (e.state && e.state.janela) history.back();   // "avançar" para um passo de janela já fechada: pula
});
// Cor ao tocar: o iPhone só aplica :active com um ouvinte de toque; a classe "toque" segura a cor um instante.
document.addEventListener('touchstart', () => { }, { passive: true });
document.addEventListener('click', e => { const el = e.target.closest('button, a, [role=button]'); if (!el) return; el.classList.add('toque'); setTimeout(() => el.classList.remove('toque'), 300); }, true);
for (const o of [$('ovf'), $('ovd')]) o.addEventListener('click', e => { if (e.target === o) closeAll(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); if (e.key === 'Enter' && e.target.matches('[data-mesp]')) { pickY = vy; openMes(); } if (e.key === 'Enter' && e.target.matches('[data-open]')) openDet(e.target.dataset.open); if (e.key === 'Enter' && e.target.matches('[data-inc]')) openInc(e.target.dataset.inc); });
$('cancel').onclick = closeAll; $('add').onclick = () => openAdd();
$('form').onsubmit = e => {
  e.preventDefault();
  let raw = $('f-val').value.replace(/[^\d,.]/g, ''); raw = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const v = parseFloat(raw), d = parseInt($('f-dia').value, 10);
  if (!(v >= 0) || !(d >= 1 && d <= 31)) { toast('Confira o valor e o dia (1 a 31).'); return; }
  const ent = formTipo === 'entrada', lista = ent ? (S.incomes = S.incomes || []) : S.bills;
  const old = editId ? lista.find(x => x.id === editId) : null, cur = ymOf(vy, vm), rec = formMode !== 'unica';
  let pn = 0, pk = 1;
  if (formMode === 'parc') {
    pn = parseInt($('f-pn').value, 10); pk = parseInt($('f-pk').value, 10) || 1;
    if (!(pn >= 2 && pn <= 120) || !(pk >= 1 && pk <= pn)) { toast('Confira as parcelas (2 a 120).'); return; }
  }
  const b = { id: editId || ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)), name: $('f-nome').value.trim(), amount: Math.round(v * 100) / 100, day: d, cat: formCat, note: $('f-obs').value.trim(), rec, quem: formQuem };
  if (ent) delete b.cat;
  // parc: total de parcelas; start: mês da parcela 1; from: mês em que entrou no app (parcelas antes disso já estavam pagas).
  if (formMode === 'parc') { b.parc = pn; b.start = ymAdd(cur, -(pk - 1)); b.end = ymAdd(b.start, pn - 1); const fr = old && isParc(old) && old.from ? old.from : cur; if (fr > b.start) b.from = fr < b.end ? fr : b.end; }
  else if (rec) { const st = old ? (isRec(old) ? old.start : old.ym) : cur; if (st) b.start = st; if (old && isRec(old) && !isParc(old) && old.end) b.end = old.end; }
  else b.ym = old && !isRec(old) ? old.ym : cur;
  // Valor só deste mês: guarda em vals e mantém o valor normal.
  if (old && rec && isRec(old)) {
    const vals = { ...(old.vals || {}) };
    if (formVq === 'mes') { b.amount = old.amount; vals[cur] = Math.round(v * 100) / 100; if (vals[cur] === old.amount) delete vals[cur]; }
    else delete vals[cur];
    if (Object.keys(vals).length) b.vals = vals;
  }
  if (ent && rec && old && isRec(old) && old.rcbm) b.rcbm = old.rcbm;
  if (ent && !rec) {
    if (old && old.rcb) b.rcb = old.rcb; else if (old && old.adiado) b.adiado = old.adiado;
    const [yy, mm] = b.ym.split('-').map(Number);
    if (!old && dueDate(b, yy, mm - 1) <= today) b.rcb = hojeStr();
  }
  if (ent) { if (editId) S.incomes = S.incomes.map(x => x.id === editId ? b : x); else S.incomes.push(b); closeAll(); render(); gravar({ incomes: S.incomes }); toast(editId ? 'Entrada atualizada' : 'Entrada adicionada'); return; }
  if (editId) S.bills = S.bills.map(x => x.id === editId ? b : x); else S.bills.push(b);
  closeAll(); render(); gravar({ bills: S.bills }); toast(editId ? 'Conta atualizada' : 'Conta adicionada');
};

let formMode = 'unica';   // 'unica' | 'mensal' | 'parc'
function recHint() {
  const old = editId ? (formTipo === 'entrada' ? (S.incomes || []) : S.bills).find(x => x.id === editId) : null, cur = ymOf(vy, vm);
  for (const x of document.querySelectorAll('[data-mode]')) x.setAttribute('aria-pressed', x.dataset.mode === formMode);
  $('f-parc').hidden = formMode !== 'parc';
  document.querySelector('label[for=f-dia]').textContent = formTipo === 'entrada' ? (formMode === 'unica' ? 'Recebe no dia' : 'Recebe todo dia') : (formMode === 'unica' ? 'Vence no dia' : 'Vence todo dia');
  let t;
  if (formMode === 'unica') t = 'Aparece só em ' + nomeMes(old && !isRec(old) ? old.ym : cur) + '.';
  else if (formMode === 'mensal') t = 'Aparece todo mês, sem prazo para acabar.';
  else {
    const pn = parseInt($('f-pn').value, 10), pk = parseInt($('f-pk').value, 10) || 1;
    if (pn >= 2 && pk >= 1 && pk <= pn) {
      const st = ymAdd(cur, -(pk - 1)), fim = ymAdd(st, pn - 1), v = parseFloat($('f-val').value.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'));
      t = `${MES[vm][0].toUpperCase() + MES[vm].slice(1)} é a parcela ${pk} de ${pn}. Última parcela em ${nomeMes(fim)}.` + (v > 0 ? ` Total: ${brl(v * pn)}.` : '');
    } else t = 'Informe quantas parcelas são.';
  }
  $('f-rech').textContent = t;
  if (typeof drawVq === 'function') drawVq();
}
$('f-modo').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) { e.stopPropagation(); formMode = b.dataset.mode; recHint(); if (formMode === 'parc' && !$('f-pn').value) $('f-pn').focus(); } };
for (const id of ['f-pn', 'f-pk', 'f-val']) $(id).addEventListener('input', recHint);

// ---------- cliques gerais ----------
document.querySelector('.app').addEventListener('click', e => {
  const rq = e.target.closest('[data-rcbq]'); if (rq) { toggleRecebida(rq.dataset.rcbq); return; }
  const p = e.target.closest('[data-pay]');
  if (p) {
    const card = p.closest('.ip'), id = p.dataset.pay;
    if (card && !matchMedia('(prefers-reduced-motion: reduce)').matches) { card.classList.add('sai'); setTimeout(() => togglePay(id), 230); } else togglePay(id);
    return;
  }
  const o = e.target.closest('[data-open]'); if (o) { openDet(o.dataset.open); return; }
  const ir = e.target.closest('[data-ir]'); if (ir) { e.preventDefault(); irPara(ir.dataset.ir); return; }
  if (e.target.closest('[data-novaconta]')) { openForm(null, 'conta'); return; }
  const ic = e.target.closest('[data-inc]'); if (ic) { openInc(ic.dataset.inc); return; }
  if (e.target.closest('[data-novaent]')) { openForm(null, 'entrada'); return; }
  const rs1 = e.target.closest('[data-rcbsim]'), rn1 = e.target.closest('[data-rcbnao]');
  if (rs1 || rn1) { marcarRecebida((rs1 || rn1).dataset[rs1 ? 'rcbsim' : 'rcbnao'], !!rs1); return; }
  const tc = e.target.closest('[data-tc]'); if (tc) { tipoC = tc.dataset.tc; render(); return; }
  const cpb = e.target.closest('[data-comprei]'); if (cpb) { toggleCompra(cpb.dataset.comprei); return; }
  const cpo = e.target.closest('[data-compra]'); if (cpo) { openCompra(cpo.dataset.compra); return; }
  if (e.target.closest('#cdbtn')) { PREF.verCd = !PREF.verCd; savePref(); render(); return; }
  const rk = e.target.closest('[data-rs]'); if (rk) { openResumo(rk.dataset.rs); return; }
  if (e.target.closest('[data-mesp]')) { pickY = vy; openMes(); return; }
  const hs = e.target.closest('[data-hist]'); if (hs) { histSel = hs.dataset.hist; drawHist(); return; }
  const im = e.target.closest('[data-irmes]'); if (im) { const [y, m] = im.dataset.irmes.split('-').map(Number); vy = y; vm = m - 1; selDay = null; render(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const pe = e.target.closest('[data-pessoa]'); if (pe) { openPessoa(pe.dataset.pessoa); return; }
  const d = e.target.closest('[data-day]'); if (d) { const n = +d.dataset.day; selDay = selDay === n ? null : n; render(); return; }
  const a = e.target.closest('[data-av]'); if (a) { PREF.aviso = +a.dataset.av; savePref(); render(); if (PREF.push && PREF.dev && modo === 'nuvem') F.updateDoc(ref, new F.FieldPath('push', PREF.dev, 'aviso'), PREF.aviso).catch(() => { }); return; }
  const f = e.target.closest('[data-f]'); if (f) setFilt(filt === f.dataset.f ? 'todas' : f.dataset.f);
});
function setFilt(v) { filt = v; for (const x of document.querySelectorAll('[data-f]')) x.setAttribute('aria-pressed', x.dataset.f === v); render(); }
// Atalhos da tela inicial: abre a aba Contas já no filtro certo (ou nas entradas).
function irPara(k) { if (k === 'entradas') tipoC = 'entradas'; else { tipoC = 'contas'; filt = k; } $('busca').value = ''; render(); if (location.hash === '#contas') scrollTo(0, 0); else location.hash = 'contas'; }
$('prev').onclick = () => { vm--; if (vm < 0) { vm = 11; vy--; } selDay = null; render(); };
$('next').onclick = () => { vm++; if (vm > 11) { vm = 0; vy++; } selDay = null; render(); };
$('clr').onclick = () => { const prev = snap(); S.bills = []; S.paid = {}; S.sample = false; render(); gravar({ bills: [], paid: {}, sample: false }); toast('Exemplos apagados', prev); };
$('ics').onclick = () => {
  if (!S.bills.filter(aindaVale).length) { toast('Nenhuma conta futura para adicionar.'); return; }
  baixarIcs(S.bills.filter(aindaVale), 'contas-do-mes.ics');
};
// ---------- notificações (Web Push) ----------
// O app cria as chaves VAPID na primeira ativação e guarda no documento (`vapid`); cada aparelho grava sua
// inscrição em `push.<id>`. O GitHub Actions (scripts/lembretes.mjs) manda os avisos todo dia de manhã.
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - t.length % 4) % 4)), c => c.charCodeAt(0));
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
async function chaveVapid() {
  if (S.vapid && S.vapid.pub) return S.vapid.pub;
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const v = { pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), priv: (await crypto.subtle.exportKey('jwk', k.privateKey)).d };
  await F.updateDoc(ref, 'vapid', v); S.vapid = v; return v.pub;
}
async function drawPush() {
  const t = $('pusht'), b = $('pushb'); b.hidden = false;
  if (DEMO || modo !== 'nuvem') { t.textContent = 'As notificações funcionam com a conta conectada.'; b.hidden = true; return; }
  if (!pushOk()) {
    t.textContent = IOS && !instalado() ? 'No iPhone, as notificações só funcionam com o app na Tela de Início: no Safari, toque em Compartilhar → Adicionar à Tela de Início e abra o app por lá.' : 'Este navegador não aceita notificações.';
    b.hidden = true; return;
  }
  if (Notification.permission === 'denied') { t.textContent = IOS ? 'As notificações estão bloqueadas. Libere em Ajustes do iPhone → Notificações → Contas.' : 'As notificações estão bloqueadas. Libere nas configurações do navegador para este site.'; b.hidden = true; return; }
  let sub = null; try { sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); } catch (e) { }
  const on = !!(sub && PREF.dev && S.push && S.push[PREF.dev]);
  t.textContent = on ? 'Ativadas neste aparelho ✓ Um aviso por volta das 9h no dia do vencimento das contas que ainda não foram pagas.' : 'Um aviso por volta das 9h no dia do vencimento das contas que ainda não foram pagas.';
  b.textContent = on ? 'Desativar neste aparelho' : 'Ativar notificações neste aparelho'; b.className = on ? 'bt s' : 'bt p'; b.dataset.on = on ? '1' : '';
}
$('pushb').onclick = async () => {
  const b = $('pushb'); b.disabled = true;
  try {
    const reg = await navigator.serviceWorker.ready;
    if (b.dataset.on) {
      const sub = await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe();
      if (PREF.dev) await F.updateDoc(ref, new F.FieldPath('push', PREF.dev), F.deleteField());
      PREF.push = false; savePref(); toast('Notificações desativadas neste aparelho');
    } else {
      if (await Notification.requestPermission() !== 'granted') { toast('Sem permissão para notificar.'); return; }
      const pub = await chaveVapid();
      let sub = await reg.pushManager.getSubscription();
      if (sub && b64u(sub.options.applicationServerKey || new ArrayBuffer(0)) !== pub) { await sub.unsubscribe(); sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64u(pub) });
      if (!PREF.dev) PREF.dev = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const info = { sub: JSON.parse(JSON.stringify(sub)), uid, nome: meuNome(), aparelho: IOS ? 'iPhone' : ANDROID ? 'Android' : 'Computador', aviso: +PREF.aviso, desde: hojeStr() };
      await F.updateDoc(ref, new F.FieldPath('push', PREF.dev), info);
      S.push = { ...(S.push || {}), [PREF.dev]: info }; PREF.push = true; savePref();
      reg.showNotification('Notificações ativadas ✓', { body: 'Você vai receber os lembretes de vencimento por volta das 9h.', icon: 'icons/icon-192.png?v=7', tag: 'ativou' });
    }
  } catch (e) { toast('Não foi possível ativar. Tente de novo.'); }
  finally { b.disabled = false; drawPush(); }
};
// Ajustes → Me avisar: iPhone usa o calendário do iPhone (.ics); Android usa a Google Agenda; no computador, os dois.
$('avt').textContent = IOS ? 'Calendário do iPhone' : ANDROID ? 'Agenda do Android' : 'Agenda';
$('av-ios').hidden = ANDROID; $('av-and').hidden = IOS;
if (!IOS && !ANDROID) $('av-andp').textContent = 'Ou, se usa Google Agenda, toque em cada conta:';
$('exp').onclick = async () => {
  const txt = JSON.stringify({ app: 'contas-do-mes', bills: S.bills, incomes: S.incomes || [], compras: S.compras || [], pessoas: S.pessoas || [], paid: S.paid });
  try { await navigator.clipboard.writeText(txt); toast('Backup copiado. Guarde nas Notas, por exemplo.'); }
  catch (e) { $('imp').value = txt; toast('Copie o texto que apareceu na caixa.'); }
};
// Importar: um backup completo substitui tudo; com "modo": "adicionar" só acrescenta (sem repetir ids).
function limpa(b, conta) {
  const r = { id: String(b.id || ('c' + Math.random().toString(36).slice(2))), name: String(b.name).slice(0, 80), amount: Math.round((+b.amount || 0) * 100) / 100, day: Math.min(31, Math.max(1, parseInt(b.day, 10) || 1)), note: String(b.note || '').slice(0, 200), quem: String(b.quem || '').slice(0, 30) };
  if (conta) r.cat = CATS[b.cat] ? b.cat : 'Outros';
  if (b.vals && typeof b.vals === 'object') { const v = {}; for (const [k, x] of Object.entries(b.vals)) if (ymOk(k) && +x >= 0) v[k] = Math.round(+x * 100) / 100; if (Object.keys(v).length) r.vals = v; }
  if (!conta && b.rcbm && typeof b.rcbm === 'object') { const v = {}; for (const [k, x] of Object.entries(b.rcbm)) if (ymOk(k) && /^\d{4}-\d{2}-\d{2}$/.test(x)) v[k] = x; if (Object.keys(v).length) r.rcbm = v; }
  if (!conta) for (const k of ['rcb', 'adiado']) if (/^\d{4}-\d{2}-\d{2}$/.test(b[k])) r[k] = b[k];
  if (b.rec === false && ymOk(b.ym)) return { ...r, rec: false, ym: b.ym };
  return { ...r, rec: true, ...(conta && b.parc > 0 && ymOk(b.start) ? { parc: Math.min(120, parseInt(b.parc, 10)) } : {}), ...(ymOk(b.from) ? { from: b.from } : {}), ...(ymOk(b.start) ? { start: b.start } : {}), ...(ymOk(b.end) ? { end: b.end } : {}) };
}
const PRIO = { urg: ['Urgente', 'late'], logo: ['Logo', 'soon'], dia: ['Um dia', ''] };
function limpaCompra(c) {
  const r = { id: String(c.id || ('k' + Math.random().toString(36).slice(2))), name: String(c.name).slice(0, 80), amount: Math.round((+c.amount || 0) * 100) / 100, prio: PRIO[c.prio] ? c.prio : 'logo', quem: String(c.quem || '').slice(0, 30), note: String(c.note || '').slice(0, 300), criado: /^\d{4}-\d{2}-\d{2}$/.test(c.criado) ? c.criado : hojeStr() };
  if (/^\d{4}-\d{2}-\d{2}$/.test(c.done)) r.done = c.done;
  return r;
}
$('impb').onclick = () => {
  let d; try { d = JSON.parse($('imp').value.trim()); } catch (e) { toast('Texto inválido.'); return; }
  if (!d || !Array.isArray(d.bills)) { toast('Texto inválido.'); return; }
  const bills = d.bills.filter(b => b && b.name && b.day).map(b => limpa(b, true));
  const incs = (Array.isArray(d.incomes) ? d.incomes : []).filter(b => b && b.name && b.day).map(b => limpa(b, false));
  const cps = (Array.isArray(d.compras) ? d.compras : []).filter(c => c && c.name).map(limpaCompra);
  const ps = Array.isArray(d.pessoas) ? d.pessoas.map(x => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 6) : null;
  const prev = snap();
  if (d.modo === 'adicionar') {
    const ib = new Set(S.bills.map(b => b.id)), ii = new Set((S.incomes || []).map(b => b.id));
    const nb = bills.filter(b => !ib.has(b.id)), ni = incs.filter(b => !ii.has(b.id));
    const ic = new Set((S.compras || []).map(c => c.id)), nc = cps.filter(c => !ic.has(c.id));
    S.bills = [...S.bills, ...nb]; S.incomes = [...(S.incomes || []), ...ni]; S.compras = [...(S.compras || []), ...nc]; S.sample = false;
    const campos = { bills: S.bills, incomes: S.incomes, compras: S.compras, sample: false };
    if (ps && !pessoas().length) { S.pessoas = ps; campos.pessoas = ps; }
    $('imp').value = ''; render(); gravar(campos);
    toast(`${nb.length} contas e ${ni.length} entradas adicionadas`, prev); location.hash = 'inicio'; return;
  }
  S.bills = bills; S.incomes = incs; S.compras = cps; S.paid = (d.paid && typeof d.paid === 'object') ? d.paid : {}; S.sample = false;
  const campos = { bills: S.bills, incomes: S.incomes, compras: S.compras, paid: S.paid, sample: false };
  if (ps) { S.pessoas = ps; campos.pessoas = ps; }
  $('imp').value = ''; render(); gravar(campos); toast(`${bills.length} contas importadas`, prev); location.hash = 'inicio';
};
$('f-pessoas').onchange = () => {
  const ps = [...new Set($('f-pessoas').value.split(',').map(x => x.trim().slice(0, 30)).filter(Boolean))].slice(0, 6);
  S.pessoas = ps; render(); gravar({ pessoas: ps }); toast('Pessoas atualizadas');
};
let nomeT;
$('f-meunome').oninput = () => {
  clearTimeout(nomeT); nomeT = setTimeout(() => {
    const v = $('f-meunome').value.trim().slice(0, 30);
    if (modo === 'local') { PREF.nome = v; savePref(); render(); return; }
    if (!uid) return;
    S.membros = { ...(S.membros || {}), [uid]: v }; F.updateDoc(ref, new F.FieldPath('membros', uid), v).catch(() => toast('Não salvou o nome.'));
  }, 700);
};

// ---------- tema (Sistema / Claro / Escuro), preferência deste aparelho ----------
const escuroMQ = matchMedia('(prefers-color-scheme: dark)');
function aplicarTema() {
  const t = PREF.tema, root = document.documentElement;
  if (t === 'claro') root.dataset.theme = 'light'; else if (t === 'escuro') root.dataset.theme = 'dark'; else delete root.dataset.theme;
  const escuro = t === 'escuro' || (t !== 'claro' && escuroMQ.matches);
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = escuro ? '#0e1420' : '#f3f7fc';
  for (const b of document.querySelectorAll('[data-tema]')) b.setAttribute('aria-pressed', b.dataset.tema === (t || 'sistema'));
}
$('tema').onclick = e => { const b = e.target.closest('[data-tema]'); if (!b) return; e.stopPropagation(); PREF.tema = b.dataset.tema; savePref(); aplicarTema(); };
escuroMQ.addEventListener('change', aplicarTema);
aplicarTema();

// ---------- atualiza a data quando o app volta do segundo plano ----------
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  if (t.getTime() !== today.getTime()) { today = t; render(); } else render();
  const v = location.hash.slice(1) || 'inicio'; animarEntrada(TABS.some(x => x[0] === v) ? v : 'inicio');
});
let perAtual = periodo(); setInterval(() => { const p = periodo(); if (p !== perAtual) { perAtual = p; render(); } }, 60000);

// ---------- bloqueio com Face ID / digital (WebAuthn; vale só neste aparelho) ----------
// É uma trava de tela: os dados continuam protegidos pelo login. A chave fica no aparelho (PREF.trava = id da credencial).
const BIO = IOS ? 'Face ID' : ANDROID ? 'digital' : 'biometria';
const b64t = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64t = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - t.length % 4) % 4)), c => c.charCodeAt(0));
const aleat = n => crypto.getRandomValues(new Uint8Array(n));
let saiuEm = 0, desbloqueando = false;
function travar() { if (!PREF.trava || DEMO) return; document.documentElement.classList.add('travado'); $('trava').hidden = false; $('trerr').textContent = ''; $('trbtn').textContent = 'Desbloquear com ' + BIO; $('trsenha').hidden = !(firebaseConfig && firebaseConfig.apiKey); }
function liberar() { document.documentElement.classList.remove('travado'); $('trava').hidden = true; }
async function desbloquear(auto) {
  if (desbloqueando || !PREF.trava) return; desbloqueando = true; if (!auto) $('trerr').textContent = '';
  try { await navigator.credentials.get({ publicKey: { challenge: aleat(32), allowCredentials: [{ type: 'public-key', id: deB64t(PREF.trava) }], userVerification: 'required', timeout: 60000 } }); liberar(); }
  catch (e) { if (!auto) $('trerr').textContent = 'Não foi possível confirmar. Tente de novo.'; }
  desbloqueando = false;
}
async function drawTrava() {
  const ok = !DEMO && !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
  $('travat').textContent = DEMO ? 'Não disponível na demonstração.' : !ok ? `Este aparelho não tem ${BIO} disponível para o app.` : PREF.trava ? `Ligado: o app pede ${BIO} ao abrir neste aparelho.` : `Pedir ${BIO} sempre que abrir o app neste aparelho.`;
  $('travab').hidden = !ok; $('travab').textContent = (PREF.trava ? 'Desligar ' : 'Ligar ') + BIO; $('travab').className = 'bt ' + (PREF.trava ? 's' : 'p');
}
$('travab').onclick = async () => {
  if (PREF.trava) { delete PREF.trava; savePref(); drawTrava(); toast(BIO + ' desligado neste aparelho'); return; }
  try {
    const c = await navigator.credentials.create({ publicKey: { challenge: aleat(32), rp: { name: 'Contas do Mês' }, user: { id: aleat(16), name: 'Contas do Mês', displayName: 'Contas do Mês' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
    PREF.trava = b64t(c.rawId); savePref(); toast(`Pronto: o app vai pedir ${BIO} ao abrir`);
  } catch (e) { toast(`Não foi possível ligar o ${BIO}.`); }
  drawTrava();
};
$('trbtn').onclick = () => desbloquear(false);
$('trsenha').onclick = () => { if (modo === 'nuvem' && sairConta) { liberar(); sairConta(); } };
// Volta a travar se o app ficou mais de 1 minuto em segundo plano.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saiuEm = Date.now(); else if (PREF.trava && saiuEm && Date.now() - saiuEm > 60000) { travar(); desbloquear(true); } });

// ---------- inicialização ----------
$('ver').textContent = 'Contas do Mês · versão ' + VERSAO;
route();

async function iniciarNuvem() {
  $('sync').textContent = 'Conectando…';
  // Firebase 10.14.1 empacotado em vendor/firebase.js (ver CLAUDE.md para regenerar).
  const fb = await import('./vendor/firebase.js'); const a = fb, fs = fb;
  const fapp = fb.initializeApp(firebaseConfig);
  auth = a.getAuth(fapp);
  await a.setPersistence(auth, a.browserLocalPersistence).catch(() => { });
  let db; try { db = fs.initializeFirestore(fapp, { localCache: fs.persistentLocalCache() }); } catch (e) { db = fs.getFirestore(fapp); }
  F = { updateDoc: fs.updateDoc, FieldPath: fs.FieldPath, deleteField: fs.deleteField };
  ref = fs.doc(db, 'casas', CASA || 'principal');
  let parar = null;
  a.onAuthStateChanged(auth, user => {
    if (parar) { parar(); parar = null; }
    if (!user) { uid = null; S = { bills: [], incomes: [], compras: [], pessoas: [], paid: {}, membros: {}, sample: false }; render(); $('login').hidden = false; $('sync').textContent = 'Desconectado'; return; }
    uid = user.uid; $('login').hidden = true; $('sync').textContent = 'Carregando contas…';
    let criado = false;
    parar = fs.onSnapshot(ref, { includeMetadataChanges: true }, sn => {
      if (!sn.exists()) {
        if (sn.metadata.fromCache || criado) return; criado = true;
        // Primeira vez na nuvem: leva as contas que já estavam salvas neste aparelho (se não forem só exemplos).
        let ini = { bills: [], incomes: [], compras: [], pessoas: [], paid: {}, membros: {}, sample: false };
        try { const l = JSON.parse(localStorage.getItem('contas-local') || 'null'); if (l && !l.sample && Array.isArray(l.bills) && (l.bills.length || (l.incomes || []).length || (l.compras || []).length)) ini = { ...ini, bills: l.bills, paid: l.paid || {}, incomes: l.incomes || [], compras: l.compras || [], pessoas: l.pessoas || [] }; } catch (e) { }
        if (PREF.nome) ini.membros = { [uid]: PREF.nome };
        fs.setDoc(ref, ini, { merge: true }).then(() => { if (ini.bills.length) toast(`${ini.bills.length} contas deste aparelho foram para a nuvem`); }).catch(() => toast('Sem permissão. Confira as regras do Firebase.'));
        return;
      }
      const d = sn.data();
      S = { bills: Array.isArray(d.bills) ? d.bills : [], incomes: Array.isArray(d.incomes) ? d.incomes : [], compras: Array.isArray(d.compras) ? d.compras : [], pessoas: Array.isArray(d.pessoas) ? d.pessoas : [], paid: d.paid || {}, membros: d.membros || {}, sample: !!d.sample, vapid: d.vapid || null, push: d.push || {} };
      // Nome escolhido no modo local vira o nome desta pessoa na nuvem, se ainda não tiver um.
      if (PREF.nome && !(S.membros && S.membros[uid]) && !sn.metadata.fromCache) { S.membros = { ...S.membros, [uid]: PREF.nome }; F.updateDoc(ref, new F.FieldPath('membros', uid), PREF.nome).catch(() => { }); }
      render();
      $('sync').textContent = sn.metadata.fromCache ? 'Sem internet · mostrando o último salvo' : (sn.metadata.hasPendingWrites ? 'Salvando…' : 'Sincronizado');
    }, e => { $('sync').textContent = e && e.code === 'permission-denied' ? 'Sem acesso: e-mail não autorizado' : 'Erro de conexão'; });
  });
  const erros = { 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/invalid-email': 'E-mail inválido.', 'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco.', 'auth/network-request-failed': 'Sem internet.' };
  if (PREF.email) $('l-email').value = PREF.email; else if (PREF.email === null) $('l-lembra').checked = false;
  $('lform').onsubmit = async e => {
    e.preventDefault(); $('lerr').textContent = ''; $('lbtn').disabled = true; $('lbtn').textContent = 'Entrando…';
    try {
      await a.signInWithEmailAndPassword(auth, $('l-email').value.trim(), $('l-senha').value); $('l-senha').value = '';
      PREF.email = $('l-lembra').checked ? $('l-email').value.trim() : null; savePref();
    }
    catch (err) { $('lerr').textContent = erros[err.code] || 'Não foi possível entrar.'; }
    $('lbtn').disabled = false; $('lbtn').textContent = 'Entrar';
  };
  $('esqueci').onclick = async () => {
    const em = $('l-email').value.trim(); if (!em) { $('lerr').textContent = 'Digite seu e-mail acima primeiro.'; return; }
    try { await a.sendPasswordResetEmail(auth, em); $('lerr').textContent = 'Enviamos um link para redefinir a senha.'; }
    catch (err) { $('lerr').textContent = erros[err.code] || 'Não foi possível enviar.'; }
  };
  $('sair').onclick = () => a.signOut(auth); sairConta = () => a.signOut(auth);
}

if (PREF.trava && !DEMO) { travar(); desbloquear(true); } else liberar();
if (DEMO) {
  try { S = JSON.parse(sessionStorage.getItem('contas-demo') || 'null'); } catch (e) { S = null; }
  if (!S) { S = dadosDemo(); salvarLocal(); }
  modo = 'local'; document.body.classList.add('demo'); render(); $('sync').textContent = 'Demonstração · dados fictícios';
} else if (firebaseConfig && firebaseConfig.apiKey) {
  modo = 'nuvem'; render();
  iniciarNuvem().catch(() => { $('sync').textContent = 'Sem internet para conectar'; });
} else {
  modo = 'local'; carregarLocal(); render(); $('sync').textContent = 'Salvo neste aparelho';
}

// Atualização automática: procura versão nova ao abrir e ao voltar para o app; quando o
// service worker novo assume, recarrega uma vez para mostrar a versão nova na hora.
if ('serviceWorker' in navigator) {
  const tinha = !!navigator.serviceWorker.controller; let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => { }); });
  }).catch(() => { });
}
