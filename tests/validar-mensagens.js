#!/usr/bin/env node
/*
 * Confere o banco de mensagens: resposta certa, pistas coerentes,
 * equilíbrio golpe/seguro por nível e SÓ marcas e domínios fictícios.
 * Uso: node tests/validar-mensagens.js
 */
const fs = require('fs');
const path = require('path');
const { MENSAGENS, TIPOS_PISTA, CANAIS } = require('../js/mensagens.js');

const erros = [];
const erro = (id, txt) => erros.push(`[${id}] ${txt}`);

// Marcas, bancos, órgãos e apps REAIS que não podem aparecer no conteúdo do jogo.
const PROIBIDAS = [
  'whatsapp', 'instagram', 'facebook', 'tiktok', 'telegram', 'twitter', 'youtube', 'discord', 'google', 'gmail',
  'microsoft', 'outlook', 'hotmail', 'apple', 'iphone', 'samsung', 'netflix', 'spotify', 'amazon', 'shopee',
  'mercado livre', 'mercadolivre', 'magalu', 'magazine luiza', 'americanas', 'casas bahia', 'aliexpress', 'shein',
  'correios', 'sedex', 'receita federal', 'gov.br', 'serasa', 'detran', 'inss', 'caixa econômica', 'banco do brasil',
  'itaú', 'itau', 'bradesco', 'santander', 'nubank', 'inter ', 'picpay', 'mercado pago', 'ifood', 'uber', ' 99 ',
  'roblox', 'minecraft', 'fortnite', 'free fire', 'garena', 'steam', 'playstation', 'xbox', 'nintendo', 'league of legends',
  'sala de aula', 'classroom', 'sp.gov', '.gov', 'claro', 'vivo', ' tim ', 'oi fibra'
];
const EXTENSOES_ARQUIVO = ['exe', 'pdf', 'apk', 'zip'];

const RE_PISTA = /\[\[([^|\]]+)\|(\w+)\]\]/g;
const camposTexto = m => ['de', 'info', 'assunto', 'url', 'titulo', 'corpo', 'scan', 'contexto']
  .filter(k => m[k]).map(k => [k, m[k]]).concat((m.campos || []).map(c => ['campos', c]));

const obrigatorios = {
  sms: ['de', 'corpo'], chat: ['de', 'corpo'], email: ['de', 'info', 'assunto', 'corpo'],
  dm: ['de', 'corpo'], web: ['url', 'titulo', 'corpo'], qr: ['de', 'corpo', 'scan']
};

const ids = new Set();
for (const m of MENSAGENS) {
  const id = m.id || '(sem id)';
  if (ids.has(id)) erro(id, 'id repetido'); ids.add(id);
  if (![1, 2, 3].includes(m.nivel)) erro(id, 'nível precisa ser 1, 2 ou 3');
  if (!CANAIS[m.canal]) erro(id, 'canal inválido: ' + m.canal);
  if (typeof m.golpe !== 'boolean') erro(id, 'falta a resposta certa (golpe: true/false)');
  for (const k of obrigatorios[m.canal] || []) if (!m[k]) erro(id, `canal ${m.canal} precisa do campo "${k}"`);
  if (!Array.isArray(m.dicas) || m.dicas.length < 2) erro(id, 'precisa de pelo menos 2 dicas');

  let pistas = 0;
  for (const [campo, txt] of camposTexto(m)) {
    if (campo === 'contexto' && txt.includes('[[')) erro(id, 'contexto não pode ter pista (não é clicável)');
    if (campo === 'campos' && txt.includes('[[')) erro(id, 'campos de formulário não podem ter pista');
    if ((txt.match(/\[\[/g) || []).length !== (txt.match(RE_PISTA) || []).length) erro(id, `marcador malformado em ${campo}`);
    for (const [, trecho, tipo] of txt.matchAll(RE_PISTA)) {
      if (tipo === 'linkok') continue;
      if (!TIPOS_PISTA[tipo]) erro(id, `tipo de pista desconhecido "${tipo}"`);
      if (trecho.trim().length < 3) erro(id, `pista curta demais: "${trecho}"`);
      pistas++;
    }
    // domínios: tudo que parecer endereço precisa terminar em .exemplo ou .test
    const limpo = txt.replace(RE_PISTA, '$1');
    for (const [dom] of limpo.matchAll(/[a-z0-9@._-]*[a-z0-9-]\.[a-z]{2,}[a-z0-9./?=_-]*/gi)) {
      if (dom.startsWith('@')) continue; // @perfil de rede social, não é domínio
      const host = dom.replace(/^.*@/, '').replace(/^https?:\/\//, '').split(/[/?]/)[0].replace(/\.$/, '');
      const tld = host.split('.').pop().toLowerCase();
      if (EXTENSOES_ARQUIVO.includes(tld)) continue;
      if (/^\d/.test(tld)) continue;
      if (!['exemplo', 'test'].includes(tld)) erro(id, `domínio que pode ser real: "${host}" (use .exemplo ou .test)`);
    }
    const baixo = ' ' + limpo.toLowerCase() + ' ';
    for (const marca of PROIBIDAS) if (baixo.includes(marca)) erro(id, `marca real "${marca.trim()}" em ${campo}`);
  }
  if (m.golpe === true && pistas < 2) erro(id, 'golpe precisa de pelo menos 2 pistas clicáveis');
  if (m.golpe === false && pistas > 0) erro(id, 'mensagem segura não pode ter pista marcada');
  if (m.canal === 'web' && m.golpe === false && !/^https:\/\//.test(m.url)) erro(id, 'site seguro deve usar https');
}

// equilíbrio
const total = MENSAGENS.length, golpes = MENSAGENS.filter(m => m.golpe).length;
if (total < 30) erro('banco', `só ${total} mensagens (mínimo 30)`);
const pct = golpes / total;
if (pct < 0.55 || pct > 0.65) erro('banco', `proporção de golpes ${(pct * 100).toFixed(0)}% (alvo ~60%)`);
for (const n of [1, 2, 3]) {
  const doNivel = MENSAGENS.filter(m => m.nivel === n);
  const g = doNivel.filter(m => m.golpe).length, s = doNivel.length - g;
  if (g < 6 || s < 4) erro('nível ' + n, `precisa de 6+ golpes e 4+ seguras para sortear 10 (tem ${g}/${s})`);
}

// o código do jogo também não pode ter links externos nem marcas reais visíveis
const raiz = path.join(__dirname, '..');
for (const arq of ['index.html', 'js/jogo.js']) {
  const p = path.join(raiz, arq);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  if (/href\s*=\s*["']https?:/i.test(src) || /src\s*=\s*["']https?:/i.test(src)) erro(arq, 'tem link ou recurso externo');
  if (/<a\s/i.test(src)) erro(arq, 'tem elemento <a> (nenhum link pode ser clicável)');
}

const porNivel = [1, 2, 3].map(n => {
  const d = MENSAGENS.filter(m => m.nivel === n);
  return `nível ${n}: ${d.length} (${d.filter(m => m.golpe).length} golpes / ${d.filter(m => !m.golpe).length} seguras)`;
}).join(' · ');
console.log(`Banco: ${total} mensagens, ${golpes} golpes (${(pct * 100).toFixed(0)}%) · ${porNivel}`);
const porCanal = Object.keys(CANAIS).map(c => `${c}: ${MENSAGENS.filter(m => m.canal === c).length}`).join(', ');
console.log('Canais: ' + porCanal);
if (erros.length) { console.error('\n❌ Problemas encontrados:\n' + erros.join('\n')); process.exit(1); }
console.log('✅ Banco de mensagens OK');
