#!/usr/bin/env node
/*
 * Joga partidas completas no navegador (Playwright + Chromium) e confere tudo.
 * Uso: node tests/partida.test.js
 * Screenshots em tests/screenshots/ (fora do git e do deploy).
 *
 * Por partida (3 níveis × desktop 1366x768 e celular 390x844):
 *  - caça às pistas: marca pistas (deixa 1 de fora), marca 1 trecho errado, erra 2 respostas
 *  - confere pontos, etiquetas da revelação, placa final e revisão
 * Extras: teclado, modo sem caça, movimento reduzido, contraste AA, zero link e zero rede externa.
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { MENSAGENS } = require('../js/mensagens.js');

const RAIZ = path.join(__dirname, '..');
const PRINTS = path.join(__dirname, 'screenshots');
fs.mkdirSync(PRINTS, { recursive: true });
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript; charset=utf-8' };
const porId = Object.fromEntries(MENSAGENS.map(m => [m.id, m]));
const RESPOSTAS_ERRADAS = [2, 6]; // rodadas em que a dupla de teste erra de propósito

function servidor() {
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(RAIZ, path.normalize(p));
      if (!f.startsWith(RAIZ)) { res.writeHead(403); return res.end(); }
      fs.readFile(f, (e, d) => {
        if (e) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' });
        res.end(d);
      });
    }).listen(0, () => ok(srv));
  });
}

// contraste WCAG: confere todo texto visível da tela
async function confereContraste(page, onde) {
  const ruins = await page.evaluate(() => {
    const lum = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const rgba = s => { const m = s.match(/[\d.]+/g).map(Number); return { c: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
    const fundo = el => {
      for (let e = el; e; e = e.parentElement) {
        const b = rgba(getComputedStyle(e).backgroundColor);
        if (b.a > 0.5) return b.c;
      }
      return [15, 26, 20];
    };
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const vistos = new Set();
    while (walker.nextNode()) {
      const n = walker.currentNode, el = n.parentElement;
      if (!n.textContent.trim() || vistos.has(el)) continue;
      vistos.add(el);
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      if (el.closest('button:disabled,[aria-hidden=true]')) continue; // desabilitado é isento (WCAG 1.4.3)
      const st = getComputedStyle(el);
      const fg = rgba(st.color).c, bg = fundo(el);
      const L1 = lum(fg), L2 = lum(bg);
      const r = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const px = parseFloat(st.fontSize), bold = Number(st.fontWeight) >= 700;
      const grande = px >= 24 || (bold && px >= 18.66);
      if (r < (grande ? 3 : 4.5)) out.push(`${r.toFixed(2)}:1 "${n.textContent.trim().slice(0, 40)}"`);
    }
    return out;
  });
  assert.deepStrictEqual(ruins, [], `contraste abaixo de AA em ${onde}: ${ruins.join(' | ')}`);
}

async function print(page, nome) {
  await page.waitForTimeout(750); // deixa as animações terminarem
  await page.screenshot({ path: path.join(PRINTS, nome + '.png') });
}

async function jogar(browser, base, nivel, vp, opcoes) {
  opcoes = opcoes || {};
  const caca = opcoes.caca !== false;
  const ctx = await browser.newContext({ viewport: vp.tamanho, deviceScaleFactor: 2, hasTouch: vp.toque, isMobile: vp.toque });
  const page = await ctx.newPage();
  const problemas = [];
  page.on('console', m => { if (m.type() === 'error') problemas.push('console: ' + m.text()); });
  page.on('pageerror', e => problemas.push('erro JS: ' + e.message));
  page.on('request', r => { if (!r.url().startsWith(base)) problemas.push('requisição externa: ' + r.url()); });

  await page.goto(`${base}/?seed=${nivel}${vp.nome}`);
  if (opcoes.prints) await print(page, `${vp.nome}-0-inicio`);
  await page.fill('#team', 'Dupla Teste');
  await page.click('#prof summary');
  await page.fill('#turma', '9b');
  if (!caca) await page.uncheck('#optCaca');
  await page.check(`input[name=nivel][value="${nivel}"]`);
  await page.click('#go');

  let esperado = 0, erros = 0;
  const canaisVistos = new Set(), idsVistos = new Set();
  for (let r = 0; r < 10; r++) {
    const id = await page.evaluate(() => __teste.mensagem());
    const m = porId[id];
    assert(m, 'mensagem desconhecida ' + id);
    assert.strictEqual(m.nivel, nivel, `${id} é de outro nível`);
    assert(!idsVistos.has(id), 'mensagem repetida na partida: ' + id); idsVistos.add(id);
    const pistas = await page.evaluate(() => __teste.pistas());
    const nTrechos = await page.evaluate(() => __teste.trechos());
    assert.strictEqual(pistas.length > 0, m.golpe, `${id}: golpe sem pista ou segura com pista`);
    assert.strictEqual(await page.locator('#msg a, #msg [href]').count(), 0, 'tem link clicável na mensagem');

    let marcadasPistas = 0, marcadasErradas = 0;
    if (caca) {
      // teclado na 1ª rodada: Enter marca, Enter de novo desmarca, foco visível
      if (r === 0) {
        const primeiro = page.locator('#msg .seg[role=button]').first();
        for (let t = 0; t < 15 && !(await primeiro.evaluate(e => e === document.activeElement)); t++) await page.keyboard.press('Tab');
        assert(await primeiro.evaluate(e => e === document.activeElement), 'Tab não chega no 1º trecho da mensagem');
        const contorno = await primeiro.evaluate(e => getComputedStyle(e).outlineStyle);
        assert.notStrictEqual(contorno, 'none', 'trecho focado sem contorno visível');
        await page.keyboard.press('Enter');
        assert.strictEqual(await primeiro.getAttribute('aria-pressed'), 'true');
        await page.keyboard.press('Enter');
        assert.strictEqual(await primeiro.getAttribute('aria-pressed'), 'false');
      }
      const alvo = pistas.length > 1 ? pistas.slice(0, -1) : pistas; // deixa 1 pista de fora
      for (const k of alvo) await page.click(`#msg .seg[data-i="${k}"]`);
      marcadasPistas = alvo.length;
      if (r === 1 || !m.golpe && r === 3) { // marcação errada de propósito
        const errado = [...Array(nTrechos).keys()].find(k => !pistas.includes(k));
        if (errado !== undefined) { await page.click(`#msg .seg[data-i="${errado}"]`); marcadasErradas = 1; }
      }
      assert.strictEqual(await page.textContent('#contador'), '🚩 Marcadas: ' + (marcadasPistas + marcadasErradas));
    } else {
      assert.strictEqual(await page.locator('#msg .seg[role=button]').count(), 0, 'sem caça os trechos não devem ser clicáveis');
    }
    if (opcoes.prints && r === 0) await print(page, `${vp.nome}-nivel${nivel}-1-caca`);

    const erra = RESPOSTAS_ERRADAS.includes(r);
    const chute = erra ? !m.golpe : m.golpe;
    await page.click(chute ? '#bBad' : '#bOk');
    if (erra) erros++;
    const pts = Math.max(0, (erra ? 0 : 10) + (caca ? 5 * marcadasPistas - 2 * marcadasErradas : 0));
    esperado += pts;
    assert.strictEqual(await page.evaluate(() => __teste.pontos()), esperado, `pontos errados na rodada ${r + 1} (${id})`);
    assert.strictEqual(await page.textContent('#score'), esperado + ' pts');

    // revelação: etiquetas batem com o que foi marcado
    if (caca) {
      assert.strictEqual(await page.locator('#msg .badge.b-ok').count(), marcadasPistas, id + ': etiquetas ✔');
      assert.strictEqual(await page.locator('#msg .badge.b-miss').count(), pistas.length - marcadasPistas, id + ': etiquetas 👀');
      assert.strictEqual(await page.locator('#msg .badge.b-x').count(), marcadasErradas, id + ': etiquetas ✖');
    } else {
      assert.strictEqual(await page.locator('#msg .badge.b-show').count(), pistas.length, id + ': pistas reveladas');
    }
    const fb = await page.textContent('#fb');
    assert(fb.includes(m.golpe ? 'GOLPE' : 'SEGURA'), 'feedback com resposta certa');
    assert(fb.includes(erra ? 'Errou' : 'Acertou'));

    if (opcoes.prints && (r === 0 || (m.golpe && !canaisVistos.has('fb')))) {
      await print(page, `${vp.nome}-nivel${nivel}-2-resposta${r === 0 ? '' : '-golpe'}`);
      if (r !== 0) canaisVistos.add('fb');
    }
    if (opcoes.printCanais && !opcoes.printCanais.has(m.canal)) {
      opcoes.printCanais.add(m.canal);
      await page.waitForTimeout(750);
      await page.locator('#msg').screenshot({ path: path.join(PRINTS, `canal-${m.canal}-${id}.png`) });
    }
    if (opcoes.contraste && r < 3) await confereContraste(page, `${vp.nome} nível ${nivel} rodada ${r + 1}`);
    await page.click('#next');
  }

  // tela final
  await page.waitForSelector('#end:not(.hide)');
  assert.strictEqual(await page.textContent('#pTurma'), '9B');
  assert.strictEqual(await page.textContent('#pDupla'), 'Dupla Teste');
  assert.strictEqual(await page.textContent('#pPts'), esperado + ' pts');
  assert(/Selo|Mestres/.test(await page.textContent('#pSelo')));
  assert.strictEqual(await page.locator('#revisao .rev').count(), erros, 'revisão lista só as erradas');
  assert.strictEqual(await page.locator('.regras li').count(), 5);
  if (opcoes.contraste) await confereContraste(page, `${vp.nome} final`);
  if (opcoes.prints) {
    await print(page, `${vp.nome}-nivel${nivel}-3-final`);
    await page.screenshot({ path: path.join(PRINTS, `${vp.nome}-nivel${nivel}-4-final-inteira.png`), fullPage: true });
  }
  // privacidade: nome da dupla não fica salvo
  const salvo = await page.evaluate(() => JSON.stringify(localStorage));
  assert(!salvo.includes('Dupla Teste'), 'nome da dupla foi salvo no navegador!');
  assert.deepStrictEqual(problemas, []);
  await ctx.close();
  return { esperado, erros };
}

(async () => {
  const srv = await servidor();
  const base = 'http://localhost:' + srv.address().port;
  const browser = await chromium.launch();
  const VPS = [
    { nome: 'desktop', tamanho: { width: 1366, height: 768 }, toque: false },
    { nome: 'celular', tamanho: { width: 390, height: 844 }, toque: true }
  ];
  const canais = new Set();
  let ok = 0;
  try {
    for (const vp of VPS) for (const nivel of [1, 2, 3]) {
      const r = await jogar(browser, base, nivel, vp, { prints: true, contraste: true, printCanais: vp.nome === 'desktop' ? canais : null });
      console.log(`✅ ${vp.nome} · nível ${nivel} · caça às pistas: ${r.esperado} pts, ${r.erros} erros revisados`);
      ok++;
    }
    // canais que não caíram nos sorteios acima: joga mais seeds até ver todos
    for (let s = 10; canais.size < 6 && s < 40; s++) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      for (const nivel of [1, 2, 3]) {
        await page.goto(`${base}/?seed=${s}`);
        await page.check(`input[name=nivel][value="${nivel}"]`);
        await page.click('#go');
        for (let r = 0; r < 10; r++) {
          const m = porId[await page.evaluate(() => __teste.mensagem())];
          if (!canais.has(m.canal)) {
            canais.add(m.canal);
            await page.click(m.golpe ? '#bBad' : '#bOk');
            await page.waitForTimeout(750);
            await page.locator('#msg').screenshot({ path: path.join(PRINTS, `canal-${m.canal}-${m.id}.png`) });
          } else await page.click(m.golpe ? '#bBad' : '#bOk');
          await page.click('#next');
        }
      }
      await ctx.close();
    }
    assert.strictEqual(canais.size, 6, 'não vi todos os canais');

    const semCaca = await jogar(browser, base, 1, VPS[0], { caca: false });
    assert.strictEqual(semCaca.esperado, 80);
    console.log('✅ modo sem caça às pistas: 80 pts (8 × 10)');
    ok++;

    // movimento reduzido: nenhuma animação
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    await page.goto(base + '/?seed=1');
    await page.click('#go');
    const anim = await page.evaluate(() => getComputedStyle(document.querySelector('#msg > *')).animationName);
    assert.strictEqual(anim, 'none', 'animação rodando com movimento reduzido');
    await page.click('#bBad');
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('#fb')).animationName), 'none');
    // som começa desligado
    assert.strictEqual(await page.getAttribute('#somBtn', 'aria-pressed'), 'false');
    await ctx.close();
    console.log('✅ movimento reduzido respeitado e som desligado por padrão');
    ok++;
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`\n🎉 ${ok} verificações de partida passaram. Prints em tests/screenshots/`);
})().catch(e => { console.error('❌', e.message); process.exit(1); });
