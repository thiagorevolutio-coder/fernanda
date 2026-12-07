/* Fernanda Lima · @fernandaliima18 — movimento, física e surgimentos */
(() => {
  "use strict";

  const raiz = document.documentElement;
  // ?calmo no endereço mostra a versão parada, para conferir sem mexer no sistema
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]calmo(&|$)/.test(location.search);
  if (calmo) raiz.classList.add("calmo");
  const toque = matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const sorteio = (a, b) => a + Math.random() * (b - a);
  const limite = (v, a, b) => Math.min(b, Math.max(a, v));
  const gsap = window.gsap;

  /* ---------- letras soltas (nome e @) ---------- */
  $$("[data-letras]").forEach((el) => {
    const texto = el.textContent;
    el.textContent = "";
    for (const c of texto) {
      const s = document.createElement("span");
      s.className = "letra";
      s.textContent = c;
      el.appendChild(s);
    }
  });

  /* ---------- copiar o @ ---------- */
  const copiar = $("#copiar");
  if (copiar) {
    copiar.addEventListener("click", async () => {
      const t = copiar.dataset.texto;
      let ok = false;
      try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
        const a = document.createElement("textarea");
        a.value = t; a.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(a); a.select();
        try { ok = document.execCommand("copy"); } catch (e2) { /* sem cópia */ }
        a.remove();
      }
      const antes = "Copiar o @";
      copiar.textContent = ok ? "Copiado: " + t : t;
      setTimeout(() => { copiar.textContent = antes; }, 1800);
    });
  }

  /* ---------- sem GSAP ou com menos movimento: tudo visível e parado ---------- */
  if (!gsap || calmo) {
    raiz.classList.add("pronto");
    posicionarSatelites(true);
    navegacao(); posts(); carrossel(); vitrine();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- rolagem suave só no computador ---------- */
  let lenis = null;
  if (!toque && window.Lenis && matchMedia("(min-width: 900px)").matches) {
    lenis = new Lenis({ lerp: 0.1, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- ponteiro (mouse e dedo) ---------- */
  const ponteiro = { x: -9999, y: -9999, t: 0 };
  const marcar = (x, y) => { ponteiro.x = x; ponteiro.y = y; ponteiro.t = performance.now(); };
  addEventListener("pointermove", (e) => marcar(e.clientX, e.clientY), { passive: true });
  addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) marcar(t.clientX, t.clientY); }, { passive: true });
  addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) marcar(t.clientX, t.clientY); }, { passive: true });

  /* ---------- letras que fogem do ponteiro e voltam por mola ---------- */
  function ima(caixa, { raio = 150, forca = 46 } = {}) {
    const letras = $$(".letra", caixa).map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0 }));
    let visivel = false, rodando = false, medidoEm = -1;
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acordar(); }).observe(caixa);
    function medir() {
      // posição de descanso: mede sem o deslocamento da mola
      letras.forEach((l) => {
        const r = l.el.getBoundingClientRect();
        l.cx = r.left + r.width / 2 - l.x;
        l.cy = r.top + r.height / 2 - l.y;
      });
      medidoEm = scrollY;
    }
    function passo() {
      if (!visivel) { rodando = false; return; }
      if (medidoEm !== scrollY) medir();
      const ativo = performance.now() - ponteiro.t < 1400;
      let vivo = false;
      for (const l of letras) {
        let ax = 0, ay = 0;
        if (ativo) {
          const dx = l.cx - ponteiro.x, dy = l.cy - ponteiro.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < raio) {
            const f = Math.pow(1 - d / raio, 2) * forca;
            ax = (dx / d) * f; ay = (dy / d) * f;
          }
        }
        l.vx = (l.vx + (ax - l.x) * 0.12) * 0.8;
        l.vy = (l.vy + (ay - l.y) * 0.12) * 0.8;
        l.x += l.vx; l.y += l.vy;
        if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.vx) + Math.abs(l.vy) > 0.05) {
          vivo = true;
          l.el.style.translate = l.x.toFixed(2) + "px " + l.y.toFixed(2) + "px";
          l.el.style.rotate = (l.x * 0.22).toFixed(2) + "deg";
        } else if (l.x !== 0 || l.y !== 0) {
          l.x = l.y = l.vx = l.vy = 0;
          l.el.style.translate = ""; l.el.style.rotate = "";
        }
      }
      if (vivo || ativo) requestAnimationFrame(passo); else rodando = false;
    }
    function acordar() { if (!rodando && visivel) { rodando = true; medidoEm = -1; requestAnimationFrame(passo); } }
    addEventListener("pointermove", acordar, { passive: true });
    addEventListener("touchmove", acordar, { passive: true });
    addEventListener("resize", () => { medidoEm = -1; });
  }

  /* ---------- poeira em órbita: partículas presas à gravidade de um ponto ---------- */
  function poeira(canvas, centro) {
    const secao = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const GM = 320;
    let w = 0, h = 0, dpr = 1, ps = [], visivel = false, raf = 0, ultimo = 0;
    const alvo = { x: 0, y: 0 }, at = { x: 0, y: 0 };
    let caixa = secao.getBoundingClientRect();

    function nascer(p) {
      const maior = Math.max(w, h);
      const dist = sorteio(40, maior * 0.62);
      const ang = sorteio(0, Math.PI * 2);
      const v = Math.sqrt(GM / dist) * sorteio(0.82, 1.12) * (p.sentido || 1);
      p.x = at.x + Math.cos(ang) * dist;
      p.y = at.y + Math.sin(ang) * dist;
      p.vx = -Math.sin(ang) * v;
      p.vy = Math.cos(ang) * v;
      return p;
    }
    function medir() {
      caixa = secao.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = secao.clientWidth; h = secao.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const c = centro();
      alvo.x = at.x = c.x; alvo.y = at.y = c.y;
      const n = Math.round(limite((w * h) / 9000, 36, toque ? 60 : 130));
      ps = Array.from({ length: n }, () => nascer({
        r: sorteio(0.5, 1.9), a: sorteio(0.22, 0.85), ouro: Math.random() < 0.3, sentido: Math.random() < 0.86 ? 1 : -1
      }));
    }
    function quadro(t) {
      raf = requestAnimationFrame(quadro);
      const k = Math.min((t - ultimo) / 16.667, 2) || 1; ultimo = t;
      // o ponto de gravidade segue o ponteiro enquanto ele se mexe dentro da seção
      const r = secao.getBoundingClientRect();
      const lx = ponteiro.x - r.left, ly = ponteiro.y - r.top;
      const dentro = performance.now() - ponteiro.t < 2200 && lx > 0 && lx < w && ly > 0 && ly < h;
      const c = dentro ? { x: lx, y: ly } : centro();
      alvo.x = c.x; alvo.y = c.y;
      at.x += (alvo.x - at.x) * 0.05 * k; at.y += (alvo.y - at.y) * 0.05 * k;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      const longe = Math.max(w, h) * 0.95;
      for (const p of ps) {
        const dx = at.x - p.x, dy = at.y - p.y;
        const d2 = dx * dx + dy * dy + 700;
        const d = Math.sqrt(d2);
        const g = (GM / (d2 * d)) * k;
        p.vx += dx * g; p.vy += dy * g;
        p.x += p.vx * k; p.y += p.vy * k;
        if (d > longe || d < 30) nascer(p);
        ctx.strokeStyle = p.ouro ? "rgba(230,203,154," + p.a + ")" : "rgba(244,239,231," + p.a * 0.8 + ")";
        ctx.lineWidth = p.r * 2;
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visivel) { ultimo = performance.now(); raf = requestAnimationFrame(quadro); }
    }).observe(secao);
    let lw = 0;
    new ResizeObserver(() => { if (secao.clientWidth !== lw || !toque) { lw = secao.clientWidth; medir(); } }).observe(secao);
    medir();
  }

  /* ---------- satélites girando em volta do número ---------- */
  function posicionarSatelites(parado) {
    const sis = $("#sistema");
    if (!sis) return;
    const orbitas = [
      { rx: 0.48, ry: 0.17, giro: -18, vel: 0.5, fase: 0.4 },
      { rx: 0.5, ry: 0.48, giro: 0, vel: -0.16, fase: 2.2 },
      { rx: 0.37, ry: 0.31, giro: 24, vel: 0.34, fase: 4.1 },
      { rx: 0.48, ry: 0.17, giro: -18, vel: 0.5, fase: 3.5 },
      { rx: 0.37, ry: 0.31, giro: 24, vel: 0.34, fase: 1.0 },
      { rx: 0.5, ry: 0.48, giro: 0, vel: -0.16, fase: 5.3 }
    ];
    const sats = $$(".sat", sis).map((el, i) => ({ el, o: orbitas[i % orbitas.length] }));
    let w = sis.clientWidth, h = sis.clientHeight, visivel = false, raf = 0;
    const desenhar = (seg) => {
      for (const s of sats) {
        const o = s.o, a = o.fase + seg * o.vel;
        const x0 = Math.cos(a) * o.rx * w, y0 = Math.sin(a) * o.ry * h;
        const g = (o.giro * Math.PI) / 180, cg = Math.cos(g), sg = Math.sin(g);
        const x = x0 * cg - y0 * sg, y = x0 * sg + y0 * cg;
        const fundo = Math.sin(a);
        s.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + (0.78 + 0.22 * fundo).toFixed(3) + ")";
        s.el.style.zIndex = fundo > 0 ? 3 : 1;
        s.el.style.opacity = (0.6 + 0.4 * (fundo * 0.5 + 0.5)).toFixed(2);
      }
    };
    desenhar(0);
    if (parado) return;
    const quadro = (t) => { raf = requestAnimationFrame(quadro); desenhar(t / 1000); };
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting; cancelAnimationFrame(raf);
      if (visivel) raf = requestAnimationFrame(quadro);
    }).observe(sis);
    new ResizeObserver(() => { w = sis.clientWidth; h = sis.clientHeight; }).observe(sis);
  }

  /* ---------- carrossel dos valores: setas, contador e deslize ---------- */
  function carrossel() {
    const g = $("#grade"), antes = $("#carro-antes"), depois = $("#carro-depois"), n = $("#carro-n");
    if (!g) return;
    const cartoes = $$(".plano", g);
    const passo = () => cartoes[1].offsetLeft - cartoes[0].offsetLeft;
    let marcado = false;
    const atualizar = () => {
      marcado = false;
      const fim = g.scrollLeft >= g.scrollWidth - g.clientWidth - 4;
      const i = fim ? cartoes.length - 1 : limite(Math.round(g.scrollLeft / passo()), 0, cartoes.length - 1);
      n.textContent = i + 1;
      antes.disabled = g.scrollLeft < 4; depois.disabled = fim;
    };
    g.addEventListener("scroll", () => { if (!marcado) { marcado = true; requestAnimationFrame(atualizar); } }, { passive: true });
    const ir = (d) => g.scrollBy({ left: d * passo(), behavior: calmo ? "auto" : "smooth" });
    antes.addEventListener("click", () => ir(-1));
    depois.addEventListener("click", () => ir(1));
    atualizar();
  }

  /* ---------- vitrine de fotos: passa sozinha, em laço, e aceita o dedo ---------- */
  function vitrine() {
    const v = $("#vitrine");
    if (!v) return;
    const trilho = $(".vitrine-trilho", v), originais = Array.from(trilho.children);
    if (calmo) return;
    originais.forEach((q) => { const c = q.cloneNode(true); c.setAttribute("aria-hidden", "true"); trilho.appendChild(c); });
    let volta = 0, pos = 0, pausa = 0, visivel = false, raf = 0, ultimo = 0, meu = false;
    const medir = () => { volta = trilho.children[originais.length].offsetLeft - originais[0].offsetLeft; };
    const segurar = (ms) => { pausa = performance.now() + ms; };
    function quadro(t) {
      raf = requestAnimationFrame(quadro);
      const dt = Math.min(t - ultimo, 50); ultimo = t;
      if (t < pausa) { pos = v.scrollLeft; return; }
      pos += dt * 0.038;
      if (pos >= volta) pos -= volta;
      meu = true; v.scrollLeft = pos;
    }
    // qualquer gesto da pessoa pausa; a vitrine retoma sozinha depois
    ["pointerdown", "touchstart", "wheel"].forEach((ev) => v.addEventListener(ev, () => segurar(2600), { passive: true }));
    v.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") segurar(1e9); });
    v.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") segurar(300); });
    v.addEventListener("scroll", () => {
      if (meu) { meu = false; return; }
      if (performance.now() < pausa) segurar(2200);
      if (v.scrollLeft >= volta) v.scrollLeft -= volta;
    }, { passive: true });
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting; cancelAnimationFrame(raf);
      if (visivel) { medir(); pos = v.scrollLeft; ultimo = performance.now(); raf = requestAnimationFrame(quadro); }
    }).observe(v);
    addEventListener("resize", medir);
  }

  /* ---------- barra fixa e posts do Instagram sob demanda ---------- */
  function navegacao() {
    const nav = $("#nav"), hero = $(".hero");
    if (nav && hero) new IntersectionObserver(([e]) => nav.classList.toggle("visivel", !e.isIntersecting), { rootMargin: "-40% 0px 0px 0px" }).observe(hero);
    const links = $$(".nav-links a[href^='#']");
    links.forEach((a) => {
      const sec = $(a.getAttribute("href"));
      if (sec) new IntersectionObserver(([e]) => a.classList.toggle("ativo", e.isIntersecting), { rootMargin: "-45% 0px -50% 0px" }).observe(sec);
    });
  }
  function posts() {
    // cada post só carrega quando está chegando na tela (o Instagram pesa no celular)
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const f = document.createElement("iframe");
        f.src = e.target.dataset.post; f.loading = "lazy"; f.title = "Publicação de @fernandaliima18 no Instagram";
        f.setAttribute("scrolling", "no"); f.allow = "encrypted-media";
        e.target.appendChild(f);
      }
    }, { rootMargin: "300px 300px" });
    $$("[data-post]").forEach((p) => io.observe(p));
  }

  /* ---------- surgimentos ao rolar ---------- */
  function surgimentos() {
    gsap.set("[data-surgir]", { y: 34, opacity: 0 });
    ScrollTrigger.batch("[data-surgir]", {
      start: "top 90%", once: true,
      onEnter: (lote) => gsap.to(lote, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: 0.09, overwrite: true })
    });

    if (window.SplitText) {
      $$("[data-linhas]").forEach((el) => {
        SplitText.create(el, {
          type: "lines", mask: "lines", autoSplit: true,
          onSplit: (s) => gsap.from(s.lines, {
            yPercent: 115, rotation: 4, transformOrigin: "0% 100%", duration: 1.2, ease: "expo.out", stagger: 0.09,
            scrollTrigger: { trigger: el, start: "top 88%", once: true }
          })
        });
      });
    }

    // número que conta
    const conta = $("#conta");
    if (conta) {
      const fim = +conta.dataset.ate, o = { v: 0 };
      conta.textContent = "0";
      gsap.to(o, {
        v: fim, duration: 2.2, ease: "power3.out",
        onUpdate: () => { conta.textContent = Math.round(o.v); },
        scrollTrigger: { trigger: "#sistema", start: "top 72%", once: true }
      });
      gsap.from(".nucleo", { scale: 0.6, opacity: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: "#sistema", start: "top 78%", once: true } });
      gsap.from(".anel", { scale: 0.2, opacity: 0, duration: 1.8, ease: "expo.out", stagger: 0.12, scrollTrigger: { trigger: "#sistema", start: "top 78%", once: true } });
    }

    // planos: o preço cai e quica, o resto sobe
    $$("[data-plano]").forEach((p) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: p, start: "top 84%", once: true } });
      tl.from($(".plano-topo", p), { opacity: 0, x: -18, duration: 0.8, ease: "expo.out" }, 0)
        .from($(".preco-v", p), { y: -110, rotation: -9, duration: 1.15, ease: "bounce.out" }, 0)
        .from($(".preco-v", p), { opacity: 0, duration: 0.25, ease: "none" }, 0)
        .from($(".preco-x", p), { opacity: 0, x: 22, duration: 0.9, ease: "expo.out" }, 0.45)
        .from($$(".plano-lista li", p), { opacity: 0, y: 22, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 0.35);
    });

    // fotos: abrem de baixo para cima e deslizam por dentro da moldura
    $$("[data-foto]").forEach((m) => {
      gsap.from(m, { clipPath: "inset(100% 0% 0% 0% round 22px)", duration: 1.5, ease: "expo.inOut", scrollTrigger: { trigger: m, start: "top 86%", once: true } });
      gsap.fromTo($("img", m), { yPercent: -10.5 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: m, start: "top bottom", end: "bottom top", scrub: true } });
    });

    // @ final: as letras despencam
    const fa = $(".final-arroba");
    if (fa) {
      gsap.from($$(".letra", fa), {
        y: () => -innerHeight * sorteio(0.5, 0.8), rotation: () => sorteio(-40, 40), opacity: 0,
        duration: 1.3, ease: "bounce.out", stagger: { each: 0.045, from: "random" },
        scrollTrigger: { trigger: fa, start: "top 86%", once: true },
        onComplete: () => ima(fa, { raio: toque ? 110 : 170, forca: toque ? 34 : 52 })
      });
    }
  }

  /* ---------- abertura ---------- */
  function abertura() {
    const letras = $$(".nome .letra");
    gsap.set(letras, { y: () => -innerHeight * sorteio(0.75, 1.15), rotation: () => sorteio(-55, 55) });
    gsap.set([".hero-rotulo", ".hero-base > *"], { y: 26, opacity: 0 });
    gsap.set(".topo > *", { y: -16, opacity: 0 });
    gsap.set(".selo", { scale: 0, rotation: -120, opacity: 0 });
    raiz.classList.add("pronto");

    const tl = gsap.timeline();
    tl.from(".hero-foto img", { scale: 1.22, duration: 2.4, ease: "expo.out" }, 0)
      .from(".hero-foto", { opacity: 0, duration: 1.1, ease: "power2.out" }, 0)
      .to(letras, { y: 0, rotation: 0, duration: 1.45, ease: "bounce.out", stagger: { each: 0.075, from: "random" } }, 0.25)
      .to(".hero-rotulo", { y: 0, opacity: 0.82, duration: 1, ease: "expo.out" }, 1.2)
      .to(".hero-base > *", { y: 0, opacity: 1, duration: 1, ease: "expo.out", stagger: 0.1 }, 1.35)
      .to(".topo > *", { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.08 }, 1.3)
      .to(".selo", { scale: 1, rotation: 0, opacity: 1, duration: 1.3, ease: "back.out(1.6)" }, 1.25)
      .add(() => {
        // ao rolar, a gravidade solta as letras do nome
        gsap.to(letras, {
          y: () => sorteio(180, 520), rotation: () => sorteio(-80, 80), ease: "power1.in", immediateRender: false,
          stagger: { each: 0.02, from: "random" },
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 30%", scrub: 0.6, invalidateOnRefresh: true }
        });
        ima($(".nome"), { raio: toque ? 120 : 190, forca: toque ? 38 : 64 });
      }, 2.2);

    // a foto afunda devagar ao rolar
    gsap.to(".hero-foto", { yPercent: 9, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- início ---------- */
  function iniciar() {
    abertura();
    surgimentos();
    posicionarSatelites(false);
    navegacao(); posts(); carrossel(); vitrine();
    const selo = $(".selo"), hero = $(".hero"), fa = $(".final-arroba"), fim = $(".final");
    const meio = (el, pai) => () => {
      const a = el.getBoundingClientRect(), b = pai.getBoundingClientRect();
      return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
    };
    const c1 = $('[data-poeira="hero"]'), c2 = $('[data-poeira="final"]');
    if (c1) poeira(c1, meio(selo, hero));
    if (c2) poeira(c2, meio(fa, fim));
    addEventListener("load", () => ScrollTrigger.refresh());
  }

  const fontes = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontes, new Promise((r) => setTimeout(r, 1800))]).then(() => {
    try { iniciar(); } catch (erro) { raiz.classList.add("pronto"); console.error(erro); }
  });
})();
