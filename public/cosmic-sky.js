(function () {
  'use strict';

  if (window.__mollyCosmicSkyInstalled) return;
  window.__mollyCosmicSkyInstalled = true;

  const start = () => {
    if (!document.body || document.getElementById('molly-cosmic-sky')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'molly-cosmic-sky';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = [
      'position:fixed','inset:0','width:100%','height:100%','z-index:-2',
      'pointer-events:none','opacity:.94','contain:strict','transform:translateZ(0)'
    ].join(';');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const smallScreen = window.matchMedia('(max-width: 640px)');
    const random = (min, max) => min + Math.random() * (max - min);

    // Familiar atlas line figures for real IAU constellations.
    // Star-stick figures vary between atlases; these use recognizable traditional patterns.
    const constellations = [
      { name: 'OSA MAYOR', box: [0.035, 0.13, 0.235, 0.17],
        stars: [[.08,.56],[.18,.18],[.38,.27],[.42,.66],[.62,.38],[.78,.48],[.96,.62]],
        lines: [[0,1,2,3,0],[2,4,5,6]] },
      { name: 'CASIOPEA', box: [0.73, 0.08, 0.18, 0.13],
        stars: [[.04,.52],[.25,.12],[.49,.58],[.73,.18],[.96,.56]],
        lines: [[0,1,2,3,4]] },
      { name: 'ORIÓN', box: [0.36, 0.62, 0.16, 0.29],
        stars: [[.48,.02],[.22,.22],[.74,.23],[.31,.80],[.76,.82],[.37,.48],[.51,.50],[.65,.52]],
        lines: [[0,1,5,3],[0,2,7,4],[5,6,7],[1,2]] },
      { name: 'CISNE', box: [0.76, 0.34, 0.18, 0.24],
        stars: [[.5,.02],[.5,.48],[.08,.68],[.92,.68],[.5,.98]],
        lines: [[0,1,2],[1,3],[1,4]] },
      { name: 'LIRA', box: [0.61, 0.10, 0.11, 0.13],
        stars: [[.15,.42],[.56,.08],[.88,.34],[.72,.82],[.34,.86]],
        lines: [[0,1,2,3,4,0],[1,3]] },
      { name: 'LEO', box: [0.10, 0.69, 0.21, 0.18],
        stars: [[.10,.16],[.28,.05],[.43,.22],[.58,.42],[.80,.48],[.96,.72],[.67,.84],[.39,.75]],
        lines: [[0,1,2,3,4,5,6,7],[2,7]] },
      { name: 'ESCORPIO', box: [0.70, 0.69, 0.18, 0.25],
        stars: [[.08,.18],[.30,.12],[.49,.27],[.60,.47],[.76,.62],[.91,.83],[.73,.96],[.56,.85]],
        lines: [[0,1,2,3,4,5,6,7]] },
      { name: 'CRUZ DEL SUR', box: [0.055, 0.42, 0.11, 0.18],
        stars: [[.50,.02],[.50,.98],[.05,.49],[.95,.49],[.50,.49]],
        lines: [[0,4,1],[2,4,3]] },
      { name: 'ANDRÓMEDA', box: [0.34, 0.20, 0.24, 0.12],
        stars: [[.03,.80],[.29,.58],[.55,.33],[.79,.12],[.98,.02]],
        lines: [[0,1,2,3,4]] },
      { name: 'PEGASO', box: [0.39, 0.36, 0.21, 0.18],
        stars: [[.08,.12],[.91,.08],[.84,.88],[.12,.92]],
        lines: [[0,1,2,3,0]] },
      { name: 'AURIGA', box: [0.08, 0.34, 0.15, 0.17],
        stars: [[.48,.03],[.05,.43],[.25,.90],[.77,.88],[.98,.37]],
        lines: [[0,1,2,3,4,0]] },
      { name: 'TAURO', box: [0.81, 0.57, 0.15, 0.13],
        stars: [[.48,.52],[.21,.28],[.05,.08],[.76,.32],[.96,.05],[.76,.80]],
        lines: [[0,1,2],[0,3,4],[0,5]] }
    ];

    // Four constellations per page, selected deterministically and spaced along the sky.
    const pathSeed = [...location.pathname].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
    const visibleConstellations = Array.from({ length: 4 }, (_, index) => ({
      ...constellations[(pathSeed + index * 3) % constellations.length],
      pathOrder: index
    }));

    let width = 0, height = 0, pixelRatio = 1;
    const motionStartedAt = performance.now();
    let ambientStars = [];
    let animationFrame = 0, lastFrame = 0;
    let nextMeteor = 0, nextAsteroid = 0;
    let meteor = null, asteroid = null, running = false;

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.65);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const count = Math.max(70, Math.min(190, Math.round(width * height / (smallScreen.matches ? 7600 : 6200))));
      ambientStars = Array.from({ length: count }, () => ({
        x: random(0, width), y: random(0, height),
        radius: random(.35, 1.15), alpha: random(.22, .72),
        phase: random(0, Math.PI * 2), speed: random(.00035, .0014),
        sparkle: Math.random() > .88,
        sparklePhase: random(0, Math.PI * 2),
        sparkleSpeed: random(.00065, .00125),
        tint: Math.random() > .82 ? '205,216,255' : '239,242,255'
      }));
      draw(performance.now(), true);
    }

    function mapPoint(group, point, time) {
      // El cielo acompaña el desplazamiento con parallax lateral y deriva suave en dos ejes.
      const driftX = reducedMotion.matches ? 0 : Math.sin(time * .000035 + group.pathOrder * 1.7) * 20;
      const driftY = reducedMotion.matches ? 0 : Math.cos(time * .00003 + group.pathOrder) * 12;
      const scrollOffset = (window.scrollY || window.pageYOffset || 0) * .56;
      const cycleDistance = height * 3.42;
      const slowSkyDrift = reducedMotion.matches || !cycleDistance
        ? 0
        : ((time - motionStartedAt) * .012) % cycleDistance;
      const slowSkyDriftX = reducedMotion.matches || !width
        ? 0
        : Math.sin((time - motionStartedAt) * .000075 + group.pathOrder * 1.1) * Math.min(34, width * .028);
      const skyTravel = scrollOffset + slowSkyDrift;
      const wrappedTravel = cycleDistance
        ? ((skyTravel % cycleDistance) + cycleDistance) % cycleDistance
        : skyTravel;
      const scrollLateral = reducedMotion.matches
        ? 0
        : Math.sin(scrollOffset * .004 + group.pathOrder * .85) * Math.min(30, width * .035);
      const top = (group.pathOrder * 1.03 + .13) * height - wrappedTravel + driftY;
      const sizeScale = smallScreen.matches ? .78 : 1;
      return {
        x: (group.box[0] + point[0] * group.box[2] * sizeScale) * width + driftX + scrollLateral + slowSkyDriftX,
        y: top + point[1] * Math.min(group.box[3] * height * sizeScale, height * .17),
        top,
        groupHeight: Math.min(group.box[3] * height * sizeScale, height * .17)
      };
    }

    function drawConstellations(time) {
      const labelSize = smallScreen.matches ? 6.5 : 8;
      const pulse = reducedMotion.matches ? .28 : .22 + (Math.sin(time * .00032) + 1) * .035;

      for (const group of visibleConstellations) {
        const first = mapPoint(group, [0, 0], time);
        const heightOfGroup = first.groupHeight;
        if (first.top > height + 90 || first.top + heightOfGroup < -90) continue;

        // Fade each constellation in as it enters the viewport, then out as it leaves.
        const enter = Math.max(0, Math.min(1, (height + 80 - first.top) / 150));
        const leave = Math.max(0, Math.min(1, (first.top + heightOfGroup + 80) / 150));
        const visibility = Math.min(enter, leave, 1);
        const lineColor = 'rgba(151,169,222,' + (pulse * visibility).toFixed(3) + ')';
        const points = group.stars.map(point => mapPoint(group, point, time));

        ctx.lineWidth = .8;
        ctx.strokeStyle = lineColor;
        ctx.beginPath();
        for (const chain of group.lines) {
          chain.forEach((starIndex, index) => {
            const point = points[starIndex];
            if (!point) return;
            if (index === 0) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
          });
        }
        ctx.stroke();

        points.forEach((point, index) => {
          const bright = index === 0 || index === Math.floor(points.length / 2);
          const radius = bright ? 1.65 : 1.05;
          const phase = group.pathOrder * .93 + index * 1.71;
          const twinkle = reducedMotion.matches ? .72 : .43 + (Math.sin(time * .00135 + phase) + 1) * .27;
          ctx.beginPath();
          ctx.fillStyle = 'rgba(239,243,255,' + (Math.max(.22, twinkle) * visibility).toFixed(3) + ')';
          ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
          ctx.fill();
          if (bright) {
            // Fixed-size soft halo: only its brightness changes, never the star's scale.
            const halo = reducedMotion.matches ? .07 : .035 + (Math.sin(time * .0011 + phase) + 1) * .045;
            ctx.beginPath();
            ctx.fillStyle = 'rgba(195,209,255,' + (halo * visibility).toFixed(3) + ')';
            ctx.arc(point.x, point.y, 4.8, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        if (width > 420) {
          const labelPoint = mapPoint(group, [0, 1.12], time);
          ctx.font = '500 ' + labelSize + 'px system-ui, sans-serif';
          ctx.fillStyle = 'rgba(178,190,225,' + (.25 * visibility) + ')';
          ctx.fillText(group.name, labelPoint.x, labelPoint.y);
        }
      }
    }

    function drawAmbientStars(time) {
      for (const star of ambientStars) {
        const shimmer = reducedMotion.matches
          ? 1
          : .72 + .28 * (Math.sin(time * star.speed + star.phase) + 1) / 2;
        const alpha = star.alpha * shimmer;
        const driftX = reducedMotion.matches ? 0 : Math.sin(time * .00012 + star.phase) * 5;
        const driftY = reducedMotion.matches ? 0 : Math.cos(time * .00010 + star.phase * .8) * 3;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + star.tint + ',' + alpha.toFixed(3) + ')';
        ctx.arc(star.x + driftX, star.y + driftY, star.radius, 0, Math.PI * 2);
        ctx.fill();

        if (star.sparkle && !reducedMotion.matches) {
          const glint = (Math.sin(time * star.sparkleSpeed + star.sparklePhase) + 1) / 2;
          if (glint > .68) {
            ctx.save();
            ctx.globalAlpha = (glint - .68) * .34;
            ctx.strokeStyle = 'rgba(210,220,255,.8)';
            ctx.lineWidth = .55;
            const reach = star.radius * (2.2 + glint * .8);
            const x = star.x + driftX, y = star.y + driftY;
            ctx.beginPath();
            ctx.moveTo(x - reach, y);
            ctx.lineTo(x + reach, y);
            ctx.moveTo(x, y - reach);
            ctx.lineTo(x, y + reach);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    function launchMeteor(now) {
      meteor = {
        start: now, duration: random(850, 1450),
        x: random(width * .38, width * .98), y: random(height * .04, height * .55),
        length: random(85, 155), travelX: random(-260, -170), travelY: random(210, 330)
      };
      nextMeteor = now + random(18000, 34000);
    }

    function launchAsteroid(now) {
      asteroid = {
        start: now, duration: random(2600, 4100),
        x: random(width * .72, width * 1.04), y: random(height * .12, height * .68),
        travelX: random(-190, -110), travelY: random(95, 170),
        size: random(3.2, 5.8), rotation: random(0, Math.PI * 2), seed: random(0, 100)
      };
      nextAsteroid = now + random(52000, 89000);
    }

    function drawMeteor(now) {
      if (!meteor) return;
      const progress = Math.min(1, (now - meteor.start) / meteor.duration);
      const fade = Math.sin(Math.PI * progress);
      const x = meteor.x + meteor.travelX * progress;
      const y = meteor.y + meteor.travelY * progress;
      const tailX = x + meteor.length * .72;
      const tailY = y - meteor.length * .9;
      const gradient = ctx.createLinearGradient(tailX, tailY, x, y);
      gradient.addColorStop(0, 'rgba(191,207,255,0)');
      gradient.addColorStop(.62, 'rgba(205,218,255,' + (.42 * fade) + ')');
      gradient.addColorStop(1, 'rgba(255,255,255,' + (.94 * fade) + ')');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,255,255,' + (.9 * fade) + ')';
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      if (progress >= 1) meteor = null;
    }

    function drawAsteroid(now) {
      if (!asteroid) return;
      const progress = Math.min(1, (now - asteroid.start) / asteroid.duration);
      const fade = Math.sin(Math.PI * progress);
      const x = asteroid.x + asteroid.travelX * progress;
      const y = asteroid.y + asteroid.travelY * progress;
      const size = asteroid.size;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(asteroid.rotation + progress * .7);
      ctx.fillStyle = 'rgba(177,184,202,' + (.76 * fade) + ')';
      ctx.strokeStyle = 'rgba(226,232,255,' + (.48 * fade) + ')';
      ctx.lineWidth = .7;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const radius = size * (.72 + .28 * Math.sin(i * 2.3 + asteroid.seed));
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(65,72,92,' + (.55 * fade) + ')';
      ctx.beginPath();
      ctx.arc(-size * .16, -size * .12, size * .18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(190,202,237,' + (.22 * fade) + ')';
      ctx.lineWidth = .7;
      ctx.beginPath();
      ctx.moveTo(x + 8, y - 5);
      ctx.lineTo(x + 34, y - 22);
      ctx.stroke();
      if (progress >= 1) asteroid = null;
    }

    function draw(now, staticOnly) {
      ctx.clearRect(0, 0, width, height);
      drawAmbientStars(now);
      drawConstellations(now);
      if (!staticOnly && !reducedMotion.matches) {
        if (!meteor && now >= nextMeteor) launchMeteor(now);
        if (!asteroid && now >= nextAsteroid) launchAsteroid(now);
        drawMeteor(now);
        drawAsteroid(now);
      }
    }

    function frame(now) {
      if (!running || document.hidden || reducedMotion.matches) {
        running = false;
        animationFrame = 0;
        return;
      }
      if (now - lastFrame >= 28) {
        draw(now, false);
        lastFrame = now;
      }
      animationFrame = window.requestAnimationFrame(frame);
    }

    function startAnimation() {
      if (reducedMotion.matches || document.hidden || running) {
        if (reducedMotion.matches) draw(performance.now(), true);
        return;
      }
      running = true;
      lastFrame = 0;
      const now = performance.now();
      nextMeteor = now + random(9000, 18000);
      nextAsteroid = now + random(30000, 52000);
      animationFrame = window.requestAnimationFrame(frame);
    }

    function stopAnimation() {
      running = false;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }

    const style = document.createElement('style');
    style.id = 'molly-cosmic-sky-motion';
    style.textContent =
      '#molly-cosmic-sky{position:fixed!important;inset:0!important;z-index:-2!important;pointer-events:none!important;animation:molly-cosmos-drift 165s ease-in-out infinite;transform-origin:center center}' +
      'html body::before{transform-origin:center center;animation:molly-constellation-drift 190s ease-in-out infinite}' +
      '@keyframes molly-cosmos-drift{0%,100%{transform:translate3d(-.85vw,.48vh,0) scale(1.025)}25%{transform:translate3d(.55vw,-.62vh,0) scale(1.035)}50%{transform:translate3d(.9vw,.52vh,0) scale(1.025)}75%{transform:translate3d(-.48vw,-.55vh,0) scale(1.035)}}' +
      '@keyframes molly-constellation-drift{0%,100%{transform:translate3d(-.62vw,.34vh,0) scale(1.018)}25%{transform:translate3d(.42vw,-.46vh,0) scale(1.025)}50%{transform:translate3d(.68vw,.38vh,0) scale(1.018)}75%{transform:translate3d(-.36vw,-.4vh,0) scale(1.025)}}' +
      '@media(prefers-reduced-motion:reduce){#molly-cosmic-sky,html body::before{animation:none!important;transform:none!important}}';
    document.head.appendChild(style);

    resize();
    nextMeteor = performance.now() + random(9000, 18000);
    nextAsteroid = performance.now() + random(30000, 52000);
    startAnimation();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAnimation();
      else startAnimation();
    });
    reducedMotion.addEventListener?.('change', () => {
      if (reducedMotion.matches) {
        stopAnimation();
        meteor = null;
        asteroid = null;
        draw(performance.now(), true);
      } else startAnimation();
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else start();
})();
