// Lembretes de vencimento (Web Push). Roda todo dia pelo GitHub Actions (.github/workflows/lembretes.yml).
// Lê casas/{CASA} no Firestore com a conta de serviço (segredo FIREBASE_SA) e avisa cada aparelho
// cadastrado em `push`: contas não pagas que vencem hoje e, se o aparelho pediu, daqui a N dias.
// As chaves VAPID ficam no próprio documento (`vapid`), criadas pelo app na primeira ativação.
import admin from 'firebase-admin';
import webpush from 'web-push';

const TESTE = process.env.TESTE === 'true';
const CASA = process.env.CASA || 'principal';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)) });
const ref = admin.firestore().doc('casas/' + CASA);
const d = (await ref.get()).data() || {};
if (!d.vapid || !d.push || !Object.keys(d.push).length) { console.log('Nenhum aparelho com notificações ativadas.'); process.exit(0); }
webpush.setVapidDetails('https://lucasjmarinho.github.io/contas-do-mes/', d.vapid.pub, d.vapid.priv);

const pad = n => String(n).padStart(2, '0');
const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const ymOf = (y, m) => y + '-' + pad(m + 1);
const isRec = b => b.rec !== false;
const visivel = (b, ym) => isRec(b) ? ((!b.start || b.start <= ym) && (!b.from || b.from <= ym) && (!b.end || ym <= b.end)) : b.ym === ym;
const hoje = new Date(); hoje.setHours(0, 0, 0, 0);   // TZ=America/Sao_Paulo no workflow
const hojeStr = hoje.getFullYear() + '-' + pad(hoje.getMonth() + 1) + '-' + pad(hoje.getDate());

// Contas não pagas que vencem na data `dt`.
function vencem(dt) {
  const y = dt.getFullYear(), m = dt.getMonth(), ym = ymOf(y, m), n = dim(y, m);
  return (d.bills || []).filter(b => visivel(b, ym) && Math.min(b.day, n) === dt.getDate() && !(d.paid && d.paid[ym] && d.paid[ym][b.id]))
    .map(b => ({ name: b.name, amount: b.vals && typeof b.vals[ym] === 'number' ? b.vals[ym] : b.amount }));
}
// Entradas pontuais cuja data chegou e ainda não foram confirmadas no app ("Recebeu?").
const aConfirmar = (d.incomes || []).filter(b => b.rec === false && !b.rcb && b.ym && b.adiado !== hojeStr && (() => {
  const [y, m] = b.ym.split('-').map(Number); return new Date(y, m - 1, Math.min(b.day, dim(y, m - 1))) <= hoje; })());
const nomes = l => l.length <= 3 ? l.map(b => b.name).join(', ').replace(/, ([^,]*)$/, ' e $1') : l.slice(0, 2).map(b => b.name).join(', ') + ` e mais ${l.length - 2}`;
const soma = l => brl(l.reduce((a, b) => a + b.amount, 0));

function mensagem(aviso) {
  if (TESTE) return { title: 'Notificações funcionando ✓', body: 'Você vai receber os lembretes de vencimento por volta das 9h.', tag: 'teste' };
  const h = vencem(hoje), partes = [];
  let ant = [];
  if (aviso > 0) { const f = new Date(hoje); f.setDate(f.getDate() + aviso); ant = vencem(f); }
  const rc = aConfirmar;
  if (!h.length && !ant.length && !rc.length) return null;
  const quando = aviso === 1 ? 'amanhã' : `em ${aviso} dias`;
  if (h.length) partes.push(`Hoje: ${soma(h)}.`);
  if (ant.length) partes.push(`${h.length ? 'E ' + quando + ': ' + nomes(ant) + ', ' : ''}${soma(ant)}.`);
  if (rc.length) partes.push(h.length || ant.length ? `E recebeu ${nomes(rc)} (${soma(rc)})? Confirme no app.` : `${soma(rc)} ${rc.length > 1 ? 'eram' : 'era'} para cair até hoje. Toque para confirmar se recebeu.`);
  const title = h.length ? `Vence hoje: ${nomes(h)}` : ant.length ? `Vence ${quando}: ${nomes(ant)}` : `Recebeu ${nomes(rc)}?`;
  return { title, body: partes.join(' ') + (rc.length ? '' : ' Toque para abrir.'), tag: 'venc-' + hojeStr };
}

const atual = {};
for (const [dev, p] of Object.entries(d.push)) {
  if (!p || !p.sub) continue;
  if (!TESTE && p.ult === hojeStr) { console.log(dev, 'já avisado hoje'); continue; }
  const msg = mensagem(+p.aviso || 0);
  if (!msg) { console.log(dev, 'nada vence'); continue; }
  try {
    await webpush.sendNotification(p.sub, JSON.stringify({ ...msg, url: './' }), { TTL: 6 * 3600, urgency: 'high' });
    console.log(dev, 'enviado:', msg.title);
    if (!TESTE) atual[`push.${dev}.ult`] = hojeStr;
  } catch (e) {
    console.log(dev, 'falhou', e.statusCode || e.message);
    if (e.statusCode === 404 || e.statusCode === 410) atual[`push.${dev}`] = admin.firestore.FieldValue.delete();   // aparelho desinstalou ou desativou
  }
}
if (Object.keys(atual).length) await ref.update(atual);
