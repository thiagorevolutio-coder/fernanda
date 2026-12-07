/* Fernanda Lima · página do link da bio: entrada animada e peças que caem e somem */
(() => {
  "use strict";
  const raiz = document.documentElement;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const sorteio = (a, b) => a + Math.random() * (b - a);
  const limite = (v, a, b) => Math.min(b, Math.max(a, v));
  const gsap = window.gsap, M = window.Matter;

  /* letras soltas do nome */
  $$("[data-letras]").forEach((el) => {
    const t = el.textContent; el.textContent = "";
    for (const c of t) { const s = document.createElement("span"); s.className = "letra"; s.textContent = c; el.appendChild(s); }
  });

  // sem GSAP ou com menos movimento: tudo visível, sem peças caindo
  if (!gsap || calmo) { raiz.classList.add("pronto"); const s = $("#solto"); if (s) s.remove(); return; }

  /* ---------- entrada ---------- */
  const letras = $$(".nome .letra");
  gsap.set(letras, { y: () => -innerHeight * sorteio(0.5, 0.8), rotation: () => sorteio(-50, 50) });
  gsap.set(".avatar", { scale: 0, rotation: -90 });
  gsap.set(".capa img", { scale: 1.18, opacity: 0 });
  gsap.set([".ola", ".arroba", ".mini"], { y: 18, opacity: 0 });
  gsap.set(".link", { y: 46, opacity: 0, rotation: () => sorteio(-4, 4) });
  raiz.classList.add("pronto");
  gsap.timeline()
    .to(".capa img", { scale: 1, opacity: 1, duration: 1.8, ease: "expo.out" }, 0)
    .to(".avatar", { scale: 1, rotation: 0, duration: 1.1, ease: "back.out(1.7)" }, 0.1)
    .to(letras, { y: 0, rotation: 0, duration: 1.25, ease: "bounce.out", stagger: { each: 0.05, from: "random" } }, 0.2)
    .to([".ola", ".arroba", ".mini"], { y: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.08 }, 0.9)
    .to(".link", { y: 0, opacity: 1, rotation: 0, duration: 1, ease: "back.out(1.5)", stagger: 0.1 }, 1.05)
    .add(chuva, 1.2);

  /* ---------- peças com gravidade: caem por trás dos links e desaparecem ---------- */
  function chuva() {
    const el = $("#solto");
    if (!M || !el) { if (el) el.remove(); return; }
    const { Engine, Bodies, Body, Composite } = M;
    const pecas = $$(".peca", el);
    const medidas = pecas.map((p) => ({ w: p.offsetWidth, h: p.offsetHeight }));
    el.classList.add("solto--fisica");
    let W = el.clientWidth, H = el.clientHeight;

    const engine = Engine.create();
    engine.gravity.y = 0.9;
    const mundo = engine.world;
    // só paredes laterais: não existe chão, tudo atravessa a página e sai
    const E = 400;
    const esq = Bodies.rectangle(-E / 2, H / 2, E, 20000, { isStatic: true });
    const dir = Bodies.rectangle(W + E / 2, H / 2, E, 20000, { isStatic: true });
    Composite.add(mundo, [esq, dir]);

    const base = { restitution: 0.6, friction: 0.2, frictionAir: 0.022, density: 0.0014 };
    let itens = [], raf = 0, ultimo = 0;
    function criar(p, w, h, x, y, vx, vy) {
      const redonda = p.classList.contains("peca--bola") || p.classList.contains("peca--cor");
      const b = redonda ? Bodies.circle(x, y, w / 2, base)
        : Bodies.rectangle(x, y, w, h, Object.assign({ chamfer: { radius: h / 2 - 1 }, angle: sorteio(-0.6, 0.6) }, base));
      Body.setVelocity(b, { x: vx, y: vy });
      Body.setAngularVelocity(b, sorteio(-0.12, 0.12));
      Composite.add(mundo, b);
      p.style.visibility = "visible";
      itens.push({ p, b, w, h });
      if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(quadro); }
    }
    function quadro(t) {
      const dt = limite(t - ultimo, 4, 16.6); ultimo = t;
      Engine.update(engine, dt);
      const some = H * 0.72; // daqui para baixo a peça vai apagando
      itens = itens.filter((it) => {
        const b = it.b, y = b.position.y;
        if (y > H + 80) { Composite.remove(mundo, b); it.p.remove(); return false; }
        it.p.style.transform = "translate3d(" + (b.position.x - it.w / 2).toFixed(1) + "px," + (y - it.h / 2).toFixed(1) + "px,0) rotate(" + b.angle.toFixed(3) + "rad)";
        it.p.style.opacity = y > some ? Math.max(0, 1 - (y - some) / (H - some)).toFixed(2) : "1";
        return true;
      });
      raf = itens.length ? requestAnimationFrame(quadro) : 0; // nada na tela: o laço para
    }
    new ResizeObserver(() => {
      W = el.clientWidth; H = el.clientHeight;
      Body.setPosition(dir, { x: W + E / 2, y: H / 2 });
    }).observe(el);

    // primeira leva: as palavras dela caem uma a uma
    pecas.forEach((p, i) => setTimeout(() => {
      const { w, h } = medidas[i];
      criar(p, w, h, sorteio(w / 2 + 10, Math.max(w / 2 + 11, W - w / 2 - 10)), -h, sorteio(-2, 2), sorteio(2, 6));
    }, 160 * i));

    // toque no selo do @: chuva de corações, que também cai e some
    $("#avatar").addEventListener("click", () => {
      const r = $("#avatar").getBoundingClientRect(), o = el.getBoundingClientRect();
      const x = r.left - o.left + r.width / 2, y = r.top - o.top + r.height / 2;
      gsap.fromTo(".avatar-centro", { scale: 0.7 }, { scale: 1, duration: 0.9, ease: "elastic.out(1.2, 0.4)" });
      if (itens.length > 30) return;
      for (let i = 0; i < 9; i++) {
        const p = document.createElement("span");
        p.className = "peca peca--cor"; p.textContent = i % 4 === 3 ? "✨" : "💖";
        el.appendChild(p);
        const w = p.offsetWidth;
        criar(p, w, w, x + sorteio(-20, 20), y + sorteio(-20, 20), sorteio(-7, 7), sorteio(-13, -5));
      }
    });
  }
})();
