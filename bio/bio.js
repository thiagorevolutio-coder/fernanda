/* Fernanda Lima · página do link da bio: peças com gravidade, toque e inclinação do celular */
(() => {
  "use strict";
  const raiz = document.documentElement;
  // ?calmo no endereço mostra a versão parada
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]calmo(&|$)/.test(location.search);
  const toque = matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const sorteio = (a, b) => a + Math.random() * (b - a);
  const limite = (v, a, b) => Math.min(b, Math.max(a, v));
  const gsap = window.gsap, M = window.Matter;
  if (calmo) raiz.classList.add("calmo");

  /* letras soltas do nome */
  $$("[data-letras]").forEach((el) => {
    const t = el.textContent; el.textContent = "";
    for (const c of t) { const s = document.createElement("span"); s.className = "letra"; s.textContent = c; el.appendChild(s); }
  });

  /* copiar o @ */
  const copiar = $("#copiar");
  async function copiarTexto(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const a = document.createElement("textarea");
      a.value = t; a.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(a); a.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (e2) { /* sem cópia */ }
      a.remove(); return ok;
    }
  }
  copiar.addEventListener("click", async () => {
    const rot = $(".arroba-t", copiar), t = copiar.dataset.texto;
    if (await copiarTexto(t)) {
      rot.textContent = "@ copiado!"; copiar.classList.add("copiado");
      setTimeout(() => { rot.textContent = t; copiar.classList.remove("copiado"); }, 1500);
    }
  });

  /* compartilhar */
  const comp = $("#compartilhar");
  comp.addEventListener("click", async () => {
    const dados = { title: document.title, text: "Fernanda Lima · @fernandaliima18", url: location.href.split("?")[0] };
    if (navigator.share) { try { await navigator.share(dados); } catch (e) { /* cancelou */ } return; }
    if (await copiarTexto(dados.url)) { comp.textContent = "Link copiado!"; setTimeout(() => { comp.textContent = "Compartilhar"; }, 1500); }
  });

  if (!gsap || calmo) { raiz.classList.add("pronto"); return; }

  /* ---------- entrada ---------- */
  const letras = $$(".nome .letra");
  gsap.set(letras, { y: () => -innerHeight * sorteio(0.5, 0.8), rotation: () => sorteio(-50, 50) });
  gsap.set(".avatar", { scale: 0, rotation: -90 });
  gsap.set(".capa img", { scale: 1.18, opacity: 0 });
  gsap.set([".ola", ".arroba", ".mini"], { y: 18, opacity: 0 });
  gsap.set(".link", { y: 46, opacity: 0, rotation: () => sorteio(-4, 4) });
  gsap.set(".acoes", { opacity: 0 });
  raiz.classList.add("pronto");
  gsap.timeline()
    .to(".capa img", { scale: 1, opacity: 1, duration: 1.8, ease: "expo.out" }, 0)
    .to(".avatar", { scale: 1, rotation: 0, duration: 1.1, ease: "back.out(1.7)" }, 0.1)
    .to(letras, { y: 0, rotation: 0, duration: 1.25, ease: "bounce.out", stagger: { each: 0.05, from: "random" } }, 0.2)
    .to([".ola", ".arroba", ".mini"], { y: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.08 }, 0.9)
    .to(".link", { y: 0, opacity: 1, rotation: 0, duration: 1, ease: "back.out(1.5)", stagger: 0.1 }, 1.05)
    .to(".acoes", { opacity: 1, duration: 0.6 }, 1.6)
    .add(fisica, 1.2);

  /* ---------- física ---------- */
  function fisica() {
    const el = $("#solto"), palco = $("#bio");
    if (!M) return;
    const { Engine, Bodies, Body, Composite, Constraint, Query, Sleeping } = M;
    const pecas = $$(".peca", el);
    const medidas = pecas.map((p) => ({ w: p.offsetWidth, h: p.offsetHeight }));
    el.classList.add("solto--fisica");
    let W = el.clientWidth, H = el.clientHeight;

    const engine = Engine.create({ enableSleeping: true });
    const mundo = engine.world;
    const E = 400;
    const parede = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.5 });
    const chao = parede(W / 2, H + E / 2, 8000, E), teto = parede(W / 2, -E / 2, 8000, E);
    const esq = parede(-E / 2, H / 2, E, 8000), dir = parede(W + E / 2, H / 2, E, 8000);
    Composite.add(mundo, [chao, esq, dir]);

    const base = { restitution: 0.5, friction: 0.3, frictionAir: 0.014, density: 0.0014 };
    const itens = [];
    function criar(p, w, h, x, y) {
      const redonda = p.classList.contains("peca--bola") || p.classList.contains("peca--cor");
      const b = redonda ? Bodies.circle(x, y, w / 2, base)
        : Bodies.rectangle(x, y, w, h, Object.assign({ chamfer: { radius: h / 2 - 1 }, angle: sorteio(-0.6, 0.6) }, base));
      const it = { p, b, w, h };
      itens.push(it); Composite.add(mundo, b); p.style.visibility = "visible";
      return it;
    }
    const corpos = () => itens.map((i) => i.b);
    const acordar = () => itens.forEach((i) => Sleeping.set(i.b, false));

    pecas.forEach((p, i) => setTimeout(() => {
      const { w, h } = medidas[i];
      const it = criar(p, w, h, sorteio(w / 2 + 10, Math.max(w / 2 + 11, W - w / 2 - 10)), -h);
      Body.setVelocity(it.b, { x: sorteio(-2, 2), y: sorteio(3, 7) });
      Body.setAngularVelocity(it.b, sorteio(-0.1, 0.1));
    }, 110 * i));
    setTimeout(() => {
      Composite.add(mundo, teto);
      $("#virar").hidden = false;
      const D = window.DeviceOrientationEvent;
      if (toque && D && typeof D.requestPermission === "function") $("#mover").hidden = false;
    }, 110 * pecas.length + 2000);

    /* laço */
    let ultimo = performance.now(), raf = 0;
    function quadro(t) {
      raf = requestAnimationFrame(quadro);
      const dt = limite(t - ultimo, 4, 16.6); ultimo = t;
      Engine.update(engine, dt);
      for (const it of itens) {
        const b = it.b;
        if (b.position.y > H + 300 || b.position.y < -900 || b.position.x < -300 || b.position.x > W + 300) {
          Body.setPosition(b, { x: sorteio(60, W - 60), y: 40 }); Body.setVelocity(b, { x: 0, y: 0 });
        }
        if (b.isSleeping && it.limpo) continue;
        it.limpo = b.isSleeping;
        it.p.style.transform = "translate3d(" + (b.position.x - it.w / 2).toFixed(1) + "px," + (b.position.y - it.h / 2).toFixed(1) + "px,0) rotate(" + b.angle.toFixed(3) + "rad)";
      }
    }
    raf = requestAnimationFrame(quadro);
    document.addEventListener("visibilitychange", () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { ultimo = performance.now(); raf = requestAnimationFrame(quadro); }
    });
    new ResizeObserver(() => {
      const nw = el.clientWidth, nh = el.clientHeight;
      if (nw === W && nh === H) return;
      W = nw; H = nh;
      Body.setPosition(chao, { x: W / 2, y: H + E / 2 }); Body.setPosition(teto, { x: W / 2, y: -E / 2 });
      Body.setPosition(dir, { x: W + E / 2, y: H / 2 }); Body.setPosition(esq, { x: -E / 2, y: H / 2 });
      for (const b of corpos()) if (b.position.x > W - 20 || b.position.y > H - 10) Body.setPosition(b, { x: limite(b.position.x, 30, W - 30), y: limite(b.position.y, 30, H - 40) });
      acordar();
    }).observe(el);

    /* arrastar e arremessar (os links continuam clicáveis: só pega peça fora deles) */
    let fio = null, arrastou = false, idToque = null;
    const local = (cx, cy) => { const r = el.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top }; };
    const noControle = (e) => !!(e.target.closest && e.target.closest("a, button"));
    const acha = (pt) => Query.point(corpos(), pt)[0] || null;
    function pegar(pt) {
      const b = acha(pt); if (!b) return false;
      Sleeping.set(b, false);
      const dx = pt.x - b.position.x, dy = pt.y - b.position.y, c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      fio = Constraint.create({ pointA: pt, bodyB: b, pointB: { x: dx * c - dy * s, y: dx * s + dy * c }, length: 0, stiffness: 0.16, damping: 0.1 });
      Composite.add(mundo, fio); arrastou = false; return true;
    }
    function levar(pt) { if (!fio) return; fio.pointA = { x: limite(pt.x, 0, W), y: limite(pt.y, 0, H) }; Sleeping.set(fio.bodyB, false); arrastou = true; }
    function largar() { if (!fio) return; Composite.remove(mundo, fio); fio = null; }
    palco.addEventListener("mousedown", (e) => { if (e.button === 0 && !noControle(e) && pegar(local(e.clientX, e.clientY))) e.preventDefault(); });
    addEventListener("mousemove", (e) => { if (fio && idToque === null) levar(local(e.clientX, e.clientY)); });
    addEventListener("mouseup", () => { if (idToque === null) largar(); });
    palco.addEventListener("touchstart", (e) => {
      if (fio || noControle(e)) return;
      const t = e.changedTouches[0];
      if (pegar(local(t.clientX, t.clientY))) { idToque = t.identifier; e.preventDefault(); }
    }, { passive: false });
    palco.addEventListener("touchmove", (e) => {
      if (idToque === null) return;
      for (const t of e.changedTouches) if (t.identifier === idToque) { levar(local(t.clientX, t.clientY)); e.preventDefault(); }
    }, { passive: false });
    const fimToque = (e) => { if (idToque === null) return; for (const t of e.changedTouches) if (t.identifier === idToque) { largar(); idToque = null; } };
    palco.addEventListener("touchend", fimToque); palco.addEventListener("touchcancel", fimToque);

    /* toque no vazio: onda */
    function empurrar(pt, forca) {
      const R = Math.max(240, W * 0.6);
      for (const b of corpos()) {
        const dx = b.position.x - pt.x, dy = b.position.y - pt.y, d = Math.hypot(dx, dy) || 1;
        if (d > R) continue;
        const f = (1 - d / R) * forca + 3;
        Sleeping.set(b, false);
        Body.setVelocity(b, { x: (dx / d) * f, y: (dy / d) * f - 2 });
        Body.setAngularVelocity(b, sorteio(-0.25, 0.25));
      }
    }
    palco.addEventListener("click", (e) => {
      if (arrastou) { arrastou = false; return; }
      if (noControle(e)) return;
      const pt = local(e.clientX, e.clientY);
      if (acha(pt)) return;
      empurrar(pt, 16);
      const o = document.createElement("span");
      o.style.cssText = "position:absolute;z-index:1;left:" + pt.x + "px;top:" + pt.y + "px;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:1.5px solid #e6cb9a;pointer-events:none";
      palco.appendChild(o);
      gsap.fromTo(o, { scale: 0.4, opacity: 0.8 }, { scale: 13, opacity: 0, duration: 0.8, ease: "power2.out", onComplete: () => o.remove() });
    });

    /* toque na foto: chuva de corações (no máximo 24 de cada vez) */
    const coracoes = [];
    $("#avatar").addEventListener("click", () => {
      const r = $("#avatar").getBoundingClientRect(), o = local(r.left + r.width / 2, r.top + r.height / 2);
      gsap.fromTo(".avatar-centro", { scale: 0.7 }, { scale: 1, duration: 0.9, ease: "elastic.out(1.2, 0.4)" });
      for (let i = 0; i < 8; i++) {
        const p = document.createElement("span");
        p.className = "peca peca--cor"; p.textContent = i % 4 === 3 ? "✨" : "💖";
        el.appendChild(p);
        const w = p.offsetWidth;
        const it = criar(p, w, w, o.x + sorteio(-20, 20), o.y + sorteio(-20, 20));
        Body.setVelocity(it.b, { x: sorteio(-7, 7), y: sorteio(-13, -5) });
        Body.setAngularVelocity(it.b, sorteio(-0.3, 0.3));
        coracoes.push(it);
      }
      while (coracoes.length > 24) {
        const v = coracoes.shift();
        Composite.remove(mundo, v.b); itens.splice(itens.indexOf(v), 1);
        gsap.to(v.p, { opacity: 0, duration: 0.3, onComplete: () => v.p.remove() });
      }
    });

    /* gravidade: botão, inclinação e chacoalhão */
    let sentido = 1, incl = { x: 0, y: 1 }, temIncl = false;
    const aplicar = () => { engine.gravity.x = incl.x; engine.gravity.y = incl.y * sentido; acordar(); };
    aplicar();
    const virar = $("#virar");
    virar.addEventListener("click", () => {
      sentido = -sentido; virar.setAttribute("aria-pressed", String(sentido < 0));
      itens.forEach((i) => Body.setAngularVelocity(i.b, sorteio(-0.12, 0.12)));
      aplicar();
    });
    function ouvirSensores() {
      addEventListener("deviceorientation", (e) => {
        if (e.gamma == null || e.beta == null) return;
        const x = limite(Math.sin((e.gamma * Math.PI) / 180) * 1.4, -1, 1);
        const y = limite(Math.sin((limite(e.beta, -90, 90) * Math.PI) / 180) * 1.3, -1, 1);
        if (!temIncl || Math.abs(x - incl.x) > 0.06 || Math.abs(y - incl.y) > 0.06) { temIncl = true; incl = { x, y }; aplicar(); }
      });
      let ultimaSacudida = 0;
      addEventListener("devicemotion", (e) => {
        const a = e.acceleration; if (!a || a.x == null) return;
        if (Math.hypot(a.x, a.y, a.z) > 14 && performance.now() - ultimaSacudida > 700) {
          ultimaSacudida = performance.now();
          for (const b of corpos()) { Sleeping.set(b, false); Body.setVelocity(b, { x: sorteio(-12, 12), y: sorteio(-14, 4) }); Body.setAngularVelocity(b, sorteio(-0.4, 0.4)); }
        }
      });
    }
    if (toque) {
      const D = window.DeviceOrientationEvent, botao = $("#mover");
      if (D && typeof D.requestPermission === "function") {
        // iPhone: o sensor só liga depois de um toque que peça permissão
        botao.addEventListener("click", async () => {
          try {
            const r = await D.requestPermission();
            const Mo = window.DeviceMotionEvent;
            if (Mo && typeof Mo.requestPermission === "function") await Mo.requestPermission().catch(() => {});
            if (r === "granted") { ouvirSensores(); botao.hidden = true; }
          } catch (e) { /* negado */ }
        });
      } else ouvirSensores();
    }
  }
})();
