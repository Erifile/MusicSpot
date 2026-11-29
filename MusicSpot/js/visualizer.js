const container = document.querySelector('.visualizer-container');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
// const audioPlayer = document.getElementById('audio-player');

ctx.clearRect(0, 0, canvas.width, canvas.height);



let audioCtx, analyser, source, dataArray, bufferLength;
let isInitialized = false;

let particles = [];
let shockwaves = [];
let lastFrameTime = performance.now();

// --- НАСТРОЙКИ ТРЕКА ---
const trackConfig = {
  bpm: 120,
  baseHue: 200,
  aggressionMult: 1.0
};

// даже если отправить в функцию целый объект track - она вытащит только bpm и genre
function setTrackMetadata({ bpm, genre } = {}) {
    trackConfig.bpm = (bpm && bpm > 40 && bpm < 250) ? Number(bpm) : 120;
    const g = (genre || '').toLowerCase();

    // 1. Альтернатива и инди (ставим ДО обычного рока!)
    if (g.includes('alt') || g.includes('indie') || g.includes('grunge')) {
        trackConfig.baseHue = 32;        // Теплый янтарно-оранжевый
        trackConfig.aggressionMult = 1.25;
    } 
    // 2. Тяжелая музыка и классический рок
    else if (g.includes('rock') || g.includes('metal') || g.includes('punk') || g.includes('core')) {
        trackConfig.baseHue = 10;        // Огненно-красный
        trackConfig.aggressionMult = 1.4;
    } 
    // 3. Рэп, хип-хоп, трэп, фонк
    else if (g.includes('rap') || g.includes('hip-hop') || g.includes('hip hop') || g.includes('trap') || g.includes('phonk')) {
        trackConfig.baseHue = 48;        // Насыщенный золотой / желтый
        trackConfig.aggressionMult = 1.3;
    } 
    // 4. Агрессивная электроника (DnB, Dubstep)
    else if (g.includes('drum') || g.includes('dnb') || g.includes('dubstep') || g.includes('bass')) {
        trackConfig.baseHue = 145;       // Кислотно-изумрудный
        trackConfig.aggressionMult = 1.5;
    } 
    // 5. Синтвейв, техно, электроника
    else if (g.includes('synth') || g.includes('electro') || g.includes('techno') || g.includes('trance')) {
        trackConfig.baseHue = 280;       // Неоновый фиолетовый
        trackConfig.aggressionMult = 1.15;
    } 
    // 6. Поп, хаус, танцевальная
    else if (g.includes('pop') || g.includes('house') || g.includes('dance') || g.includes('disco')) {
        trackConfig.baseHue = 325;       // Ярко-розовый / маджента
        trackConfig.aggressionMult = 1.1;
    } 
    // 7. Спокойная музыка (Чилл, эмбиент, лоу-фай, джаз)
    else if (g.includes('chill') || g.includes('ambient') || g.includes('lo-fi') || g.includes('jazz') || g.includes('acoustic')) {
        trackConfig.baseHue = 190;       // Мягкий голубой
        trackConfig.aggressionMult = 0.6;
    } 
    // 8. Всё остальное (по умолчанию)
    else {
        trackConfig.baseHue = 200;
        trackConfig.aggressionMult = 1.0;
    }
}

// --- АДАПТАЦИЯ ПОД РАЗМЕР КОНТЕЙНЕРА (70vh) ---
function resizeCanvas() {
  if (!container) return;
  const rect = container.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- ПЕРЕМЕННЫЕ ФИЗИКИ И ЗВУКА ---
let bassHistory = [];
const historySize = 25;
let prevBass = 0;

let currentMainRadius = 75;
let currentMidRadius = 48;
let currentHighRadius = 26;
let ringRotation = 0;

// --- НАСТРОЙКИ ЧАСТИЦ ---
const MAX_PARTICLES = 140;      // Максимум частиц на экране в пике
const PARTICLE_THRESHOLD = 0.6; // ПОРОГ ГРОМКОСТИ (0.0 = всегда есть, 0.18 = только когда трек раскачался)
let currentFlowSpeed = 0.8;
let impulseBoost = 0;
let lastBeatTime = 0;
let lastSpawnTime = 0;

function initAudio() {
  if (isInitialized) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.5;

  source = audioCtx.createMediaElementSource(audioPlayer);
  source.connect(analyser);
  analyser.connect(audioCtx.destination);
  bufferLength = analyser.frequencyBinCount;
  dataArray = new Uint8Array(bufferLength);
  isInitialized = true;
  lastFrameTime = performance.now();
  draw();
}

if (typeof audioPlayer !== 'undefined' && audioPlayer) {
  audioPlayer.addEventListener('play', () => {
    if (!isInitialized) {
      initAudio();
    } else if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    lastFrameTime = performance.now();
  });
}

// --- ЧАСТИЦЫ ---
class Particle {
  constructor(x, y, radius, color) {
    this.centerX = x;
    this.centerY = y;
    this.angle = Math.random() * Math.PI * 2;
    this.speedFactor = Math.random() * 0.5 + 0.75;
    this.size = Math.random() * 2 + 1.3;
    this.alpha = 0.95;
    this.decay = Math.random() * 0.01 + 0.008;
    this.distance = radius;
    this.color = color;
    this.x = x + Math.cos(this.angle) * radius;
    this.y = y + Math.sin(this.angle) * radius;
    this.prevX = this.x;
    this.prevY = this.y;
  }

  update(flowSpeed, dt, isBelowThreshold) {
    const timeScale = dt * 60;
    this.prevX = this.x;
    this.prevY = this.y;

    this.distance += this.speedFactor * flowSpeed * timeScale;
    this.x = this.centerX + Math.cos(this.angle) * this.distance;
    this.y = this.centerY + Math.sin(this.angle) * this.distance;

    // Если трек стал тише порога, ускоряем растворение
    const fadeMultiplier = isBelowThreshold ? 4.0 : 2.5;
    this.alpha -= this.decay * fadeMultiplier * timeScale;
  }

  draw() {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha * 0.45;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.size;
    ctx.beginPath();
    ctx.moveTo(this.prevX, this.prevY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- УДАРНЫЕ ВОЛНЫ ---
class Shockwave {
  constructor(x, y, radius, color) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
    this.alpha = 0.65;
    this.lineWidth = 2.5;
  }

  update(speed, dt) {
    const timeScale = dt * 60;
    this.radius += speed * timeScale;
    this.alpha -= 0.024 * timeScale;
    this.lineWidth = Math.max(0.5, this.lineWidth - 0.04 * timeScale);
  }

  draw() {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = this.lineWidth;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function draw() {
  requestAnimationFrame(draw);
  if (!isInitialized) return;

  const now = performance.now();
  const dt = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;

  analyser.getByteFrequencyData(dataArray);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const baseCenterX = canvas.width / 2;
  const baseCenterY = canvas.height / 2;

  // --- 1. ЧАСТОТНЫЙ АНАЛИЗ ---
  let bassSum = 0;
  let midSum = 0;
  let highSum = 0;

  for (let i = 0; i < 6; i++) bassSum += dataArray[i];
  for (let i = 12; i < 65; i++) midSum += dataArray[i];
  for (let i = 70; i < 150; i++) highSum += dataArray[i];

  const rawBass = bassSum / (6 * 255);
  const rawMid = midSum / (53 * 255);
  const rawHigh = highSum / (80 * 255);

  const punchBass = Math.pow(rawBass, 1.7);
  const punchMid = Math.pow(rawMid, 1.4);
  const punchHigh = Math.pow(rawHigh, 1.3);

  // --- 2. ДЕТЕКТОР СИЛЬНЫХ АКЦЕНТОВ ---
  bassHistory.push(rawBass);
  if (bassHistory.length > historySize) bassHistory.shift();
  const avgBass = bassHistory.reduce((a, b) => a + b, 0) / bassHistory.length;

  const bassDelta = rawBass - prevBass;
  prevBass = rawBass;

  const isHeavyBeat = (rawBass > avgBass * 1.18) &&
                      (bassDelta > 0.07) &&
                      (rawBass > 0.35) &&
                      (now - lastBeatTime > 300);

  if (isHeavyBeat) {
    lastBeatTime = now;
    impulseBoost = 3.5 * trackConfig.aggressionMult;
  }

  impulseBoost *= Math.pow(0.05, dt);

  const heaviness = (rawMid * 0.7 + rawHigh * 0.3) * trackConfig.aggressionMult;

  // --- 3. ЦВЕТ И ВИБРАЦИЯ ---
  const hueShift = heaviness * 70;
  const currentHue = (trackConfig.baseHue - hueShift + 360) % 360;
  const mainColor = `hsl(${currentHue}, 100%, 55%)`;
  const secondaryColor = `hsl(${(currentHue + 35) % 360}, 100%, 65%)`;

  let shakeX = 0;
  let shakeY = 0;
  if (heaviness > 0.42) {
    const shakeIntensity = (heaviness - 0.42) * 20;
    shakeX = (Math.random() - 0.5) * shakeIntensity;
    shakeY = (Math.random() - 0.5) * shakeIntensity;
  }
  const centerX = baseCenterX + shakeX;
  const centerY = baseCenterY + shakeY;

  // --- 4. ПРУЖИНА ДЛЯ КОЛЕЦ ---
  const baseRadius = 75;
  const targetMainRadius = baseRadius + (punchBass * 75);
  const mainSpeed = targetMainRadius > currentMainRadius ? 0.85 : 0.15;
  currentMainRadius += (targetMainRadius - currentMainRadius) * mainSpeed;

  const targetMidRadius = 46 + (punchMid * 28);
  currentMidRadius += (targetMidRadius - currentMidRadius) * (targetMidRadius > currentMidRadius ? 0.75 : 0.18);

  const targetHighRadius = 24 + (punchHigh * 18);
  currentHighRadius += (targetHighRadius - currentHighRadius) * (targetHighRadius > currentHighRadius ? 0.75 : 0.2);

  const beatsPerSecond = trackConfig.bpm / 60;
  ringRotation += beatsPerSecond * 0.8 * dt;

  // --- 5. РАСЧЕТ СКОРОСТИ ЧАСТИЦ ---
  const instantEnergy = (rawBass * 0.5) + (rawMid * 0.35) + (rawHigh * 0.15);
  const bpmFactor = trackConfig.bpm / 120;
  const dynamicCurve = Math.pow(instantEnergy, 2.2);

  const targetFlowSpeed = (0.7 + dynamicCurve * 14.0) * bpmFactor + impulseBoost;
  const lerpRate = targetFlowSpeed > currentFlowSpeed ? 0.35 : 0.18;
  currentFlowSpeed += (targetFlowSpeed - currentFlowSpeed) * lerpRate;

  // --- 6. ДИНАМИЧЕСКИЙ СПАВН ЧАСТИЦ И ВОЛН ---
  if (isHeavyBeat) {
    shockwaves.push(new Shockwave(centerX, centerY, currentMainRadius, mainColor));
  }

  const isBelowThreshold = instantEnergy < PARTICLE_THRESHOLD;

  if (!isBelowThreshold) {
    if (isHeavyBeat) {
      const burstCount = Math.min(10, MAX_PARTICLES - particles.length);
      for (let i = 0; i < burstCount; i++) {
        particles.push(new Particle(centerX, centerY, currentMainRadius, secondaryColor));
      }
    }

    const denom = Math.max(0.05, 1 - PARTICLE_THRESHOLD);
    const activeIntensity = Math.min(1, (instantEnergy - PARTICLE_THRESHOLD) / denom);
    const spawnInterval = Math.max(15, 85 - (activeIntensity * 70));

    if (now - lastSpawnTime > spawnInterval && particles.length < MAX_PARTICLES) {
      lastSpawnTime = now;
      const count = activeIntensity > 0.45 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        if (particles.length < MAX_PARTICLES) {
          const pColor = Math.random() > 0.4 ? mainColor : secondaryColor;
          particles.push(new Particle(centerX, centerY, currentMainRadius, pColor));
        }
      }
    }
  }

  // --- 7. ОТРИСОВКА ВНУТРЕННИХ КОЛЕЦ ---
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = secondaryColor;
  ctx.shadowBlur = 10;
  ctx.shadowColor = secondaryColor;
  ctx.beginPath();
  ctx.arc(centerX, centerY, currentMidRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(ringRotation);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = 0.4 + punchHigh * 0.6;

  const segments = 4;
  const gap = 0.25;
const arcLen = (Math.PI * 2) / segments - gap;
for (let i = 0; i < segments; i++) {
const startAngle = i * ((Math.PI * 2) / segments);
ctx.beginPath();
ctx.arc(0, 0, currentHighRadius, startAngle, startAngle + arcLen);
ctx.stroke();
}
ctx.restore();
// --- 8. ГЛАВНОЕ ВНЕШНЕЕ КОЛЬЦО ---
ctx.save();
ctx.lineWidth = 4 + (punchBass * 5);
ctx.strokeStyle = '#ffffff';
ctx.shadowBlur = 15 + (punchBass * 25);
ctx.shadowColor = mainColor;
ctx.beginPath();
ctx.arc(centerX, centerY, currentMainRadius, 0, Math.PI * 2);
ctx.stroke();
ctx.restore();
// --- 9. ОБНОВЛЕНИЕ И ОТРИСОВКА ЧАСТИЦ И ВОЛН ---
for (let i = shockwaves.length - 1; i >= 0; i--) {
shockwaves[i].update(currentFlowSpeed * 1.4, dt);
shockwaves[i].draw();
if (shockwaves[i].alpha <= 0) shockwaves.splice(i, 1);
}
for (let i = particles.length - 1; i >= 0; i--) {
particles[i].update(currentFlowSpeed, dt, isBelowThreshold);
particles[i].draw();
if (particles[i].alpha <= 0 || particles[i].distance > Math.max(canvas.width, canvas.height)) {
particles.splice(i, 1);
}
}
}
