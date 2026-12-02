/* 🔄 Pronação ao vivo (02/12/2026, pedido do Jorge), a partir do vídeo da Essential Tennis
   "Pronate on ALL Serves" (Ian, com o profissional Tim Smyczek em câmera lenta):
     1) a raquete sobe DE LADO, com a borda na frente: se abrir a mão, a palma olha para a esquerda (destro);
     2) no contato as cordas olham para o ALVO ("a bola não mente": para onde as cordas olham, a bola vai);
     3) depois do contato a mão CONTINUA girando para fora: meia volta, 180°, em todos os saques (chapado, slice e kick).
   Como mede: MediaPipe Hand Landmarker (roda no aparelho). Com o braço no alto e o celular ATRÁS do jogador,
   a linha dos nós dos dedos (indicador 5 → mindinho 17) mostra para onde a palma olha:
     palma para a esquerda (borda) = −90° · palma para o alvo = 0° · palma para fora (polegar para baixo) = +90°.
   O saque de verdade é rápido demais para a câmera (o giro dura uns 30 ms); por isso o treino é o giro devagar,
   com a mão aberta ("a palma é as cordas") e depois com a raquete. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  if (!$('abas')) return;
  var VERSAO = '0.10.14';
  var URL_LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VERSAO + '/vision_bundle.mjs';
  var URL_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VERSAO + '/wasm';
  var URL_MAO = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  var VIDEO_YT = 'https://www.youtube.com/watch?v=D3gygXjhtzs';
  var VIDEO_PT = 'https://drive.google.com/file/d/12n1AdEbvSYwXdPERnqsP873xGE9MbQ1H/view';

  var cfg = (window.TS && TS.cfg) || {};
  cfg.post = cfg.post || { mao: 'd', cam: 'environment' };
  cfg.pron = cfg.pron || { onde: 'atras' };
  function salvar() { if (window.TS && TS.salvar) TS.salvar(); }
  var ultFala = '', ultFalaT = 0;
  function falar(t, forca) {
    if (!t) return; var agora = performance.now();
    if (!forca && t === ultFala && agora - ultFalaT < 6000) return;
    ultFala = t; ultFalaT = agora;
    if (window.TS && TS.falar) TS.falar(t);
    else if (window.speechSynthesis) { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; speechSynthesis.speak(u); }
  }
  var PC = !('ontouchend' in document) && !/iPhone|iPad|Android/i.test(navigator.userAgent);
  function destro() { return cfg.post.mao !== 'e'; }
  function esq() { return destro() ? 'esquerda' : 'direita'; }
  function dir() { return destro() ? 'direita' : 'esquerda'; }

  /* ------------------------------------------------------------------ tela */
  var sec = document.createElement('section'); sec.id = 'pronacao';
  sec.innerHTML =
    '<div class="cartao"><h2>🔄 Pronação</h2>' +
    '<div class="peq" style="line-height:1.5">Do vídeo da <b>Essential Tennis</b> (<a href="' + VIDEO_PT + '" target="_blank" style="color:#9be3b5">dublado no seu Drive</a> · <a href="' + VIDEO_YT + '" target="_blank" style="color:#9be3b5">original</a>): ' +
    'os profissionais fazem a pronação em <b>todos</b> os saques, chapado, slice e kick.<br>' +
    '<b>1.</b> A raquete sobe <b>de lado</b>, com a borda na frente: a palma olha para a <span class="prEsq">esquerda</span>.<br>' +
    '<b>2.</b> No contato, as <b>cordas olham para o alvo</b>. A bola não mente: para onde as cordas olham, a bola vai.<br>' +
    '<b>3.</b> Depois do contato a mão <b>continua girando para fora</b> até o polegar apontar para baixo: <b>meia volta, 180°</b>.</div>' +
    '<details style="margin-top:6px"><summary class="peq" style="color:#eef5f1">📱 Como pôr o celular (toque para ver)</summary><div class="peq" style="line-height:1.55">' +
    '• Celular <b>em pé</b>, a uns <b>1,5 a 2 m atrás de você</b>, na altura do ombro, filmando as suas costas e o braço no alto (como na dica 5).<br>' +
    '• Você fica de lado, como no saque, com o braço da raquete <b>esticado para cima</b>. A mão precisa aparecer grande e inteira.<br>' +
    '• Comece com a <b>mão aberta</b>: a palma faz o papel das cordas. Depois repita segurando a raquete (empunhadura continental).<br>' +
    '• Boa luz. Gire <b>devagar</b>: no saque de verdade o giro é rápido demais para a câmera.</div></details>' +
    '<details open style="margin-top:6px"><summary class="peq" style="color:#eef5f1">⚙️ Opções: <span id="prOpcResumo"></span></summary><div class="lado" style="margin-top:6px">' +
    '<label>Você é<br><select id="prMao"><option value="d">Destro</option><option value="e">Canhoto</option></select></label>' +
    '<label>Celular<br><select id="prOnde"><option value="atras">Atrás de você (melhor)</option><option value="frente">À sua frente</option></select></label>' +
    '<label>Câmera<br><select id="prCam"><option value="environment">Traseira</option><option value="user">Frontal (você se vê)</option><option value="pc">Do computador</option></select></label></div></details>' +
    '<div class="lado"><button id="prGuiado" class="bt verde">🧭 Guiado (3 posições + giro)</button><button id="prLivre" class="bt verde">🔁 Giro livre</button></div>' +
    '<button id="prParar" class="bt vermelho" style="display:none">⏹ Parar</button>' +
    '<div id="prEstado" class="peq" style="text-align:center">Escolha um modo.</div></div>' +
    '<div class="cartao" id="prPassoC" style="display:none"><div id="prPasso" style="font-size:19px;font-weight:700"></div>' +
    '<div id="prDica" style="color:#facc15;font-size:17px;margin-top:6px;min-height:22px"></div>' +
    '<div id="prLista" class="peq" style="margin-top:6px"></div>' +
    '<div class="lado"><button class="bt cinza" id="prVolta" style="padding:8px;font-size:15px">⏮ Voltar</button><button class="bt cinza" id="prPula" style="padding:8px;font-size:15px">⏭ Pular passo</button></div></div>' +
    '<div class="cartao" id="prPalcoC" style="display:none;padding:6px"><div id="prPalco" style="position:relative;margin:0 auto;max-width:100%;background:#000;border-radius:10px;overflow:hidden">' +
    '<video id="prVideo" playsinline muted style="width:100%;height:100%;display:block;object-fit:contain"></video>' +
    '<canvas id="prDesenho" style="position:absolute;inset:0;width:100%;height:100%"></canvas>' +
    '<div id="prGrande" style="position:absolute;left:0;right:0;top:8px;text-align:center;font-size:24px;font-weight:800;text-shadow:0 2px 6px #000"></div></div>' +
    '<canvas id="prMostrador" width="600" height="330" style="width:100%;max-width:460px;display:block;margin:8px auto 0"></canvas>' +
    '<div id="prReps" style="text-align:center;font-size:17px;margin-top:4px"></div></div>';
  var ref = $('ajustes'); document.body.insertBefore(sec, ref);
  var bt = document.createElement('button'); bt.dataset.aba = 'pronacao'; bt.textContent = '🔄 Pronação';
  var abaPos = document.querySelector('#abas button[data-aba="postura"]');
  $('abas').insertBefore(bt, abaPos ? abaPos.nextSibling : $('abas').children[1]);
  bt.onclick = function () { if (window.TS) TS.abrirAba('pronacao'); };
  [].forEach.call(document.querySelectorAll('#abas button'), function (b) { b.addEventListener('click', function () { if (b.dataset.aba !== 'pronacao') parar(); }); });

  // ✕ fixo no canto (como no Guiado): para a câmera e a voz
  var xF = document.createElement('button'); xF.textContent = '✕'; xF.setAttribute('aria-label', 'Parar');
  xF.style.cssText = 'display:none;position:fixed;top:max(10px, env(safe-area-inset-top));right:10px;z-index:60;width:54px;height:54px;border-radius:50%;border:2px solid #fff;background:rgba(185,28,28,.92);color:#fff;font-size:28px;font-weight:700';
  document.body.appendChild(xF); xF.onclick = function () { parar(); estado('Parado.'); };

  if (PC) { $('prCam').value = 'pc'; }
  function opcoes() {
    $('prMao').value = cfg.post.mao === 'e' ? 'e' : 'd'; $('prOnde').value = cfg.pron.onde || 'atras';
    if (!PC) $('prCam').value = cfg.pron.cam || 'environment';
    [].forEach.call(sec.querySelectorAll('.prEsq'), function (s) { s.textContent = esq(); });
    var t = function (id) { var s = $(id); return s.options[s.selectedIndex].text; };
    $('prOpcResumo').textContent = [t('prMao'), 'celular ' + t('prOnde').toLowerCase(), 'câmera ' + t('prCam').toLowerCase()].join(' · ');
  }
  $('prMao').onchange = function () { cfg.post.mao = this.value; salvar(); opcoes(); };
  $('prOnde').onchange = function () { cfg.pron.onde = this.value; salvar(); opcoes(); };
  $('prCam').onchange = function () { cfg.pron.cam = this.value; salvar(); opcoes(); };
  opcoes();

  /* ------------------------------------------------------------------ reconhecimento da mão */
  var hl = null, carregando = null;
  function carregar() {
    if (hl) return Promise.resolve(hl);
    if (carregando) return carregando;
    estado('⏳ Carregando o reconhecimento da mão (uns 8 MB, só na primeira vez)…');
    carregando = import(URL_LIB).then(function (V) {
      return V.FilesetResolver.forVisionTasks(URL_WASM).then(function (fs) {
        function criar(del) { return V.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: URL_MAO, delegate: del }, runningMode: 'VIDEO', numHands: 2,
          minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 }); }
        return criar('GPU').catch(function () { return criar('CPU'); });
      });
    }).then(function (x) { hl = x; return x; }, function (e) { carregando = null; throw e; });
    return carregando;
  }

  /* ------------------------------------------------------------------ a medida: giro da palma */
  // escolhe a mão mais ALTA na imagem (a do braço levantado)
  function escolher(res) {
    if (!res || !res.landmarks || !res.landmarks.length) return -1;
    var k = 0; for (var i = 1; i < res.landmarks.length; i++) if (res.landmarks[i][0].y < res.landmarks[k][0].y) k = i;
    return k;
  }
  // ângulo da palma (graus): −90 = palma para o lado de dentro (borda), 0 = palma para o alvo, +90 = para fora (polegar para baixo)
  function anguloPalma(w) {
    var kx = w[5].x - w[17].x, kz = w[5].z - w[17].z;          // nós: indicador − mindinho (mundo: x direita, z para longe da câmera)
    if (cfg.pron.onde === 'frente') { kx = -kx; kz = -kz; }     // celular à frente: a câmera está do outro lado
    var s = destro() ? 1 : -1;
    // destro, câmera atrás: palma para o alvo → indicador à esquerda do mindinho (kx<0); palma para a esquerda → indicador mais perto da câmera (kz<0)
    // sx/sz: calibração aprendida nos passos 1 e 2 do Guiado (a profundidade z do MediaPipe pode vir com o sinal trocado)
    return Math.atan2((cfg.pron.sz || 1) * kz, -s * (cfg.pron.sx || 1) * kx) * 180 / Math.PI;
  }
  function polegarBaixo(im) { return im[4].y > im[2].y + 0.01; }   // ponta do polegar abaixo da base dele (y da imagem cresce para baixo)

  /* ------------------------------------------------------------------ câmera e laço */
  var video = $('prVideo'), tela = $('prDesenho'), gt = tela.getContext('2d'), most = $('prMostrador'), gm = most.getContext('2d');
  var fluxo = null, ativo = false, modo = null, ultimoTs = -1;
  var ang = null, angT = 0, semMao = 0, hist = [];   // hist: {t, a}
  function estado(t) { $('prEstado').textContent = t; }
  function grande(t, cor) { $('prGrande').textContent = t || ''; $('prGrande').style.color = cor || '#eef5f1'; }

  async function iniciar(m) {
    try {
      if (window.TS && TS.falar) TS.falar(' ');
      parar(); modo = m;
      await carregar();
      var cam = $('prCam').value, vc = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
      if (cam !== 'pc') vc.facingMode = { exact: cam };                             // exata: no iPhone a "ideal" às vezes abria a frontal
      try { fluxo = await navigator.mediaDevices.getUserMedia({ video: vc, audio: false }); }
      catch (e1) { if (cam === 'pc') throw e1; vc.facingMode = cam; fluxo = await navigator.mediaDevices.getUserMedia({ video: vc, audio: false }); }
      video.srcObject = fluxo;
      var esp = cam === 'user' || cam === 'pc'; video.style.transform = tela.style.transform = esp ? 'scaleX(-1)' : '';
      $('prPalcoC').style.display = ''; $('prParar').style.display = ''; xF.style.display = '';
      await video.play().catch(function () {});
      await new Promise(function (ok) { if (video.videoWidth) ok(); else video.onloadedmetadata = ok; });
      var vw = video.videoWidth, vh = video.videoHeight; $('prPalco').style.aspectRatio = vw + ' / ' + vh;
      $('prPalco').style.width = 'min(100%, ' + (60 * vw / vh).toFixed(2) + 'vh)';
      tela.width = vw; tela.height = vh;
      ativo = true; ultimoTs = -1; ang = null; hist = []; semMao = 0;
      if (m === 'guiado') comecarGuia(); else comecarLivre();
      $('prPalcoC').scrollIntoView({ behavior: 'smooth', block: 'start' });
      laco();
    } catch (e) {
      ativo = false;
      estado('❌ ' + (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'O iPhone bloqueou a câmera. Toque em “aA” → Ajustes do Site → Câmera = Permitir e recarregue.' :
        e && e.name === 'NotReadableError' ? 'A câmera está ocupada (pare a outra aba que usa a câmera).' :
        'Não consegui iniciar: ' + ((e && e.message) || e) + '. Confira a internet (a primeira vez baixa o reconhecimento da mão).'));
    }
  }
  function parar() {
    ativo = false; modo = null;
    if (fluxo) { fluxo.getTracks().forEach(function (t) { t.stop(); }); fluxo = null; }
    try { video.pause(); } catch (e) {}
    if (video.srcObject) video.srcObject = null;
    $('prParar').style.display = 'none'; xF.style.display = 'none'; $('prPalcoC').style.display = 'none'; $('prPassoC').style.display = 'none';
    grande(''); if (window.speechSynthesis) speechSynthesis.cancel();
  }
  $('prGuiado').onclick = function () { iniciar('guiado'); };
  $('prLivre').onclick = function () { iniciar('livre'); };
  $('prParar').onclick = function () { parar(); estado('Parado.'); };

  var OSSOS_MAO = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
  function laco() {
    if (!ativo) return;
    var prox = function () { if (!ativo) return; if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(laco); else requestAnimationFrame(laco); };
    if (video.readyState < 2) { prox(); return; }
    var ts = Math.round(performance.now()); if (ts <= ultimoTs) { prox(); return; } ultimoTs = ts;
    var res = null; try { res = hl.detectForVideo(video, ts); } catch (e) {}
    var t = ts / 1000, k = escolher(res);
    gt.clearRect(0, 0, tela.width, tela.height);
    if (k >= 0 && res.worldLandmarks && res.worldLandmarks[k]) {
      var im = res.landmarks[k], w = res.worldLandmarks[k], a = anguloPalma(w);
      // suaviza sem misturar −180 e +180
      if (ang === null) ang = a; else { var d = ((a - ang + 540) % 360) - 180; ang = ang + 0.45 * d; if (ang > 180) ang -= 360; if (ang < -180) ang += 360; }
      angT = t; semMao = 0;
      hist.push({ t: t, a: ang, pb: polegarBaixo(im), alto: im[0].y });
      while (hist.length && hist[0].t < t - 4) hist.shift();
      desenharMao(im);
    } else { semMao++; if (t - angT > 0.6) ang = null; }
    desenharMostrador();
    if (modo === 'guiado') guia(t); else if (modo === 'livre') livre(t);
    prox();
  }
  function desenharMao(im) {
    var W = tela.width, H = tela.height;
    gt.lineWidth = Math.max(3, W / 220); gt.strokeStyle = '#facc15';
    OSSOS_MAO.forEach(function (o) { gt.beginPath(); gt.moveTo(im[o[0]].x * W, im[o[0]].y * H); gt.lineTo(im[o[1]].x * W, im[o[1]].y * H); gt.stroke(); });
    // a "palma = cordas": linha dos nós (indicador → mindinho) em verde, ponta do polegar em vermelho
    gt.strokeStyle = '#22c55e'; gt.lineWidth = Math.max(6, W / 120); gt.beginPath(); gt.moveTo(im[5].x * W, im[5].y * H); gt.lineTo(im[17].x * W, im[17].y * H); gt.stroke();
    gt.fillStyle = '#ef4444'; gt.beginPath(); gt.arc(im[4].x * W, im[4].y * H, Math.max(6, W / 110), 0, 7); gt.fill();
  }
  // mostrador: meia-lua de −90 (borda) a +90 (para fora); a agulha mostra o giro agora, o arco verde o giro desta repetição
  var repMin = null, repMax = null;
  function desenharMostrador() {
    var W = most.width, H = most.height, cx = W / 2, cy = H - 40, R = Math.min(W / 2 - 40, H - 110);
    gm.clearRect(0, 0, W, H);
    function pt(gr, r) { var rad = (gr - 90) * Math.PI / 180; return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]; }   // 0° = para cima
    function arco(a0, a1, cor, lw) { gm.strokeStyle = cor; gm.lineWidth = lw; gm.beginPath(); gm.arc(cx, cy, R, (Math.max(-100, a0) - 90) * Math.PI / 180, (Math.min(100, a1) - 90) * Math.PI / 180); gm.stroke(); }
    arco(-100, 100, '#2b3f37', 26);
    arco(-100, -65, '#38bdf8', 26); arco(-20, 20, '#facc15', 26); arco(65, 100, '#22c55e', 26);
    if (repMin !== null && repMax !== null && repMax > repMin) arco(repMin, repMax, 'rgba(34,197,94,.55)', 10);
    gm.fillStyle = '#eef5f1'; gm.font = 'bold 22px -apple-system,system-ui,sans-serif'; gm.textAlign = 'center';
    var p = pt(-90, R + 2); gm.fillText('borda', p[0] + 6, p[1] + 34);
    p = pt(0, R + 30); gm.fillText('cordas no alvo', p[0], p[1]);
    p = pt(90, R + 2); gm.fillText('polegar ↓', p[0] - 6, p[1] + 34);
    if (ang === null) { gm.fillStyle = '#9aa3b2'; gm.font = '24px -apple-system,system-ui,sans-serif'; gm.fillText('não vejo a mão', cx, cy - R / 2); return; }
    var a = Math.max(-100, Math.min(100, ang)), q = pt(a, R - 4);
    gm.strokeStyle = '#fff'; gm.lineWidth = 8; gm.lineCap = 'round'; gm.beginPath(); gm.moveTo(cx, cy); gm.lineTo(q[0], q[1]); gm.stroke();
    gm.fillStyle = '#fff'; gm.beginPath(); gm.arc(cx, cy, 10, 0, 7); gm.fill();
    gm.font = 'bold 40px -apple-system,system-ui,sans-serif'; gm.fillText((ang > 0 ? '+' : '') + Math.round(ang) + '°', cx, cy - R * 0.38);
  }

  /* ------------------------------------------------------------------ contagem do giro (borda → alvo → fora) */
  var reps = 0, fase = 0, faseT = 0, melhor = 0, ultimosGiros = [];
  function zerarReps() { reps = 0; fase = 0; melhor = 0; ultimosGiros = []; repMin = repMax = null; $('prReps').textContent = ''; }
  // fase 0: espera a borda (≤ −60) · fase 1: girando (já passou de −60) → conta quando passa de +60 em até 3 s
  function contarGiro(t, alvoReps, aoContar) {
    if (ang === null) return null;
    if (fase === 0) { if (ang <= -60) { fase = 1; faseT = t; repMin = ang; repMax = ang; } return null; }
    repMin = Math.min(repMin, ang); repMax = Math.max(repMax, ang);
    if (ang <= -60) { faseT = t; repMin = Math.min(repMin, ang); }               // ainda na borda: recomeça o relógio
    if (ang >= 60) {
      var giro = Math.round(repMax - repMin); reps++; melhor = Math.max(melhor, giro); ultimosGiros.push(giro); fase = 0;
      $('prReps').innerHTML = '✅ <b>' + reps + '</b>' + (alvoReps ? ' de ' + alvoReps : '') + ' · giro desta: <b>' + giro + '°</b> · melhor: ' + melhor + '°';
      if (aoContar) aoContar(giro);
      return giro;
    }
    if (t - faseT > 3) {                                                            // parou no meio
      var parou = Math.round(repMax);
      fase = 0;
      if (repMax > -25 && repMax < 40) return { parou: parou };
    }
    return null;
  }
  function falaGiro(giro) {
    if (giro >= 165) return 'Meia volta completa! ' + giro + ' graus.';
    if (giro >= 140) return giro + ' graus. Quase meia volta: continue girando até o polegar apontar para baixo.';
    return 'Só ' + giro + ' graus. Não pare nas cordas no alvo: continue girando para fora.';
  }

  /* ------------------------------------------------------------------ giro livre */
  function comecarLivre() {
    zerarReps(); $('prPassoC').style.display = 'none';
    estado('🔁 Giro livre: braço no alto, gire devagar da borda até o polegar para baixo e volte.');
    falar('Giro livre. Braço esticado no alto. Comece com a palma para a ' + esq() + ', a borda na frente. Gire para o alvo e continue até o polegar apontar para baixo. Eu conto cada meia volta.', true);
  }
  function livre(t) {
    var r = contarGiro(t, 0, function (g) { falar(reps + '. ' + falaGiro(g), true); grande(g + '°', g >= 165 ? '#22c55e' : '#facc15'); });
    if (r && r.parou !== undefined) { falar('Você parou nas cordas no alvo. Continue girando para fora.', false); grande('continue girando ↻', '#facc15'); }
    if (ang === null && semMao === 60) falar(naoVejo(), false);
  }
  function naoVejo() { return 'Não vejo a sua mão. Deixe o braço no alto, a mão grande na imagem, e com boa luz.'; }

  /* ------------------------------------------------------------------ guiado */
  // segurar: o ângulo fica dentro da faixa por 1,5 s
  var PASSOS = [
    { id: 'borda', nome: '1. Borda na frente', min: -125, max: -60, segurar: 1.5, cal: 'z',
      fala: function () { return 'Passo um: a borda na frente. Fique de lado, braço da raquete esticado no alto, mão aberta. A palma é as cordas. Vire a palma para a ' + esq() + ', como a raquete subindo de lado, com a borda para o alvo. Segure.'; },
      dica: function () { return 'Vire a palma para a ' + esq() + ': a borda da mão apontando para o alvo, como uma faca'; } },
    { id: 'alvo', nome: '2. Cordas no alvo (contato)', min: -25, max: 25, segurar: 1.5, cal: 'x',
      fala: function () { return 'Passo dois: o contato. Gire a palma para o alvo, para a frente, como as cordas batendo na bola. Lembre: para onde as cordas olham, a bola vai. Segure.'; },
      dica: function () { return 'Gire a palma para a frente, olhando para o alvo, como as cordas no contato'; } },
    { id: 'fora', nome: '3. Continue: polegar para baixo', min: 65, max: 140, segurar: 1.5,
      fala: function () { return 'Passo três: depois do contato a mão não para. Continue girando para fora, até a palma olhar para a ' + dir() + ' e o polegar apontar para baixo. Meia volta. Segure.'; },
      dica: function (a) { return a < 65 ? 'Continue girando para fora: o polegar para baixo' : 'Ótimo, segure aí'; } },
    { id: 'giro', nome: '4. Meia volta seguida (mão aberta)', reps: 6,
      fala: function () { return 'Agora tudo seguido, devagar: borda, cordas no alvo, polegar para baixo. Meia volta, de dentro para fora. Depois volte para a borda. Seis vezes.'; } },
    { id: 'raquete', nome: '5. Com a raquete (continental)', reps: 6,
      fala: function () { return 'Agora segure a raquete com a empunhadura continental e faça o mesmo giro: a raquete sobe de lado, as cordas giram para o alvo e continuam até a ponta apontar para fora e o polegar para baixo. Seis vezes. Se eu não enxergar a mão, segure mais embaixo do cabo.'; } }
  ];
  var passo = 0, dentroDesde = null, passoT = 0, feitos = [];
  function comecarGuia() { passo = 0; feitos = []; $('prPassoC').style.display = ''; irPasso(0); }
  function irPasso(k) {
    passo = Math.max(0, Math.min(PASSOS.length, k)); dentroDesde = null; passoT = performance.now() / 1000; zerarReps();
    if (passo >= PASSOS.length) return fim();
    var P = PASSOS[passo];
    $('prPasso').textContent = P.nome; $('prDica').textContent = '';
    $('prLista').innerHTML = PASSOS.map(function (q, i) { return (i < passo ? '✅ ' : i === passo ? '▶ ' : '◻ ') + q.nome; }).join('<br>');
    estado('🧭 Guiado: passo ' + (passo + 1) + ' de ' + PASSOS.length);
    falar(P.fala(), true);
  }
  $('prVolta').onclick = function () { if (ativo && modo === 'guiado') irPasso(passo - 1); };
  $('prPula').onclick = function () { if (ativo && modo === 'guiado') irPasso(passo + 1); };
  function guia(t) {
    if (passo >= PASSOS.length) return;
    var P = PASSOS[passo], falando = window.speechSynthesis && speechSynthesis.speaking;
    if (ang === null) { $('prDica').textContent = '👀 ' + naoVejo(); if (semMao === 90 && !falando) falar(naoVejo()); dentroDesde = null; return; }
    if (P.reps) {
      $('prDica').textContent = '↻ Borda → alvo → polegar para baixo, e volte (' + reps + ' de ' + P.reps + ')';
      var r = contarGiro(t, P.reps, function (g) {
        feitos[passo] = Math.max(feitos[passo] || 0, g);
        if (reps >= P.reps) { falar(falaGiro(melhor).replace(/^Meia volta completa!/, 'Muito bem!') + ' Melhor giro: ' + melhor + ' graus.', true); setTimeout(function () { if (ativo && modo === 'guiado') irPasso(passo + 1); }, 3500); }
        else falar(reps + '. ' + (g >= 165 ? 'Isso!' : falaGiro(g)), true);
        grande(g + '°', g >= 165 ? '#22c55e' : '#facc15');
      });
      if (r && r.parou !== undefined && !falando) { falar('Você parou nas cordas no alvo. Continue girando para fora, até o polegar apontar para baixo.'); grande('continue girando ↻', '#facc15'); }
      return;
    }
    if (dentroDesde === 1e9) return;                                              // já deu certo: esperando o próximo passo
    // calibração: na borda a palma fica de lado (±90°) e no alvo de frente (0° ou 180°); se o sinal vier trocado, corrige e guarda
    var dentro = P.cal === 'z' ? Math.abs(ang) >= 55 && Math.abs(ang) <= 125 : P.cal === 'x' ? Math.abs(ang) <= 25 || Math.abs(ang) >= 155 : ang >= P.min && ang <= P.max;
    if (dentro) {
      if (dentroDesde === null) dentroDesde = t;
      var falta = P.segurar - (t - dentroDesde);
      $('prDica').textContent = '✓ Isso! Segure… ' + Math.max(0, falta).toFixed(1).replace('.', ',') + ' s'; grande('✓', '#22c55e');
      if (falta <= 0 && P.cal === 'z' && ang > 0) { cfg.pron.sz = -(cfg.pron.sz || 1); salvar(); ang = -ang; }
      if (falta <= 0 && P.cal === 'x' && Math.abs(ang) >= 155) { cfg.pron.sx = -(cfg.pron.sx || 1); salvar(); ang = ang > 0 ? 180 - ang : -180 - ang; }
      if (falta <= 0) { feitos[passo] = Math.round(ang); falar('Certo!', true); var k = passo; setTimeout(function () { if (ativo && modo === 'guiado' && passo === k) irPasso(passo + 1); }, 900); dentroDesde = 1e9; }
    } else {
      dentroDesde = null; grande('');
      var d = P.dica(ang); $('prDica').textContent = '➜ ' + d;
      if (!falando && t - passoT > 6) { falar(d); passoT = t; }
    }
  }
  function fim() {
    $('prPasso').textContent = '🏁 Pronto!'; $('prDica').textContent = '';
    var g1 = feitos[3] || 0, g2 = feitos[4] || 0;
    $('prLista').innerHTML = PASSOS.map(function (q) { return '✅ ' + q.nome; }).join('<br>') +
      '<br><br>Melhor meia volta com a mão aberta: <b>' + (g1 ? g1 + '°' : 'não medida') + '</b> · com a raquete: <b>' + (g2 ? g2 + '°' : 'não medida') + '</b>' +
      '<br>Meta: <b>160° ou mais</b>. Depois, leve isso para o saque: na aba 🧍 Posição, use o replay do contato para conferir se o polegar termina para baixo.';
    falar('Terminamos. ' + (g2 || g1 ? 'Sua melhor meia volta foi de ' + Math.max(g1, g2) + ' graus. ' : '') + 'Lembre: a pronação acontece em todos os saques, chapado, slice e kick. Borda, cordas no alvo, e continue girando.', true);
    estado('🏁 Guiado concluído. Pode repetir no Giro livre.');
    modo = 'livre'; zerarReps();
  }

  window.Pronacao = { anguloPalma: anguloPalma, iniciar: iniciar, parar: parar, estado: function () { return { ang: ang, reps: reps, passo: passo, modo: modo }; } };
})();
