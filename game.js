const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const ui = {
  intro: document.querySelector("#intro"),
  death: document.querySelector("#death"),
  deathStats: document.querySelector("#deathStats"),
  start: document.querySelector("#start"),
  restart: document.querySelector("#restart"),
  hpText: document.querySelector("#hpText"),
  mpText: document.querySelector("#mpText"),
  xpBar: document.querySelector("#xpBar"),
  level: document.querySelector("#level"),
  gold: document.querySelector("#gold"),
  kills: document.querySelector("#kills"),
  toast: document.querySelector("#toast"),
  skillBasic: document.querySelector("#skillBasic"),
  skillDash: document.querySelector("#skillDash"),
  skillNova: document.querySelector("#skillNova"),
};

const keys = new Set();
const mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };
const state = {
  running: false,
  time: 0,
  last: 0,
  spawnTimer: 0,
  wave: 1,
  kills: 0,
  gold: 0,
  shake: 0,
  toastUntil: 0,
  enemies: [],
  projectiles: [],
  particles: [],
  drops: [],
  damageTexts: [],
};

const hero = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  r: 17,
  hp: 120,
  maxHp: 120,
  mp: 60,
  maxMp: 60,
  level: 1,
  xp: 0,
  xpNeed: 80,
  speed: 245,
  damage: 23,
  attackCd: 0,
  dashCd: 0,
  novaCd: 0,
  invuln: 0,
};

const rand = (min, max) => Math.random() * (max - min) + min;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function reset() {
  Object.assign(state, {
    running: true,
    time: 0,
    last: performance.now(),
    spawnTimer: 0,
    wave: 1,
    kills: 0,
    gold: 0,
    shake: 0,
    enemies: [],
    projectiles: [],
    particles: [],
    drops: [],
    damageTexts: [],
  });

  Object.assign(hero, {
    x: canvas.width / 2,
    y: canvas.height / 2,
    hp: 120,
    maxHp: 120,
    mp: 60,
    maxMp: 60,
    level: 1,
    xp: 0,
    xpNeed: 80,
    speed: 245,
    damage: 23,
    attackCd: 0,
    dashCd: 0,
    novaCd: 0,
    invuln: 0,
  });

  ui.intro.classList.add("hidden");
  ui.death.classList.add("hidden");
  showToast("灰烬礼拜堂苏醒了");
  for (let i = 0; i < 5; i += 1) spawnEnemy(true);
}

function showToast(text) {
  ui.toast.textContent = text;
  ui.toast.classList.add("show");
  state.toastUntil = state.time + 2.1;
}

function angleToMouse() {
  return Math.atan2(mouse.y - hero.y, mouse.x - hero.x);
}

function spawnEnemy(initial = false) {
  const side = Math.floor(rand(0, 4));
  const margin = initial ? 130 : 36;
  let x = rand(margin, canvas.width - margin);
  let y = rand(margin, canvas.height - margin);
  if (!initial) {
    if (side === 0) y = -30;
    if (side === 1) x = canvas.width + 30;
    if (side === 2) y = canvas.height + 30;
    if (side === 3) x = -30;
  }
  const elite = Math.random() < Math.min(0.22, 0.04 + state.wave * 0.012);
  state.enemies.push({
    x,
    y,
    r: elite ? 22 : 15,
    hp: elite ? 90 + state.wave * 12 : 38 + state.wave * 7,
    maxHp: elite ? 90 + state.wave * 12 : 38 + state.wave * 7,
    speed: elite ? rand(66, 88) : rand(76, 112),
    damage: elite ? 14 : 7,
    hitCd: 0,
    elite,
    tint: elite ? "#d25858" : "#8e7962",
  });
}

function attack() {
  if (hero.attackCd > 0) return;
  hero.attackCd = 0.34;
  const angle = angleToMouse();
  state.projectiles.push({
    x: hero.x + Math.cos(angle) * 26,
    y: hero.y + Math.sin(angle) * 26,
    vx: Math.cos(angle) * 620,
    vy: Math.sin(angle) * 620,
    r: 7,
    life: 0.44,
    damage: hero.damage,
    kind: "bolt",
  });
  burst(hero.x + Math.cos(angle) * 28, hero.y + Math.sin(angle) * 28, "#e6b268", 7, 130);
}

function dash() {
  if (hero.dashCd > 0 || hero.mp < 14) return;
  hero.mp -= 14;
  hero.dashCd = 2.1;
  hero.invuln = 0.32;
  const angle = angleToMouse();
  hero.x = clamp(hero.x + Math.cos(angle) * 150, 26, canvas.width - 26);
  hero.y = clamp(hero.y + Math.sin(angle) * 150, 26, canvas.height - 26);
  burst(hero.x, hero.y, "#6fd2d0", 24, 280);
}

function nova() {
  if (hero.novaCd > 0 || hero.mp < 28) return;
  hero.mp -= 28;
  hero.novaCd = 5.8;
  state.shake = 0.16;
  burst(hero.x, hero.y, "#d54942", 42, 360);
  for (const enemy of state.enemies) {
    const d = dist(hero, enemy);
    if (d < 150) damageEnemy(enemy, hero.damage * 1.7, enemy.x, enemy.y);
  }
}

function damageEnemy(enemy, amount, x, y) {
  enemy.hp -= amount;
  state.damageTexts.push({ x, y, text: Math.round(amount), life: 0.7, vy: -34 });
  burst(x, y, enemy.elite ? "#ff7777" : "#c7a275", 5, 80);
  if (enemy.hp <= 0) killEnemy(enemy);
}

function killEnemy(enemy) {
  state.kills += 1;
  state.gold += enemy.elite ? Math.floor(rand(12, 24)) : Math.floor(rand(3, 9));
  hero.xp += enemy.elite ? 36 : 18;
  if (Math.random() < (enemy.elite ? 0.72 : 0.22)) {
    state.drops.push({
      x: enemy.x,
      y: enemy.y,
      r: 8,
      life: 12,
      kind: Math.random() < 0.52 ? "relic" : "potion",
      bob: rand(0, 10),
    });
  }
  while (hero.xp >= hero.xpNeed) levelUp();
}

function levelUp() {
  hero.xp -= hero.xpNeed;
  hero.level += 1;
  hero.xpNeed = Math.floor(hero.xpNeed * 1.34);
  hero.maxHp += 18;
  hero.maxMp += 8;
  hero.damage += 5;
  hero.hp = hero.maxHp;
  hero.mp = hero.maxMp;
  state.shake = 0.2;
  showToast(`等级 ${hero.level} · 伤害提升`);
  burst(hero.x, hero.y, "#f2d47b", 56, 420);
}

function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = rand(0, Math.PI * 2);
    const v = rand(speed * 0.25, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rand(0.24, 0.75),
      max: 0.75,
      color,
      size: rand(1.4, 3.8),
    });
  }
}

function pickup(drop) {
  if (drop.kind === "potion") {
    hero.hp = clamp(hero.hp + 32, 0, hero.maxHp);
    hero.mp = clamp(hero.mp + 18, 0, hero.maxMp);
    showToast("生命药剂");
  } else {
    const roll = Math.random();
    if (roll < 0.38) {
      hero.damage += 3;
      showToast("遗物：裂骨刃 +3 伤害");
    } else if (roll < 0.7) {
      hero.speed += 12;
      showToast("遗物：夜行靴 +速度");
    } else {
      hero.maxHp += 14;
      hero.hp += 14;
      showToast("遗物：铁心 +生命");
    }
  }
  burst(drop.x, drop.y, drop.kind === "potion" ? "#d54942" : "#f2d47b", 18, 210);
}

function update(dt) {
  state.time += dt;
  state.wave = 1 + Math.floor(state.time / 24);
  if (state.toastUntil < state.time) ui.toast.classList.remove("show");

  hero.attackCd = Math.max(0, hero.attackCd - dt);
  hero.dashCd = Math.max(0, hero.dashCd - dt);
  hero.novaCd = Math.max(0, hero.novaCd - dt);
  hero.invuln = Math.max(0, hero.invuln - dt);
  hero.mp = clamp(hero.mp + dt * 5.6, 0, hero.maxMp);
  if (mouse.down) attack();

  const mx = (keys.has("d") || keys.has("arrowright")) - (keys.has("a") || keys.has("arrowleft"));
  const my = (keys.has("s") || keys.has("arrowdown")) - (keys.has("w") || keys.has("arrowup"));
  const mag = Math.hypot(mx, my) || 1;
  hero.x = clamp(hero.x + (mx / mag) * hero.speed * dt, 22, canvas.width - 22);
  hero.y = clamp(hero.y + (my / mag) * hero.speed * dt, 22, canvas.height - 22);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    const pack = Math.min(5, 1 + Math.floor(state.wave / 2));
    for (let i = 0; i < pack; i += 1) spawnEnemy();
    state.spawnTimer = Math.max(0.72, 2.4 - state.wave * 0.08);
  }

  for (const enemy of state.enemies) {
    const dx = hero.x - enemy.x;
    const dy = hero.y - enemy.y;
    const d = Math.hypot(dx, dy) || 1;
    enemy.x += (dx / d) * enemy.speed * dt;
    enemy.y += (dy / d) * enemy.speed * dt;
    enemy.hitCd = Math.max(0, enemy.hitCd - dt);
    if (d < enemy.r + hero.r && enemy.hitCd <= 0 && hero.invuln <= 0) {
      enemy.hitCd = 0.92;
      hero.hp -= enemy.damage;
      state.shake = 0.12;
      burst(hero.x, hero.y, "#b82f34", 14, 210);
      if (hero.hp <= 0) die();
    }
  }

  for (const p of state.projectiles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    for (const enemy of state.enemies) {
      if (enemy.hp > 0 && Math.hypot(enemy.x - p.x, enemy.y - p.y) < enemy.r + p.r) {
        p.life = 0;
        damageEnemy(enemy, p.damage, p.x, p.y);
        break;
      }
    }
  }

  state.enemies = state.enemies.filter((enemy) => enemy.hp > 0);
  state.projectiles = state.projectiles.filter((p) => p.life > 0);

  for (const drop of state.drops) {
    drop.life -= dt;
    drop.bob += dt * 7;
    if (dist(hero, drop) < 34) {
      drop.life = 0;
      pickup(drop);
    }
  }
  state.drops = state.drops.filter((drop) => drop.life > 0);

  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.9;
    pt.vy *= 0.9;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  for (const text of state.damageTexts) {
    text.y += text.vy * dt;
    text.life -= dt;
  }
  state.damageTexts = state.damageTexts.filter((text) => text.life > 0);
  state.shake = Math.max(0, state.shake - dt);
  updateHud();
}

function die() {
  state.running = false;
  hero.hp = 0;
  updateHud();
  ui.deathStats.textContent = `等级 ${hero.level}，击杀 ${state.kills}，金币 ${state.gold}`;
  ui.death.classList.remove("hidden");
}

function updateHud() {
  ui.hpText.textContent = `${Math.ceil(hero.hp)} / ${hero.maxHp}`;
  ui.mpText.textContent = `${Math.floor(hero.mp)} / ${hero.maxMp}`;
  ui.xpBar.style.width = `${(hero.xp / hero.xpNeed) * 100}%`;
  ui.level.textContent = `Lv ${hero.level}`;
  ui.gold.textContent = `${state.gold} gold`;
  ui.kills.textContent = `${state.kills} slain`;
  ui.skillBasic.classList.toggle("cooling", hero.attackCd > 0);
  ui.skillDash.classList.toggle("cooling", hero.dashCd > 0);
  ui.skillNova.classList.toggle("cooling", hero.novaCd > 0);
}

function drawFloor() {
  ctx.fillStyle = "#111214";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.globalAlpha = 0.38;
  for (let x = -80; x < canvas.width + 80; x += 80) {
    for (let y = -80; y < canvas.height + 80; y += 80) {
      const shade = ((x + y) / 80) % 2 === 0 ? "#181719" : "#121316";
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x, y + 40);
      ctx.lineTo(x + 40, y);
      ctx.lineTo(x + 80, y + 40);
      ctx.lineTo(x + 40, y + 80);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(224, 141, 60, 0.16)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 90 + i * 58, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawActor(actor, color, stroke = "#0a0a0b") {
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, actor.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function draw() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(rand(-7, 7) * state.shake * 8, rand(-7, 7) * state.shake * 8);
  }
  drawFloor();

  for (const drop of state.drops) {
    const y = drop.y + Math.sin(drop.bob) * 4;
    ctx.fillStyle = drop.kind === "potion" ? "#d94b48" : "#f3c85f";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(drop.x, y - 10);
    ctx.lineTo(drop.x + 9, y);
    ctx.lineTo(drop.x, y + 10);
    ctx.lineTo(drop.x - 9, y);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const p of state.projectiles) {
    ctx.fillStyle = "#f0be70";
    ctx.shadowColor = "#e08d3c";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const enemy of state.enemies) {
    drawActor(enemy, enemy.tint);
    const w = enemy.r * 2.1;
    ctx.fillStyle = "rgba(0,0,0,.6)";
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.r - 13, w, 4);
    ctx.fillStyle = enemy.elite ? "#ff7373" : "#d6a061";
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.r - 13, w * (enemy.hp / enemy.maxHp), 4);
  }

  const facing = angleToMouse();
  drawActor(hero, hero.invuln > 0 ? "#75d9dc" : "#d8d0bc", "#4c2b26");
  ctx.strokeStyle = "#e4a85b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hero.x, hero.y);
  ctx.lineTo(hero.x + Math.cos(facing) * 29, hero.y + Math.sin(facing) * 29);
  ctx.stroke();

  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.font = "700 16px Inter, sans-serif";
  ctx.textAlign = "center";
  for (const text of state.damageTexts) {
    ctx.globalAlpha = clamp(text.life / 0.7, 0, 1);
    ctx.fillStyle = "#fff0c6";
    ctx.fillText(text.text, text.x, text.y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function loop(now) {
  const dt = Math.min(0.033, (now - state.last) / 1000 || 0);
  state.last = now;
  if (state.running) update(dt);
  draw();
  requestAnimationFrame(loop);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (!state.running) return;
  if (key === " " || key === "enter") attack();
  if (key === "shift") dash();
  if (key === "e") nova();
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener("mousemove", (event) => Object.assign(mouse, canvasPoint(event)));
canvas.addEventListener("mousedown", (event) => {
  Object.assign(mouse, canvasPoint(event));
  if (event.button === 0) {
    mouse.down = true;
    attack();
  }
  if (event.button === 2) dash();
});
canvas.addEventListener("mouseup", () => {
  mouse.down = false;
});
canvas.addEventListener("contextmenu", (event) => event.preventDefault());

ui.start.addEventListener("click", reset);
ui.restart.addEventListener("click", reset);
ui.skillBasic.addEventListener("click", attack);
ui.skillDash.addEventListener("click", dash);
ui.skillNova.addEventListener("click", nova);

updateHud();
requestAnimationFrame(loop);
