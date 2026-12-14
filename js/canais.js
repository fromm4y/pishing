/*
 * Desenha uma mensagem no visual do canal (SMS, chat, e-mail, DM, navegador, QR).
 * Todo o texto vira "trechos" clicáveis, pistas ou não, para a caça não ficar óbvia.
 * Nada aqui cria link de verdade: endereços são só texto estilizado.
 */
var Canais = (function () {
  'use strict';
  var RE_PISTA = /\[\[([^|\]]+)\|(\w+)\]\]/g;
  var TEM_LETRA = /[A-Za-zÀ-ÿ0-9]/;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function semMarcas(txt) { return String(txt || '').replace(RE_PISTA, '$1'); }

  function partes(txt) {
    var out = [], ultimo = 0, m;
    RE_PISTA.lastIndex = 0;
    while ((m = RE_PISTA.exec(txt))) {
      if (m.index > ultimo) out.push({ t: txt.slice(ultimo, m.index) });
      out.push({ t: m[1], tipo: m[2] });
      ultimo = m.index + m[0].length;
    }
    if (ultimo < txt.length) out.push({ t: txt.slice(ultimo) });
    return out;
  }

  function novoTrecho(ctx, texto, tipo) {
    var s = el('span', 'seg' + (tipo === 'link' || tipo === 'linkok' ? ' lnk' : ''), texto);
    var pista = tipo && tipo !== 'linkok' ? tipo : null;
    if (ctx.caca) {
      s.tabIndex = 0;
      s.setAttribute('role', 'button');
      s.setAttribute('aria-pressed', 'false');
    }
    s.dataset.i = ctx.trechos.length;
    ctx.trechos.push({ el: s, tipo: pista });
    return s;
  }

  // modo 'campo': cada pedaço vira 1 trecho; modo 'frase': quebra em frases e linhas
  function texto(pai, txt, ctx, modo) {
    partes(String(txt || '')).forEach(function (p) {
      if (p.tipo) { pai.appendChild(novoTrecho(ctx, p.t, p.tipo)); return; }
      var linhas = modo === 'frase' ? p.t.split('\n') : [p.t];
      linhas.forEach(function (linha, li) {
        if (li > 0) pai.appendChild(document.createElement('br'));
        if (/^\s/.test(linha)) pai.appendChild(document.createTextNode(' '));
        var pedacos = modo === 'frase' ? linha.trim().split(/(?<=[.!?…])\s+/) : [linha.trim()];
        pedacos.filter(Boolean).forEach(function (f, k) {
          if (k > 0) pai.appendChild(document.createTextNode(' '));
          pai.appendChild(TEM_LETRA.test(f) ? novoTrecho(ctx, f, null) : document.createTextNode(f));
        });
        if (/\s$/.test(linha) && linha.trim()) pai.appendChild(document.createTextNode(' '));
      });
    });
    return pai;
  }

  function avatar(nome, cls) {
    var letra = (semMarcas(nome).match(/[A-Za-zÀ-ÿ0-9]/) || ['?'])[0].toUpperCase();
    var a = el('div', 'av ' + (cls || ''), letra);
    a.setAttribute('aria-hidden', 'true');
    return a;
  }

  function cabecalho(m, ctx, cls, avCls) {
    var hd = el('div', cls);
    var t = el('div', 'quem');
    t.appendChild(texto(el('div', 'nome'), m.de, ctx, 'campo'));
    if (m.info) t.appendChild(texto(el('div', 'sub'), m.info, ctx, 'campo'));
    hd.append(avatar(m.de, avCls), t);
    return hd;
  }

  function baloes(m, ctx, cls) {
    var conv = el('div', 'conv');
    String(m.corpo).split(/\n\n+/).forEach(function (b) {
      conv.appendChild(texto(el('div', 'bal ' + cls), b, ctx, 'frase'));
    });
    conv.appendChild(el('div', 'hora', 'agora'));
    return conv;
  }

  var desenhos = {
    sms: function (m, ctx) {
      var c = el('div', 'tela sms');
      c.append(cabecalho(m, ctx, 'tela-topo', 'av-sms'), baloes(m, ctx, 'in'));
      return c;
    },
    chat: function (m, ctx) {
      var c = el('div', 'tela chat');
      c.append(cabecalho(m, ctx, 'tela-topo', 'av-chat'), baloes(m, ctx, 'in'));
      return c;
    },
    dm: function (m, ctx) {
      var c = el('div', 'tela dm');
      c.append(cabecalho(m, ctx, 'tela-topo', 'av-dm'), baloes(m, ctx, 'in'));
      return c;
    },
    email: function (m, ctx) {
      var c = el('div', 'mail');
      var de = el('div', 'mail-linha');
      de.appendChild(el('span', 'rot', 'De:'));
      de.appendChild(texto(el('span', 'mail-nome'), m.de, ctx, 'campo'));
      var end = el('span', 'mail-end');
      end.append('<', texto(el('span'), m.info, ctx, 'campo'), '>');
      de.appendChild(end);
      var para = el('div', 'mail-linha');
      para.append(el('span', 'rot', 'Para:'), 'você');
      var assunto = el('div', 'mail-assunto');
      assunto.appendChild(el('span', 'rot', 'Assunto:'));
      texto(assunto, m.assunto, ctx, 'campo');
      c.append(de, para, assunto, texto(el('div', 'mail-corpo'), m.corpo, ctx, 'frase'));
      return c;
    },
    web: function (m, ctx) {
      var seguro = /^https:\/\//.test(semMarcas(m.url));
      var c = el('div', 'nav');
      var barra = el('div', 'nav-barra');
      var bolas = el('span', 'nav-bolas'); bolas.setAttribute('aria-hidden', 'true');
      var end = el('div', 'nav-end');
      end.appendChild(el('span', 'cad ' + (seguro ? 'ok' : 'nao'), seguro ? '🔒' : '⚠️ Não seguro'));
      if (seguro) end.lastChild.setAttribute('aria-label', 'Cadeado: conexão protegida');
      texto(end, m.url, ctx, 'campo');
      barra.append(bolas, end);
      var pag = el('div', 'pagina');
      pag.appendChild(texto(el('div', 'pag-titulo'), m.titulo, ctx, 'frase'));
      pag.appendChild(texto(el('p', 'pag-corpo'), m.corpo, ctx, 'frase'));
      (m.campos || []).forEach(function (rot) {
        var f = el('div', 'falso-campo');
        f.append(el('span', 'falso-rot', rot), el('span', 'falso-input'));
        pag.appendChild(f);
      });
      var b = el('div', 'falso-botao', 'Continuar'); b.setAttribute('aria-hidden', 'true');
      pag.appendChild(b);
      c.append(barra, pag);
      return c;
    },
    qr: function (m, ctx) {
      var c = el('div', 'qr');
      var local = el('div', 'qr-local');
      local.append('📍 ');
      texto(local, m.de, ctx, 'campo');
      var cartaz = el('div', 'cartaz');
      cartaz.append(texto(el('p', 'cartaz-txt'), m.corpo, ctx, 'frase'), desenhoQR(m.id));
      var scan = el('div', 'qr-scan');
      scan.append(el('div', 'qr-scan-rot', '📱 Ao escanear, o celular mostra:'), texto(el('div', 'qr-scan-txt'), m.scan, ctx, 'campo'));
      c.append(local, cartaz, scan);
      return c;
    }
  };

  // QR de enfeite: parece um QR, mas NÃO é um código válido (não leva a lugar nenhum)
  function desenhoQR(semente) {
    var N = 25, ns = 'http://www.w3.org/2000/svg';
    var h = 0; for (var k = 0; k < semente.length; k++) h = (h * 31 + semente.charCodeAt(k)) >>> 0;
    var rnd = function () { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + N + ' ' + N);
    svg.setAttribute('class', 'qr-svg');
    svg.setAttribute('aria-hidden', 'true');
    var olho = function (x, y) { return x >= 0 && x < 7 && y >= 0 && y < 7; };
    var dentroOlho = function (x, y) { return olho(x, y) || olho(x - (N - 7), y) || olho(x, y - (N - 7)); };
    var pinta = function (x, y) {
      var r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', 1); r.setAttribute('height', 1);
      svg.appendChild(r);
    };
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      if (dentroOlho(x, y)) {
        var lx = x >= N - 7 ? x - (N - 7) : x, ly = y >= N - 7 ? y - (N - 7) : y;
        var borda = lx === 0 || lx === 6 || ly === 0 || ly === 6, miolo = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
        if (borda || miolo) pinta(x, y);
      } else if (rnd() < 0.45) pinta(x, y);
    }
    return svg;
  }

  function desenhar(m, alvo, opcoes) {
    var ctx = { caca: !!(opcoes && opcoes.caca), trechos: [] };
    alvo.innerHTML = '';
    var card = desenhos[m.canal](m, ctx);
    card.dataset.id = m.id;
    alvo.appendChild(card);
    return ctx.trechos;
  }

  return { desenhar: desenhar, semMarcas: semMarcas };
})();
