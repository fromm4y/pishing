/*
 * Sons e animações de feedback.
 * - Sons gerados na hora com Web Audio (sem arquivo pra baixar) e DESLIGADOS por padrão.
 * - Animações respeitam prefers-reduced-motion (o CSS também desliga tudo).
 */
var Efeitos = (function () {
  'use strict';
  var ligado = false, ctx = null;
  var movimentoReduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  var MELODIAS = {
    marca: [[600, 0.06]],
    acerto: [[660, 0.1], [880, 0.16]],
    erro: [[240, 0.14], [180, 0.22]],
    fim: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.28]]
  };

  function som(tipo) {
    if (!ligado || !MELODIAS[tipo]) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var t = ctx.currentTime;
      MELODIAS[tipo].forEach(function (n) {
        var osc = ctx.createOscillator(), vol = ctx.createGain();
        osc.type = tipo === 'erro' ? 'triangle' : 'sine';
        osc.frequency.value = n[0];
        vol.gain.setValueAtTime(0.0001, t);
        vol.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
        vol.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
        osc.connect(vol).connect(ctx.destination);
        osc.start(t); osc.stop(t + n[1] + 0.02);
        t += n[1] * 0.85;
      });
    } catch (e) { /* sem áudio: segue o jogo em silêncio */ }
  }

  function anima(el, cls) {
    if (!el || (movimentoReduzido && movimentoReduzido.matches)) return;
    el.classList.remove(cls);
    void el.offsetWidth; // reinicia a animação
    el.classList.add(cls);
    el.addEventListener('animationend', function () { el.classList.remove(cls); }, { once: true });
  }

  return {
    som: som,
    anima: anima,
    setSom: function (v) { ligado = !!v; if (ligado) som('marca'); },
    somLigado: function () { return ligado; }
  };
})();
