const STORAGE_KEY = "endless-traffic-racer-high-score";
const FUN_MODE = 0;

// Tiny procedural sounds keep the project self-contained with no audio files.
class AudioManager {
  constructor() {
    this.audioContext = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioContext = new AudioContextClass();
      }
    }

    if (this.audioContext && this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
  }

  setMuted(isMuted) {
    this.muted = isMuted;
  }

  playTone(frequency, duration, type = "sine", volume = 0.04, sweep = 0) {
    if (this.muted) {
      return;
    }

    this.ensureContext();
    if (!this.audioContext) {
      return;
    }

    const now = this.audioContext.currentTime;
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.linearRampToValueAtTime(frequency + sweep, now + duration);

    gainNode.gain.setValueAtTime(volume, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playCollect() {
    this.playTone(660, 0.12, "triangle", 0.05, 180);
  }

  playNearMiss() {
    this.playTone(440, 0.14, "square", 0.035, 90);
  }

  playBoost() {
    this.playTone(580, 0.2, "sawtooth", 0.045, 260);
  }

  playCrash() {
    this.playTone(160, 0.36, "sawtooth", 0.06, -110);
  }

  playButton() {
    this.playTone(520, 0.08, "triangle", 0.03, 40);
  }
}

// The player's car glides toward a target X position for smooth steering.
class PlayerCar {
  constructor(game) {
    this.game = game;
    this.width = 56;
    this.height = 104;
    this.x = game.width / 2 - this.width / 2;
    this.y = game.height - this.height - 28;
    this.targetX = this.x;
    this.speed = 480;
    this.color = "#ff5b6e";
    this.glowColor = "rgba(255, 91, 110, 0.35)";
    this.boostTimer = 0;
  }

  get bounds() {
    return {
      x: this.x + 6,
      y: this.y + 8,
      width: this.width - 12,
      height: this.height - 16
    };
  }

  reset() {
    this.x = this.game.width / 2 - this.width / 2;
    this.targetX = this.x;
    this.boostTimer = 0;
  }

  setTargetX(targetX) {
    this.targetX = this.game.clampCarX(targetX, this.width);
  }

  move(direction, deltaTime) {
    this.targetX += direction * this.speed * deltaTime;
    this.targetX = this.game.clampCarX(this.targetX, this.width);
  }

  activateBoost(duration = 3.5) {
    this.boostTimer = Math.max(this.boostTimer, duration);
  }

  update(deltaTime) {
    const smoothing = 1 - Math.pow(0.0001, deltaTime);
    this.x += (this.targetX - this.x) * smoothing;

    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - deltaTime);
    }
  }

  render(ctx) {
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    const boosted = this.boostTimer > 0;

    ctx.save();
    ctx.translate(centerX, centerY);

    ctx.shadowBlur = boosted ? 24 : 18;
    ctx.shadowColor = boosted ? "rgba(255, 215, 87, 0.75)" : this.glowColor;

    ctx.fillStyle = boosted ? "#ffd857" : this.color;
    this.roundRect(ctx, -this.width / 2, -this.height / 2, this.width, this.height, 18);
    ctx.fill();

    ctx.fillStyle = boosted ? "#fff6d4" : "#ffd4db";
    this.roundRect(ctx, -this.width / 2 + 10, -this.height / 2 + 18, this.width - 20, 30, 12);
    ctx.fill();

    ctx.fillStyle = "#24345d";
    this.roundRect(ctx, -this.width / 2 + 8, -this.height / 2 + 8, 14, 22, 8);
    ctx.fill();
    this.roundRect(ctx, this.width / 2 - 22, -this.height / 2 + 8, 14, 22, 8);
    ctx.fill();
    this.roundRect(ctx, -this.width / 2 + 8, this.height / 2 - 30, 14, 22, 8);
    ctx.fill();
    this.roundRect(ctx, this.width / 2 - 22, this.height / 2 - 30, 14, 22, 8);
    ctx.fill();

    ctx.fillStyle = boosted ? "#ff9e2c" : "#ffffff";
    ctx.fillRect(-7, -this.height / 2 + 12, 14, this.height - 24);

    ctx.fillStyle = boosted ? "#fff4cc" : "#9ee8ff";
    this.roundRect(ctx, -16, -8, 32, 34, 10);
    ctx.fill();

    if (FUN_MODE === 1) {
      this.drawFunnyEyes(ctx, boosted);
    }

    if (boosted) {
      ctx.fillStyle = "rgba(255, 229, 131, 0.65)";
      ctx.beginPath();
      ctx.moveTo(-12, this.height / 2 - 2);
      ctx.lineTo(0, this.height / 2 + 24 + Math.sin(this.game.elapsedTime * 18) * 6);
      ctx.lineTo(12, this.height / 2 - 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  drawFunnyEyes(ctx, boosted) {
    const eyeY = -18;
    const eyeOffsetX = 10;
    const pupilOffset = Math.sin(this.game.elapsedTime * 6) * 1.6;

    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.ellipse(-eyeOffsetX, eyeY, 8, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeOffsetX, eyeY, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = boosted ? "#ff8c00" : "#24345d";
    ctx.beginPath();
    ctx.arc(-eyeOffsetX + pupilOffset, eyeY + 1, 3.8, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + pupilOffset, eyeY + 1, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(36, 52, 93, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeY - 7, 7, Math.PI, Math.PI * 2);
    ctx.arc(eyeOffsetX, eyeY - 7, 7, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }
}

// Traffic cars are simple canvas shapes with randomized colors and sizes.
class TrafficCar {
  constructor(game, lane, y, speed, scale = 1) {
    this.game = game;
    this.lane = lane;
    this.width = (48 + Math.random() * 12) * scale;
    this.height = (90 + Math.random() * 20) * scale;
    this.x = game.getLaneCenter(lane) - this.width / 2;
    this.y = y;
    this.speed = speed;
    this.color = TrafficCar.randomColor();
    this.windowColor = Math.random() > 0.5 ? "#dff7ff" : "#ffe8f3";
    this.nearMissAwarded = false;
  }

  static randomColor() {
    const colors = ["#6c8cff", "#ff7c5c", "#ffca4d", "#53d7a7", "#ff74b1", "#8a7dff"];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  get bounds() {
    return {
      x: this.x + 6,
      y: this.y + 8,
      width: this.width - 12,
      height: this.height - 16
    };
  }

  update(deltaTime, speedMultiplier) {
    this.y += this.speed * speedMultiplier * deltaTime;
  }

  render(ctx) {
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.shadowBlur = 12;
    ctx.shadowColor = "rgba(25, 40, 82, 0.18)";

    ctx.fillStyle = this.color;
    this.roundRect(ctx, -this.width / 2, -this.height / 2, this.width, this.height, 16);
    ctx.fill();

    ctx.fillStyle = this.windowColor;
    this.roundRect(ctx, -this.width / 2 + 10, -this.height / 2 + 16, this.width - 20, 26, 10);
    ctx.fill();

    ctx.fillStyle = "#20335f";
    const tireWidth = 11;
    const tireHeight = 20;
    ctx.fillRect(-this.width / 2 + 6, -this.height / 2 + 10, tireWidth, tireHeight);
    ctx.fillRect(this.width / 2 - 17, -this.height / 2 + 10, tireWidth, tireHeight);
    ctx.fillRect(-this.width / 2 + 6, this.height / 2 - 30, tireWidth, tireHeight);
    ctx.fillRect(this.width / 2 - 17, this.height / 2 - 30, tireWidth, tireHeight);

    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    ctx.fillRect(-4, -this.height / 2 + 10, 8, this.height - 20);

    ctx.restore();
  }

  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }
}

// Collectibles add bonus points and temporary boost energy.
class Collectible {
  constructor(game, lane, kind = "star") {
    this.game = game;
    this.kind = kind;
    this.size = kind === "boost" ? 28 : 22;
    this.x = game.getLaneCenter(lane);
    this.y = -40;
    this.speed = 240 + Math.random() * 40;
    this.rotation = Math.random() * Math.PI * 2;
  }

  get bounds() {
    return {
      x: this.x - this.size,
      y: this.y - this.size,
      width: this.size * 2,
      height: this.size * 2
    };
  }

  update(deltaTime, speedMultiplier) {
    this.y += this.speed * speedMultiplier * deltaTime;
    this.rotation += deltaTime * 3.4;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    if (this.kind === "boost") {
      ctx.shadowBlur = 18;
      ctx.shadowColor = "rgba(255, 207, 87, 0.6)";
      ctx.fillStyle = "#ffd54f";
      ctx.beginPath();
      ctx.moveTo(0, -this.size);
      ctx.lineTo(this.size * 0.62, 0);
      ctx.lineTo(0, this.size);
      ctx.lineTo(-this.size * 0.62, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fff2bc";
      ctx.beginPath();
      ctx.moveTo(0, -this.size * 0.52);
      ctx.lineTo(this.size * 0.28, 0);
      ctx.lineTo(0, this.size * 0.52);
      ctx.lineTo(-this.size * 0.28, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.shadowBlur = 16;
      ctx.shadowColor = "rgba(255, 214, 85, 0.65)";
      ctx.fillStyle = "#ffd655";
      this.drawStar(ctx, this.size, this.size * 0.48, 5);
      ctx.fill();
      ctx.fillStyle = "#fff8d9";
      this.drawStar(ctx, this.size * 0.45, this.size * 0.2, 5);
      ctx.fill();
    }

    ctx.restore();
  }

  drawStar(ctx, outerRadius, innerRadius, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const angle = (Math.PI / points) * i - Math.PI / 2;
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
  }
}

// The Game class owns state, update flow, rendering, and UI wiring.
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = canvas.width;
    this.height = canvas.height;
    this.laneCount = 4;
    this.roadWidth = Math.min(320, this.width - 70);
    this.roadX = (this.width - this.roadWidth) / 2;
    this.roadMargin = 18;

    this.player = new PlayerCar(this);
    this.trafficCars = [];
    this.collectibles = [];
    this.particles = [];
    this.stars = this.createStars(60);
    this.clouds = this.createClouds(7);
    this.keys = new Set();
    this.audio = new AudioManager();

    this.score = 0;
    this.highScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
    this.distance = 0;
    this.elapsedTime = 0;
    this.gameSpeed = 1;
    this.baseTrafficSpeed = 280;
    this.spawnInterval = 0.9;
    this.spawnTimer = 0;
    this.collectibleTimer = 0;
    this.roadOffset = 0;
    this.flashTimer = 0;
    this.shakeTimer = 0;
    this.shakeStrength = 0;
    this.running = false;
    this.paused = false;
    this.gameOver = false;
    this.lastTimestamp = 0;
    this.bonusMessage = "Ready";
    this.dayPhase = 0;
    this.roadPalette = {
      main: "#39445f",
      edge: "#2d3650",
      stripe: "rgba(255, 255, 255, 0.9)",
      shine: "rgba(255, 255, 255, 0.08)"
    };
    this.roadColorTimer = 0;
    this.touchSteeringActive = false;

    this.elements = {
      startOverlay: document.getElementById("startOverlay"),
      pauseOverlay: document.getElementById("pauseOverlay"),
      gameOverOverlay: document.getElementById("gameOverOverlay"),
      scoreValue: document.getElementById("scoreValue"),
      highScoreValue: document.getElementById("highScoreValue"),
      bonusText: document.getElementById("bonusText"),
      finalScoreText: document.getElementById("finalScoreText"),
      bestScoreText: document.getElementById("bestScoreText"),
      playBtn: document.getElementById("playBtn"),
      replayBtn: document.getElementById("replayBtn"),
      pauseBtn: document.getElementById("pauseBtn"),
      resumeBtn: document.getElementById("resumeBtn"),
      muteBtn: document.getElementById("muteBtn"),
      leftTouch: document.getElementById("leftTouch"),
      rightTouch: document.getElementById("rightTouch")
    };

    this.registerEvents();
    this.updateHud();
    this.render();
    requestAnimationFrame((timestamp) => this.loop(timestamp));
  }

  registerEvents() {
    window.addEventListener("keydown", (event) => {
      if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D", " "].includes(event.key)) {
        event.preventDefault();
      }

      if (event.key === " ") {
        if (this.running && !this.gameOver) {
          this.togglePause();
        }
        return;
      }

      this.keys.add(event.key.toLowerCase());
    });

    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });

    this.elements.playBtn.addEventListener("click", () => {
      this.audio.playButton();
      this.start();
    });

    this.elements.replayBtn.addEventListener("click", () => {
      this.audio.playButton();
      this.start();
    });

    this.elements.pauseBtn.addEventListener("click", () => {
      this.audio.playButton();
      this.togglePause();
    });

    this.elements.resumeBtn.addEventListener("click", () => {
      this.audio.playButton();
      this.togglePause(false);
    });

    this.elements.muteBtn.addEventListener("click", () => {
      this.audio.setMuted(!this.audio.muted);
      this.elements.muteBtn.textContent = this.audio.muted ? "Unmute" : "Mute";
    });

    const bindTouchButton = (element, direction) => {
      const press = (event) => {
        event.preventDefault();
        this.keys.add(direction);
      };

      const release = (event) => {
        event.preventDefault();
        this.keys.delete(direction);
      };

      ["touchstart", "mousedown"].forEach((type) => element.addEventListener(type, press, { passive: false }));
      ["touchend", "touchcancel", "mouseup", "mouseleave"].forEach((type) =>
        element.addEventListener(type, release, { passive: false })
      );
    };

    bindTouchButton(this.elements.leftTouch, "touchleft");
    bindTouchButton(this.elements.rightTouch, "touchright");

    const updateTouchSteering = (event) => {
      if (!this.running || this.paused || this.gameOver) {
        return;
      }

      event.preventDefault();
      const touch = event.touches[0];
      if (!touch) {
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const touchX = touch.clientX - rect.left;
      const scaleX = this.width / rect.width;
      const targetX = touchX * scaleX - this.player.width / 2;

      this.touchSteeringActive = true;
      this.keys.delete("touchleft");
      this.keys.delete("touchright");
      this.player.setTargetX(targetX);
    };

    this.canvas.addEventListener("touchstart", updateTouchSteering, { passive: false });
    this.canvas.addEventListener("touchmove", updateTouchSteering, { passive: false });
    this.canvas.addEventListener(
      "touchend",
      () => {
        this.touchSteeringActive = false;
      },
      { passive: true }
    );
    this.canvas.addEventListener(
      "touchcancel",
      () => {
        this.touchSteeringActive = false;
      },
      { passive: true }
    );
  }

  start() {
    this.running = true;
    this.paused = false;
    this.gameOver = false;
    this.score = 0;
    this.distance = 0;
    this.elapsedTime = 0;
    this.gameSpeed = 1;
    this.spawnInterval = 0.9;
    this.spawnTimer = 0;
    this.collectibleTimer = 0;
    this.roadOffset = 0;
    this.flashTimer = 0;
    this.shakeTimer = 0;
    this.shakeStrength = 0;
    this.bonusMessage = "Ready";
    this.dayPhase = 0;
    this.roadColorTimer = 0;
    this.roadPalette = {
      main: "#39445f",
      edge: "#2d3650",
      stripe: "rgba(255, 255, 255, 0.9)",
      shine: "rgba(255, 255, 255, 0.08)"
    };

    this.player.reset();
    this.trafficCars = [];
    this.collectibles = [];
    this.particles = [];
    this.createOpeningTraffic();
    this.hideOverlay(this.elements.startOverlay);
    this.hideOverlay(this.elements.pauseOverlay);
    this.hideOverlay(this.elements.gameOverOverlay);
    this.updateHud();
  }

  createOpeningTraffic() {
    for (let i = 0; i < 3; i += 1) {
      const lane = Math.floor(Math.random() * this.laneCount);
      this.trafficCars.push(new TrafficCar(this, lane, -200 - i * 240, this.baseTrafficSpeed + i * 10));
    }
  }

  togglePause(forceState) {
    if (!this.running || this.gameOver) {
      return;
    }

    this.paused = typeof forceState === "boolean" ? forceState : !this.paused;
    if (this.paused) {
      this.showOverlay(this.elements.pauseOverlay);
    } else {
      this.hideOverlay(this.elements.pauseOverlay);
      this.lastTimestamp = 0;
    }
  }

  endGame() {
    this.gameOver = true;
    this.running = false;
    this.audio.playCrash();
    this.flashTimer = 0.35;
    this.shakeTimer = 0.4;
    this.shakeStrength = 8;

    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem(STORAGE_KEY, String(this.highScore));
    }

    this.elements.finalScoreText.textContent = `Score: ${this.score}`;
    this.elements.bestScoreText.textContent = `Best: ${this.highScore}`;
    this.showOverlay(this.elements.gameOverOverlay);
    this.updateHud();
  }

  loop(timestamp) {
    if (!this.lastTimestamp) {
      this.lastTimestamp = timestamp;
    }

    const deltaTime = Math.min(0.033, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    if (!this.paused && this.running && !this.gameOver) {
      this.update(deltaTime);
    } else {
      this.updateScreenEffects(deltaTime);
    }

    this.render();
    requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    this.distance += deltaTime * (90 + this.gameSpeed * 14);
    this.score = Math.floor(this.distance);
    this.dayPhase += deltaTime * 0.04;
    this.gameSpeed = 1 + Math.min(2.2, this.elapsedTime * 0.04);
    this.spawnInterval = Math.max(0.38, 0.92 - this.elapsedTime * 0.008);
    this.roadOffset = (this.roadOffset + deltaTime * 420 * this.gameSpeed) % 90;
    this.collectibleTimer += deltaTime;
    this.spawnTimer += deltaTime;

    this.handleInput(deltaTime);
    this.player.update(deltaTime);

    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTraffic();
      this.spawnTimer = 0;
    }

    if (this.collectibleTimer >= 2.8) {
      this.spawnCollectible();
      this.collectibleTimer = 0;
    }

    this.updateTraffic(deltaTime);
    this.updateCollectibles(deltaTime);
    this.updateParticles(deltaTime);
    this.updateBackgroundElements(deltaTime);
    this.updateFunMode(deltaTime);
    this.updateScreenEffects(deltaTime);
    this.checkCollisions();
    this.updateHud();
  }

  updateFunMode(deltaTime) {
    if (FUN_MODE !== 2) {
      return;
    }

    this.roadColorTimer += deltaTime;
    if (this.roadColorTimer >= 3) {
      this.roadColorTimer = 0;
      this.randomizeRoadPalette();
    }
  }

  updateScreenEffects(deltaTime) {
    this.flashTimer = Math.max(0, this.flashTimer - deltaTime);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - deltaTime);
      if (this.shakeTimer === 0) {
        this.shakeStrength = 0;
      }
    }
  }

  handleInput(deltaTime) {
    if (this.touchSteeringActive) {
      return;
    }

    const movingLeft = this.keys.has("arrowleft") || this.keys.has("a") || this.keys.has("touchleft");
    const movingRight = this.keys.has("arrowright") || this.keys.has("d") || this.keys.has("touchright");

    if (movingLeft && !movingRight) {
      this.player.move(-1, deltaTime);
    }

    if (movingRight && !movingLeft) {
      this.player.move(1, deltaTime);
    }
  }

  updateTraffic(deltaTime) {
    const playerBounds = this.player.bounds;
    const removalY = this.height + 140;

    this.trafficCars.forEach((car) => {
      car.update(deltaTime, this.gameSpeed);

      const verticalDistance = car.y - (playerBounds.y + playerBounds.height);
      const sameLaneZone = Math.abs(car.x - playerBounds.x) < this.laneWidth();

      if (!car.nearMissAwarded && sameLaneZone && verticalDistance > -18 && verticalDistance < 18) {
        car.nearMissAwarded = true;
        this.score += 10;
        this.distance += 10;
        this.bonusMessage = "Near Miss +10";
        this.audio.playNearMiss();
        this.emitBurst(playerBounds.x + playerBounds.width / 2, playerBounds.y + 10, "#7af2ff", 8);
      }
    });

    this.trafficCars = this.trafficCars.filter((car) => car.y < removalY);
  }

  updateCollectibles(deltaTime) {
    const removalY = this.height + 60;
    this.collectibles.forEach((item) => item.update(deltaTime, this.gameSpeed));
    this.collectibles = this.collectibles.filter((item) => item.y < removalY);
  }

  updateParticles(deltaTime) {
    this.particles.forEach((particle) => {
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      particle.life -= deltaTime;
      particle.vx *= 0.99;
      particle.vy *= 0.99;
    });

    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  updateBackgroundElements(deltaTime) {
    this.stars.forEach((star) => {
      star.y += star.speed * deltaTime * (0.45 + this.gameSpeed * 0.22);
      if (star.y > this.height + 10) {
        star.y = -10;
        star.x = Math.random() * this.width;
      }
    });

    this.clouds.forEach((cloud) => {
      cloud.y += cloud.speed * deltaTime * 0.3;
      if (cloud.y > this.height + 80) {
        cloud.y = -100;
        cloud.x = 20 + Math.random() * (this.width - 40);
      }
    });
  }

  spawnTraffic() {
    const occupiedLanes = new Set(
      this.trafficCars
        .filter((car) => car.y < 150)
        .map((car) => car.lane)
    );

    const possibleLanes = Array.from({ length: this.laneCount }, (_, index) => index).filter(
      (lane) => !occupiedLanes.has(lane)
    );

    const laneChoices = possibleLanes.length ? possibleLanes : [Math.floor(Math.random() * this.laneCount)];
    const lane = laneChoices[Math.floor(Math.random() * laneChoices.length)];
    const scale = 0.92 + Math.random() * 0.22;
    const car = new TrafficCar(this, lane, -140, this.baseTrafficSpeed + Math.random() * 60, scale);
    this.trafficCars.push(car);

    if (Math.random() > 0.76 && possibleLanes.length > 1) {
      const secondLane = laneChoices.find((candidate) => candidate !== lane);
      if (typeof secondLane === "number") {
        this.trafficCars.push(
          new TrafficCar(this, secondLane, -320, this.baseTrafficSpeed + 20 + Math.random() * 70, 0.94)
        );
      }
    }
  }

  spawnCollectible() {
    const lane = Math.floor(Math.random() * this.laneCount);
    const kind = Math.random() > 0.78 ? "boost" : "star";
    this.collectibles.push(new Collectible(this, lane, kind));
  }

  checkCollisions() {
    const playerBounds = this.player.bounds;

    for (const trafficCar of this.trafficCars) {
      if (this.isColliding(playerBounds, trafficCar.bounds)) {
        this.emitBurst(playerBounds.x + playerBounds.width / 2, playerBounds.y + 20, "#ffffff", 18);
        this.endGame();
        return;
      }
    }

    this.collectibles = this.collectibles.filter((item) => {
      if (!this.isColliding(playerBounds, item.bounds)) {
        return true;
      }

      if (item.kind === "boost") {
        this.player.activateBoost();
        this.distance += 30;
        this.score += 30;
        this.bonusMessage = "Turbo Boost!";
        this.audio.playBoost();
        this.emitBurst(item.x, item.y, "#ffd857", 14);
      } else {
        this.distance += 20;
        this.score += 20;
        this.bonusMessage = "Star +20";
        this.audio.playCollect();
        this.emitBurst(item.x, item.y, "#fff4a8", 10);
      }

      return false;
    });
  }

  emitBurst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 180;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4 + Math.random() * 0.35,
        size: 2 + Math.random() * 4,
        color
      });
    }
  }

  isColliding(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  getLaneCenter(lane) {
    const laneWidth = this.roadWidth / this.laneCount;
    return this.roadX + laneWidth * lane + laneWidth / 2;
  }

  laneWidth() {
    return this.roadWidth / this.laneCount;
  }

  clampCarX(targetX, width) {
    return Math.max(this.roadX + this.roadMargin, Math.min(targetX, this.roadX + this.roadWidth - width - this.roadMargin));
  }

  randomizeRoadPalette() {
    const palettes = [
      { main: "#39445f", edge: "#2d3650", stripe: "rgba(255, 255, 255, 0.9)", shine: "rgba(255, 255, 255, 0.08)" },
      { main: "#5a327a", edge: "#41215c", stripe: "rgba(255, 248, 140, 0.95)", shine: "rgba(255, 255, 255, 0.12)" },
      { main: "#0f6a72", edge: "#0b4950", stripe: "rgba(255, 255, 255, 0.95)", shine: "rgba(163, 255, 237, 0.12)" },
      { main: "#9a4a2e", edge: "#6d311e", stripe: "rgba(255, 242, 170, 0.95)", shine: "rgba(255, 255, 255, 0.1)" },
      { main: "#2d5f38", edge: "#1f4327", stripe: "rgba(245, 255, 189, 0.95)", shine: "rgba(255, 255, 255, 0.1)" }
    ];

    const currentMain = this.roadPalette.main;
    const choices = palettes.filter((palette) => palette.main !== currentMain);
    this.roadPalette = choices[Math.floor(Math.random() * choices.length)];
  }

  createStars(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: 1 + Math.random() * 2.8,
      speed: 22 + Math.random() * 35,
      twinkle: Math.random() * Math.PI * 2
    }));
  }

  createClouds(count) {
    return Array.from({ length: count }, () => ({
      x: 20 + Math.random() * (this.width - 40),
      y: Math.random() * this.height,
      size: 26 + Math.random() * 48,
      speed: 18 + Math.random() * 16
    }));
  }

  showOverlay(element) {
    element.classList.remove("hidden");
    element.classList.add("active");
  }

  hideOverlay(element) {
    element.classList.add("hidden");
    element.classList.remove("active");
  }

  updateHud() {
    this.elements.scoreValue.textContent = this.score;
    this.elements.highScoreValue.textContent = this.highScore;
    this.elements.bonusText.textContent = this.player.boostTimer > 0 ? `Boost ${this.player.boostTimer.toFixed(1)}s` : this.bonusMessage;
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.save();
    if (this.shakeTimer > 0) {
      const shakeX = (Math.random() - 0.5) * this.shakeStrength;
      const shakeY = (Math.random() - 0.5) * this.shakeStrength;
      ctx.translate(shakeX, shakeY);
    }

    this.drawSky(ctx);
    this.drawStars(ctx);
    this.drawClouds(ctx);
    this.drawGrass(ctx);
    this.drawRoad(ctx);
    this.drawCollectibles(ctx);
    this.drawTraffic(ctx);
    this.player.render(ctx);
    this.drawParticles(ctx);
    this.drawRoadHighlights(ctx);
    this.drawBoostTrail(ctx);

    if (this.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.flashTimer * 0.65})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }

  drawSky(ctx) {
    const cycle = (Math.sin(this.dayPhase) + 1) / 2;
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, this.mixColors("#8ee3ff", "#173567", cycle));
    gradient.addColorStop(0.55, this.mixColors("#d2f7ff", "#335d95", cycle));
    gradient.addColorStop(1, this.mixColors("#f9f6cf", "#4f6fa9", cycle));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawStars(ctx) {
    const cycle = (Math.sin(this.dayPhase) + 1) / 2;
    const opacity = 0.15 + cycle * 0.75;
    this.stars.forEach((star) => {
      const twinkle = (Math.sin(this.elapsedTime * 3 + star.twinkle) + 1) / 2;
      ctx.fillStyle = `rgba(255, 255, 255, ${opacity * (0.4 + twinkle * 0.6)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawClouds(ctx) {
    const cycle = (Math.sin(this.dayPhase) + 1) / 2;
    const alpha = 0.18 + (1 - cycle) * 0.22;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    this.clouds.forEach((cloud) => {
      ctx.beginPath();
      ctx.arc(cloud.x - cloud.size * 0.35, cloud.y, cloud.size * 0.34, 0, Math.PI * 2);
      ctx.arc(cloud.x, cloud.y - cloud.size * 0.1, cloud.size * 0.42, 0, Math.PI * 2);
      ctx.arc(cloud.x + cloud.size * 0.34, cloud.y, cloud.size * 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawGrass(ctx) {
    const leftGradient = ctx.createLinearGradient(0, 0, this.roadX, 0);
    leftGradient.addColorStop(0, "#43c875");
    leftGradient.addColorStop(1, "#74df8c");
    ctx.fillStyle = leftGradient;
    ctx.fillRect(0, 0, this.roadX, this.height);

    const rightGradient = ctx.createLinearGradient(this.roadX + this.roadWidth, 0, this.width, 0);
    rightGradient.addColorStop(0, "#74df8c");
    rightGradient.addColorStop(1, "#43c875");
    ctx.fillStyle = rightGradient;
    ctx.fillRect(this.roadX + this.roadWidth, 0, this.width - (this.roadX + this.roadWidth), this.height);

    for (let y = -40; y < this.height + 50; y += 80) {
      const shiftedY = y + (this.roadOffset * 0.45) % 80;
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(this.roadX / 2, shiftedY, 14, 0, Math.PI * 2);
      ctx.arc(this.width - this.roadX / 2, shiftedY + 22, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRoad(ctx) {
    ctx.fillStyle = this.roadPalette.main;
    ctx.fillRect(this.roadX, 0, this.roadWidth, this.height);

    ctx.fillStyle = this.roadPalette.edge;
    ctx.fillRect(this.roadX, 0, 10, this.height);
    ctx.fillRect(this.roadX + this.roadWidth - 10, 0, 10, this.height);

    ctx.fillStyle = "#fefefe";
    ctx.fillRect(this.roadX + 8, 0, 4, this.height);
    ctx.fillRect(this.roadX + this.roadWidth - 12, 0, 4, this.height);

    const laneWidth = this.laneWidth();
    ctx.lineWidth = 5;
    ctx.strokeStyle = this.roadPalette.stripe;
    ctx.setLineDash([34, 26]);
    ctx.lineDashOffset = -this.roadOffset;

    for (let lane = 1; lane < this.laneCount; lane += 1) {
      const x = this.roadX + laneWidth * lane;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }

    ctx.setLineDash([]);
  }

  drawCollectibles(ctx) {
    this.collectibles.forEach((item) => item.render(ctx));
  }

  drawTraffic(ctx) {
    this.trafficCars.forEach((car) => car.render(ctx));
  }

  drawParticles(ctx) {
    this.particles.forEach((particle) => {
      ctx.fillStyle = particle.color;
      ctx.globalAlpha = Math.max(0, particle.life * 1.8);
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  drawRoadHighlights(ctx) {
    ctx.fillStyle = this.roadPalette.shine;
    ctx.fillRect(this.roadX + 16, 0, 18, this.height);
    ctx.fillRect(this.roadX + this.roadWidth - 34, 0, 18, this.height);
  }

  drawBoostTrail(ctx) {
    if (this.player.boostTimer <= 0) {
      return;
    }

    const x = this.player.x + this.player.width / 2;
    const y = this.player.y + this.player.height - 10;
    ctx.strokeStyle = "rgba(255, 218, 87, 0.6)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 45 + Math.sin(this.elapsedTime * 22) * 8);
    ctx.stroke();
  }

  mixColors(colorA, colorB, amount) {
    const parse = (color) => color.match(/\w\w/g).map((part) => parseInt(part, 16));
    const [r1, g1, b1] = parse(colorA);
    const [r2, g2, b2] = parse(colorB);
    const mix = (first, second) => Math.round(first + (second - first) * amount);
    return `rgb(${mix(r1, r2)}, ${mix(g1, g2)}, ${mix(b1, b2)})`;
  }
}

const canvas = document.getElementById("gameCanvas");
new Game(canvas);
