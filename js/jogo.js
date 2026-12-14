/*
 * Fluxo do jogo: sorteio por nível, caça às pistas, pontuação, revisão e placa da turma.
 * Nenhum dado sai do navegador. O nome da dupla fica só na memória (some ao fechar).
 * Só o código da turma é guardado no localStorage, para o(a) professor(a) não redigitar.
 */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var NOMES_NIVEL = { 1: '🟢 Fácil', 2: '🟡 Médio', 3: '🔴 Difícil' };
  var PTS_ACERTO = 10, PTS_PISTA = 5, PTS_MARCA_ERRADA = 2, QTD_GOLPES = 6, QTD_SEGURAS = 4;
  var RE_PISTA = /\[\[([^|\]]+)\|(\w+)\]\]/g;

  /* ---------- sorteio (com ?seed=N fica reproduzível, útil pra testes) ---------- */
  var params = new URLSearchParams(location.search);
  var seed = params.get('seed');
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var rnd = seed !== null ? mulberry(hash(seed)) : Math.random;
  function embaralha(a) {
    for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)); var x = a[k]; a[k] = a[j]; a[j] = x; }
    return a;
  }
  function sortear(nivel) {
    var doNivel = MENSAGENS.filter(function (m) { return m.nivel === nivel; });
    var golpes = embaralha(doNivel.filter(function (m) { return m.golpe; })).slice(0, QTD_GOLPES);
    var seguras = embaralha(doNivel.filter(function (m) { return !m.golpe; })).slice(0, QTD_SEGURAS);
    return embaralha(golpes.concat(seguras));
  }

  /* ---------- estado ---------- */
  var S = { nivel: 1, caca: true, dupla: '', turma: '', fila: [], i: 0, pts: 0, rodadas: [], trechos: [], marcadas: null, respondida: false };

  function mostra(id) {
    ['start', 'game', 'end'].forEach(function (s) { $('#' + s).classList.toggle('hide', s !== id); });
    $('#wrap').classList.toggle('largo', id === 'game');
    window.scrollTo(0, 0);
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function pistasDe(m) {
    var out = [];
    ['de', 'info', 'assunto', 'url', 'titulo', 'corpo', 'scan'].forEach(function (k) {
      if (!m[k]) return;
      String(m[k]).replace(RE_PISTA, function (_, t, tipo) { if (tipo !== 'linkok') out.push({ t: t, tipo: tipo }); });
    });
    return out;
  }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

  /* ---------- tela inicial ---------- */
  try { $('#turma').value = localStorage.getItem('cp_turma') || ''; } catch (e) { /* navegador sem localStorage */ }
  $('#turma').addEventListener('input', function () {
    try { localStorage.setItem('cp_turma', this.value.trim().toUpperCase()); } catch (e) { /* ok */ }
  });
  document.querySelectorAll('input[name=nivel]').forEach(function (r) {
    r.addEventListener('change', function () {
      document.querySelectorAll('.nivel-op').forEach(function (l) { l.classList.toggle('sel', l.contains(document.querySelector('input[name=nivel]:checked'))); });
    });
  });
  function sincronizaSom(v) {
    Efeitos.setSom(v);
    $('#optSom').checked = v;
    $('#somBtn').setAttribute('aria-pressed', String(v));
    $('#somBtn').textContent = v ? '🔊 Som' : '🔇 Som';
  }
  $('#optSom').addEventListener('change', function () { sincronizaSom(this.checked); });
  $('#somBtn').addEventListener('click', function () { sincronizaSom(!Efeitos.somLigado()); });
  $('#team').addEventListener('keydown', function (e) { if (e.key === 'Enter') iniciar(); });

  function iniciar() {
    S.dupla = $('#team').value.trim() || 'Dupla sem nome';
    S.turma = $('#turma').value.trim().toUpperCase();
    S.nivel = Number(document.querySelector('input[name=nivel]:checked').value);
    S.caca = $('#optCaca').checked;
    S.fila = sortear(S.nivel);
    S.i = 0; S.pts = 0; S.rodadas = [];
    mostra('game');
    desenhar();
  }

  /* ---------- rodada ---------- */
  function desenhar() {
    var m = S.fila[S.i];
    S.marcadas = new Set();
    S.respondida = false;
    $('#game').classList.remove('respondida');
    $('#count').textContent = 'Mensagem ' + (S.i + 1) + ' de ' + S.fila.length;
    $('#nivelPill').textContent = NOMES_NIVEL[S.nivel];
    $('#score').textContent = S.pts + ' pts';
    $('#prog').style.width = (S.i / S.fila.length * 100) + '%';
    $('#chan').textContent = CANAIS[m.canal];

    var ctx = $('#ctx');
    ctx.textContent = '';
    ctx.classList.toggle('hide', !m.contexto);
    if (m.contexto) ctx.append(el('b', null, '📍 Situação: '), m.contexto);

    S.trechos = Canais.desenhar(m, $('#msg'), { caca: S.caca });
    Efeitos.anima($('#msg').firstElementChild, 'novo');
    if (S.caca) S.trechos.forEach(function (t, k) {
      t.el.addEventListener('click', function () { marcar(k); });
      t.el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); marcar(k); }
      });
    });
    $('#cacaBox').classList.toggle('hide', !S.caca);
    atualizaContador();
    $('#fb').classList.add('hide');
    $('#next').classList.add('hide');
    $('#bBad').disabled = $('#bOk').disabled = false;
    $('#bBad').classList.remove('esc'); $('#bOk').classList.remove('esc');
  }

  function atualizaContador() {
    $('#contador').textContent = '🚩 Marcadas: ' + S.marcadas.size;
  }

  function marcar(k) {
    if (S.respondida) return;
    var t = S.trechos[k];
    if (S.marcadas.has(k)) S.marcadas.delete(k); else S.marcadas.add(k);
    t.el.setAttribute('aria-pressed', String(S.marcadas.has(k)));
    atualizaContador();
    Efeitos.som('marca');
  }

  function responder(chuteGolpe) {
    if (S.respondida) return;
    S.respondida = true;
    $('#game').classList.add('respondida');
    var m = S.fila[S.i];
    var certo = chuteGolpe === m.golpe;
    var totalPistas = 0, achadas = 0, erradas = 0;
    S.trechos.forEach(function (t, k) {
      var marcado = S.marcadas.has(k);
      if (t.tipo) { totalPistas++; if (marcado) achadas++; } else if (marcado) erradas++;
    });
    var bonus = S.caca ? PTS_PISTA * achadas - PTS_MARCA_ERRADA * erradas : 0;
    var pts = Math.max(0, (certo ? PTS_ACERTO : 0) + bonus);
    S.pts += pts;
    S.rodadas.push({
      m: m, resposta: chuteGolpe, certo: certo, achadas: achadas, totalPistas: totalPistas, erradas: erradas,
      pts: pts, max: PTS_ACERTO + (S.caca ? PTS_PISTA * totalPistas : 0)
    });

    revelar();
    $('#bBad').disabled = $('#bOk').disabled = true;
    $(chuteGolpe ? '#bBad' : '#bOk').classList.add('esc');
    feedback(m, certo, totalPistas, achadas, erradas, pts);
    $('#score').textContent = S.pts + ' pts';
    Efeitos.anima($('#score'), 'pop');
    Efeitos.anima($('#msg').firstElementChild, certo ? 'anim-acerto' : 'anim-erro');
    Efeitos.som(certo ? 'acerto' : 'erro');
    $('#next').textContent = S.i === S.fila.length - 1 ? 'Ver resultado 🏁' : 'Próxima mensagem →';
    $('#next').classList.remove('hide');
    var fb = $('#fb');
    fb.focus({ preventScroll: true });
    if (window.innerWidth < 980) fb.scrollIntoView({ block: 'nearest' });
  }

  // depois de responder: mostra pistas achadas, as que faltaram e as marcações erradas
  function revelar() {
    S.trechos.forEach(function (t, k) {
      var e = t.el, marcado = S.marcadas.has(k), cls = null, txt = null, bcls = null;
      e.removeAttribute('role'); e.removeAttribute('tabindex'); e.removeAttribute('aria-pressed');
      if (t.tipo) {
        var info = TIPOS_PISTA[t.tipo];
        if (!S.caca) { cls = 'r-show'; bcls = 'b-show'; txt = info.icone + ' ' + info.nome; }
        else if (marcado) { cls = 'r-ok'; bcls = 'b-ok'; txt = '✔ ' + info.icone + ' ' + info.nome; }
        else { cls = 'r-miss'; bcls = 'b-miss'; txt = '👀 Faltou: ' + info.icone + ' ' + info.nome; }
      } else if (marcado) { cls = 'r-x'; bcls = 'b-x'; txt = '✖ não era pista'; }
      if (cls) { e.classList.add(cls); e.after(el('span', 'badge ' + bcls, txt)); }
    });
  }

  function feedback(m, certo, totalPistas, achadas, erradas, pts) {
    var fb = $('#fb');
    fb.className = 'fb ' + (certo ? 'right' : 'wrong');
    fb.textContent = '';
    fb.appendChild(el('h3', null, certo ? '✅ Acertou!' : '❌ Errou!'));
    fb.appendChild(el('p', null, 'Essa mensagem é ' + (m.golpe ? 'GOLPE 🚩' : 'SEGURA ✅')));

    var conta = el('div', 'conta');
    conta.appendChild(el('span', null, certo ? '+10 resposta certa' : '+0 resposta'));
    if (S.caca && totalPistas) conta.appendChild(el('span', null, '🔍 ' + achadas + ' de ' + plural(totalPistas, 'pista', 'pistas') + ': +' + PTS_PISTA * achadas));
    if (S.caca && erradas) conta.appendChild(el('span', null, '✖ ' + plural(erradas, 'marcação errada', 'marcações erradas') + ': −' + PTS_MARCA_ERRADA * erradas));
    conta.appendChild(el('span', null, '= +' + pts + ' nesta rodada'));
    fb.appendChild(conta);

    if (S.caca && totalPistas) fb.appendChild(el('p', 'legenda', 'Na mensagem: ✔ = vocês acharam · 👀 = faltou achar · ✖ = não era pista'));
    else if (S.caca && erradas) fb.appendChild(el('p', 'legenda', '✖ = vocês marcaram, mas não era pista. Nem tudo é golpe!'));

    var ul = el('ul');
    m.dicas.forEach(function (d) { ul.appendChild(el('li', null, d)); });
    fb.appendChild(ul);
  }

  function proxima() {
    S.i++;
    if (S.i < S.fila.length) { desenhar(); window.scrollTo(0, 0); var c = $('#msg .seg[role=button]'); if (document.activeElement === $('#next') && c) c.focus({ preventScroll: true }); }
    else fim();
  }

  /* ---------- final ---------- */
  function selo(r) {
    if (r >= 0.9) return '🏆 Mestres da Caçada';
    if (r >= 0.75) return '🥇 Selo Ouro';
    if (r >= 0.5) return '🥈 Selo Prata';
    return '🥉 Selo Bronze';
  }

  function fim() {
    mostra('end');
    var max = 0, acertos = 0, achadas = 0, totalPistas = 0;
    S.rodadas.forEach(function (r) { max += r.max; if (r.certo) acertos++; achadas += r.achadas; totalPistas += r.totalPistas; });
    var razao = max ? S.pts / max : 0;

    $('#pTurma').textContent = S.turma || '—';
    $('#pDupla').textContent = S.dupla;
    $('#pNivel').textContent = NOMES_NIVEL[S.nivel] + (S.caca ? ' · caça às pistas' : '');
    $('#pPts').textContent = S.pts;
    $('#pPts').appendChild(el('small', null, ' pts'));
    $('#pSelo').textContent = selo(razao);
    var st = $('#pStats');
    st.textContent = '';
    st.appendChild(el('span', null, '✅ ' + acertos + '/' + S.rodadas.length + ' acertos'));
    if (S.caca) st.appendChild(el('span', null, '🔍 ' + achadas + '/' + totalPistas + ' pistas'));

    var rev = $('#revisao');
    rev.textContent = '';
    var erros = S.rodadas.filter(function (r) { return !r.certo; });
    if (!erros.length) {
      rev.appendChild(el('p', 'zero-erro', 'Zero erros! 🏆 Vocês não caíram em nenhuma. Agora ensinem alguém da família a fazer o mesmo.'));
    }
    erros.forEach(function (r) {
      var m = r.m, card = el('div', 'rev');
      var topo = el('div', 'rev-topo');
      topo.append(el('span', 'tag ' + (m.golpe ? 'golpe' : 'seguro'), m.golpe ? 'Era GOLPE 🚩' : 'Era SEGURA ✅'), el('span', 'ch', CANAIS[m.canal]));
      topo.appendChild(el('b', null, Canais.semMarcas(m.canal === 'web' ? m.url : m.de)));
      card.appendChild(topo);
      var resumo = Canais.semMarcas(m.assunto || m.titulo || m.corpo).replace(/\s+/g, ' ');
      if (resumo.length > 120) resumo = resumo.slice(0, 120).replace(/\s+\S*$/, '') + '…'; // corta entre palavras
      card.appendChild(el('p', 'rev-resumo', '“' + resumo + '”'));
      card.appendChild(el('p', null, 'Vocês responderam: ' + (r.resposta ? 'Golpe' : 'Seguro') + '.'));
      var ul = el('ul');
      pistasDe(m).forEach(function (p) {
        var i = TIPOS_PISTA[p.tipo];
        ul.appendChild(el('li', null, i.icone + ' ' + i.nome + ': “' + p.t + '”'));
      });
      m.dicas.forEach(function (d) { ul.appendChild(el('li', null, d)); });
      card.appendChild(ul);
      rev.appendChild(card);
    });

    Efeitos.som('fim');
    var placa = $('#placa');
    placa.tabIndex = -1;
    placa.focus({ preventScroll: true });
  }

  $('#go').addEventListener('click', iniciar);
  $('#bBad').addEventListener('click', function () { responder(true); });
  $('#bOk').addEventListener('click', function () { responder(false); });
  $('#next').addEventListener('click', proxima);
  $('#again').addEventListener('click', iniciar);
  $('#inicio').addEventListener('click', function () { mostra('start'); });

  // ganchos só para os testes automáticos (ativos apenas com ?seed=)
  if (seed !== null) {
    window.__teste = {
      mensagem: function () { return S.fila[S.i] && S.fila[S.i].id; },
      pistas: function () { return S.trechos.map(function (t, k) { return t.tipo ? k : -1; }).filter(function (k) { return k >= 0; }); },
      trechos: function () { return S.trechos.length; },
      pontos: function () { return S.pts; }
    };
  }
})();
