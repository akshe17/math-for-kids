"use strict";

/* =========================================================
   MATH FOR KIDS — APPLICATION LOGIC
   Uses HTML5 Audio elements for sound effects
   ========================================================= */

/* ---------------------------------------------------------
   1. SOUND ENGINE - Using HTML5 Audio elements
--------------------------------------------------------- */
const SoundEngine = (() => {
  let muted = false;
  let volume = 0.4;

  // Get audio elements
  const audioClick = document.getElementById("audio-click");
  const audioCorrect = document.getElementById("audio-correct");
  const audioWrong = document.getElementById("audio-wrong");
  const audioChime = document.getElementById("audio-chime");
  const audioComplete = document.getElementById("audio-complete");
  const audioTimeUp = document.getElementById("audio-timeup");
  const audioBgMusic = document.getElementById("audio-bgmusic");

  // Set initial volume
  function setVolume(v) {
    volume = v;
    const vol = muted ? 0 : volume;
    audioClick.volume = vol * 0.7;
    audioCorrect.volume = vol * 0.8;
    audioWrong.volume = vol * 0.8;
    audioChime.volume = vol * 0.5;
    audioComplete.volume = vol * 0.9;
    audioTimeUp.volume = vol * 0.8;
    audioBgMusic.volume = vol * 0.3;
  }

  function setMuted(m) {
    muted = m;
    setVolume(volume);
  }

  // Play sound with reset (allows rapid replay)
  function playAudio(audioElement) {
    if (muted) return;
    try {
      audioElement.currentTime = 0;
      audioElement.play().catch((e) => console.warn("Audio play failed:", e));
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  // ---- Sound effect functions ----
  function click() {
    playAudio(audioClick);
  }

  function correct() {
    playAudio(audioCorrect);
  }

  function wrong() {
    playAudio(audioWrong);
  }

  function newQuestion() {
    playAudio(audioChime);
  }

  function complete() {
    playAudio(audioComplete);
  }

  function timeUp() {
    playAudio(audioTimeUp);
  }

  // ---- Background music ----
  function startMusic() {
    if (muted) return;
    try {
      audioBgMusic.currentTime = 0;
      audioBgMusic.play().catch((e) => console.warn("Music play failed:", e));
    } catch (e) {
      console.warn("Music error:", e);
    }
  }

  function stopMusic() {
    try {
      audioBgMusic.pause();
      audioBgMusic.currentTime = 0;
    } catch (e) {
      console.warn("Stop music error:", e);
    }
  }

  function ensureContext() {
    // HTML5 Audio doesn't need context
  }

  // Set initial volume
  setVolume(0.4);

  return {
    setVolume,
    setMuted,
    click,
    correct,
    wrong,
    newQuestion,
    complete,
    timeUp,
    startMusic,
    stopMusic,
    ensureContext,
  };
})();

/* ---------------------------------------------------------
   2. BACKGROUND DECORATIONS
--------------------------------------------------------- */
function initBackgroundDecorations() {
  const container = document.getElementById("bgDecorations");
  const glyphs = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const colors = ["#3AA6FF", "#FF4FA3", "#FFC93C", "#33D69F", "#9B7EDE"];
  const count = window.innerWidth < 640 ? 6 : 12;

  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "deco";
    el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    el.style.color = colors[Math.floor(Math.random() * colors.length)];
    const size = 20 + Math.random() * 30;
    el.style.fontSize = `${size}px`;
    el.style.left = `${Math.random() * 100}vw`;
    el.style.setProperty("--drift", `${Math.random() * 120 - 60}px`);
    const duration = 14 + Math.random() * 16;
    el.style.animationDuration = `${duration}s`;
    el.style.animationDelay = `-${Math.random() * duration}s`;
    container.appendChild(el);
  }
}

/* ---------------------------------------------------------
   3. SCREEN / NAVIGATION MANAGER
--------------------------------------------------------- */
function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => {
    s.classList.toggle("active", s.dataset.screen === name);
  });
}

/* ---------------------------------------------------------
   4. GAME STATE
--------------------------------------------------------- */
const GameState = {
  difficulty: null,
  operator: null,
  currentOperator: null,
  numA: 0,
  numB: 0,
  correctAnswer: 0,
  score: 0,
  correctCount: 0,
  wrongCount: 0,
  totalQuestions: 10,
  questionIndex: 0,
  answered: false,
  startTime: null,
  timerInterval: null,
  timeLimit: 300,
  timeRemaining: 300,
  gameOver: false,
  timeUpScreen: false,
};

// ALL difficulties use numbers 0-10
const DIFFICULTY_RANGES = {
  easy: 10,
  medium: 10,
  hard: 10,
};

// Time limits: Easy=5min, Medium=3min, Hard=1min
const TIME_LIMITS = {
  easy: 300,
  medium: 180,
  hard: 60,
};

const OPERATOR_META = {
  add: { symbol: "+", label: "Addition" },
  subtract: { symbol: "−", label: "Subtraction" },
  multiply: { symbol: "×", label: "Multiplication" },
  divide: { symbol: "÷", label: "Division" },
};

/* ---------------------------------------------------------
   5. QUESTION GENERATOR
--------------------------------------------------------- */
function randInt(max) {
  return Math.floor(Math.random() * (max + 1));
}

function generateQuestion() {
  const max = DIFFICULTY_RANGES[GameState.difficulty];
  let operator = GameState.operator;
  if (operator === "random") {
    const ops = ["add", "subtract", "multiply", "divide"];
    operator = ops[randInt(ops.length - 1)];
  }
  GameState.currentOperator = operator;

  let a, b, answer;

  switch (operator) {
    case "add": {
      a = randInt(max);
      b = randInt(max);
      answer = a + b;
      break;
    }
    case "subtract": {
      a = randInt(max);
      b = randInt(max);
      if (b > a) [a, b] = [b, a];
      answer = a - b;
      break;
    }
    case "multiply": {
      a = randInt(10);
      b = randInt(10);
      answer = a * b;
      break;
    }
    case "divide": {
      b = 1 + randInt(10);
      const quotient = randInt(Math.floor(10 / b));
      a = b * quotient;
      answer = quotient;
      break;
    }
  }

  GameState.numA = a;
  GameState.numB = b;
  GameState.correctAnswer = answer;
  GameState.answered = false;

  renderQuestion();
}

function renderQuestion() {
  const meta = OPERATOR_META[GameState.currentOperator];
  document.getElementById("cardA").textContent = GameState.numA;
  document.getElementById("cardB").textContent = GameState.numB;
  document.getElementById("operatorSymbol").textContent = meta.symbol;
  document.getElementById("hudOperator").textContent = meta.label;

  const answerInput = document.getElementById("answerInput");
  answerInput.value = "";
  answerInput.disabled = false;

  ["cardA", "cardB"].forEach((id) => {
    const el = document.getElementById(id);
    el.classList.remove("bounce-in");
    void el.offsetWidth;
    el.classList.add("bounce-in");
  });

  document.getElementById("feedbackBanner").textContent = "";
  document.getElementById("feedbackBanner").className = "feedback-banner";
  document.getElementById("hintBox").hidden = true;
  document.getElementById("hintBox").textContent = "";

  document.getElementById("checkBtn").hidden = false;
  document.getElementById("nextBtn").hidden = true;
  document.getElementById("nextBtn").innerHTML =
    '<svg class="icon"><use href="#icon-skip"/></svg> Next Question';

  SoundEngine.newQuestion();
  answerInput.focus({ preventScroll: true });
}

/* ---------------------------------------------------------
   6. GAME SCREEN WIRING
--------------------------------------------------------- */
function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function updateTimerBar() {
  const fill = document.getElementById("timerBarFill");
  if (!fill) return;
  const pct = GameState.timeLimit
    ? Math.max(0, (GameState.timeRemaining / GameState.timeLimit) * 100)
    : 0;
  fill.style.width = `${pct}%`;
  fill.classList.toggle("low", pct <= 20);
}

function startTimer() {
  GameState.startTime = Date.now();
  GameState.timeRemaining = GameState.timeLimit;
  clearInterval(GameState.timerInterval);

  document.getElementById("hudTimer").textContent = formatTime(
    GameState.timeRemaining,
  );
  updateTimerBar();

  GameState.timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - GameState.startTime) / 1000);
    GameState.timeRemaining = Math.max(0, GameState.timeLimit - elapsed);
    document.getElementById("hudTimer").textContent = formatTime(
      GameState.timeRemaining,
    );
    updateTimerBar();

    if (GameState.timeRemaining <= 0 && !GameState.gameOver) {
      GameState.gameOver = true;
      clearInterval(GameState.timerInterval);
      showTimeUpScreen();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(GameState.timerInterval);
}

function showTimeUpScreen() {
  GameState.timeUpScreen = true;
  stopTimer();
  SoundEngine.timeUp();

  document.getElementById("answerInput").disabled = true;
  document.getElementById("checkBtn").hidden = true;
  document.getElementById("nextBtn").hidden = true;
  document.getElementById("generateBtn").disabled = true;

  const feedback = document.getElementById("feedbackBanner");
  feedback.innerHTML = `
    <div style="font-size: 2rem; font-family: var(--font-display); color: var(--pink); margin: 10px 0;">
      ⏰ TIME'S UP!
    </div>
    <div style="font-size: 1.2rem; margin: 8px 0;">
      You answered ${GameState.correctCount + GameState.wrongCount} questions
    </div>
    <div style="font-size: 1.5rem; font-family: var(--font-heading); color: var(--sky-shadow);">
      Score: ${GameState.score}
    </div>
  `;
  feedback.className = "feedback-banner";

  const controls = document.querySelector(".game-controls");
  const timeUpActions = document.createElement("div");
  timeUpActions.id = "timeUpActions";
  timeUpActions.style.cssText = `
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 12px;
    width: 100%;
  `;
  timeUpActions.innerHTML = `
    <button class="btn btn-primary" id="timeUpTryAgain">
      <svg class="icon"><use href="#icon-refresh"/></svg> Try Again
    </button>
    <button class="btn btn-ghost" id="timeUpMenu">
      <svg class="icon"><use href="#icon-home"/></svg> Main Menu
    </button>
  `;
  controls.appendChild(timeUpActions);

  document.getElementById("timeUpTryAgain").addEventListener("click", () => {
    document.getElementById("timeUpActions").remove();
    document.getElementById("generateBtn").disabled = false;
    GameState.timeUpScreen = false;
    GameState.gameOver = false;
    startGame();
  });

  document.getElementById("timeUpMenu").addEventListener("click", () => {
    document.getElementById("timeUpActions").remove();
    document.getElementById("generateBtn").disabled = false;
    GameState.timeUpScreen = false;
    GameState.gameOver = false;
    showScreen("menu");
  });
}

function buildHint() {
  const { currentOperator, numA, numB, correctAnswer } = GameState;
  switch (currentOperator) {
    case "add":
      return `Count ${numA}... now count ${numB} more. That gives you ${correctAnswer}!`;
    case "subtract":
      return `Start at ${numA} and count back ${numB} steps. You'll land on ${correctAnswer}!`;
    case "multiply":
      return `Think of ${numA} groups of ${numB}. Add ${numB} together ${numA} times to get ${correctAnswer}!`;
    case "divide":
      return `How many groups of ${numB} make ${numA}? The answer is ${correctAnswer} groups!`;
    default:
      return "Take your time and count carefully!";
  }
}

function checkAnswer() {
  if (GameState.answered || GameState.gameOver || GameState.timeUpScreen)
    return;
  const input = document.getElementById("answerInput");
  const userValue = parseInt(input.value, 10);
  const feedback = document.getElementById("feedbackBanner");
  const answerWrap = document.getElementById("cardAnswerWrap");

  if (isNaN(userValue)) {
    input.focus();
    return;
  }

  GameState.answered = true;
  GameState.questionIndex++;
  input.disabled = true;

  const isCorrect = userValue === GameState.correctAnswer;

  if (isCorrect) {
    GameState.correctCount++;
    GameState.score += 10;
    feedback.textContent = "Correct! Great job!";
    feedback.className = "feedback-banner correct";
    answerWrap.classList.remove("glow");
    void answerWrap.offsetWidth;
    answerWrap.classList.add("glow");
    SoundEngine.correct();
    launchConfettiBurst(24);
  } else {
    GameState.wrongCount++;
    feedback.textContent = `Wrong! The answer was ${GameState.correctAnswer}. Try again!`;
    feedback.className = "feedback-banner wrong";
    answerWrap.classList.remove("shake");
    void answerWrap.offsetWidth;
    SoundEngine.wrong();
    answerWrap.classList.add("shake");
  }

  document.getElementById("hudScore").textContent = GameState.score;
  document.getElementById("hudQuestionCount").textContent =
    GameState.questionIndex;

  document.getElementById("checkBtn").hidden = true;
  document.getElementById("nextBtn").hidden = false;
  const nextBtnIcon = '<svg class="icon"><use href="#icon-skip"/></svg>';
  if (GameState.questionIndex >= GameState.totalQuestions) {
    document.getElementById("nextBtn").innerHTML = `${nextBtnIcon} See Results`;
  } else {
    document.getElementById("nextBtn").innerHTML =
      `${nextBtnIcon} Next Question`;
  }
}

function showHint() {
  const hintBox = document.getElementById("hintBox");
  hintBox.textContent = buildHint();
  hintBox.hidden = false;
}

function goToNextQuestion() {
  if (GameState.gameOver || GameState.timeUpScreen) return;
  if (GameState.questionIndex >= GameState.totalQuestions) {
    finishGame();
  } else {
    generateQuestion();
  }
}

function startGame() {
  GameState.score = 0;
  GameState.correctCount = 0;
  GameState.wrongCount = 0;
  GameState.questionIndex = 0;
  GameState.totalQuestions = 10;
  GameState.gameOver = false;
  GameState.timeUpScreen = false;

  GameState.timeLimit = TIME_LIMITS[GameState.difficulty];
  GameState.timeRemaining = GameState.timeLimit;

  document.getElementById("hudScore").textContent = "0";
  document.getElementById("hudQuestionCount").textContent = "0";
  document.getElementById("hudTotalQuestions").textContent =
    GameState.totalQuestions;
  document.getElementById("generateBtn").disabled = false;

  const diffLabels = { easy: "Easy", medium: "Medium", hard: "Hard" };
  const hudDifficultyEl = document.getElementById("hudDifficulty");
  hudDifficultyEl.dataset.level = GameState.difficulty;
  hudDifficultyEl.innerHTML = `<span class="hud-dot"></span> ${diffLabels[GameState.difficulty]}`;

  const existingActions = document.getElementById("timeUpActions");
  if (existingActions) existingActions.remove();

  showScreen("game");
  startTimer();
  generateQuestion();
}

function finishGame() {
  if (GameState.gameOver) return;
  GameState.gameOver = true;
  stopTimer();

  const elapsedSeconds = GameState.timeLimit - GameState.timeRemaining;
  const accuracy = GameState.totalQuestions
    ? Math.round((GameState.correctCount / GameState.totalQuestions) * 100)
    : 0;

  document.getElementById("resScore").textContent = GameState.score;
  document.getElementById("resCorrect").textContent = GameState.correctCount;
  document.getElementById("resWrong").textContent = GameState.wrongCount;
  document.getElementById("resAccuracy").textContent = `${accuracy}%`;
  document.getElementById("resTime").textContent = formatTime(elapsedSeconds);

  const starCount =
    accuracy >= 85 ? 3 : accuracy >= 60 ? 2 : accuracy > 0 ? 1 : 0;
  ["star1", "star2", "star3"].forEach((id, i) => {
    const el = document.getElementById(id);
    el.classList.remove("earned");
    el.textContent = "☆";
  });
  showScreen("results");

  ["star1", "star2", "star3"].forEach((id, i) => {
    if (i < starCount) {
      setTimeout(
        () => {
          const el = document.getElementById(id);
          el.textContent = "★";
          el.classList.add("earned");
        },
        250 * (i + 1),
      );
    }
  });

  SoundEngine.complete();
  if (accuracy >= 60) {
    launchConfettiBurst(120);
  }
}

/* ---------------------------------------------------------
   7. CONFETTI
--------------------------------------------------------- */
const confettiCanvas = document.getElementById("confettiCanvas");
const confettiCtx = confettiCanvas.getContext("2d");
let confettiParticles = [];
let confettiRAF = null;

function resizeConfettiCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeConfettiCanvas);
resizeConfettiCanvas();

const CONFETTI_COLORS = [
  "#FF6FA5",
  "#FFC93C",
  "#5AC8FA",
  "#3DDC97",
  "#A78BFA",
  "#FB923C",
];

function launchConfettiBurst(count) {
  for (let i = 0; i < count; i++) {
    confettiParticles.push({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * 100,
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 3,
      size: 6 + Math.random() * 6,
      color:
        CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      life: 0,
      maxLife: 140 + Math.random() * 60,
    });
  }
  if (!confettiRAF) animateConfetti();
}

function animateConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.03;
    p.rotation += p.rotSpeed;
    p.life++;
    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate((p.rotation * Math.PI) / 180);
    confettiCtx.fillStyle = p.color;
    confettiCtx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    confettiCtx.restore();
  });
  confettiParticles = confettiParticles.filter(
    (p) => p.life < p.maxLife && p.y < confettiCanvas.height + 40,
  );

  if (confettiParticles.length > 0) {
    confettiRAF = requestAnimationFrame(animateConfetti);
  } else {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiRAF = null;
  }
}

/* ---------------------------------------------------------
   8. BOOT
--------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initBackgroundDecorations();

  document.querySelectorAll("button").forEach((btn) => {
    if (btn.id === "muteBtn") return;
    btn.addEventListener("click", () => SoundEngine.click());
  });

  const muteBtn = document.getElementById("muteBtn");
  const volumeSlider = document.getElementById("volumeSlider");
  let isMuted = false;

  const beginAudioOnFirstTouch = () => {
    SoundEngine.setVolume(volumeSlider.value / 100);
    SoundEngine.startMusic();
    document.removeEventListener("click", beginAudioOnFirstTouch);
    document.removeEventListener("keydown", beginAudioOnFirstTouch);
  };
  document.addEventListener("click", beginAudioOnFirstTouch);
  document.addEventListener("keydown", beginAudioOnFirstTouch);

  muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    SoundEngine.setMuted(isMuted);
    muteBtn
      .querySelector("use")
      .setAttribute("href", isMuted ? "#icon-volume-mute" : "#icon-volume");
  });

  volumeSlider.addEventListener("input", () => {
    SoundEngine.setVolume(volumeSlider.value / 100);
  });

  document
    .getElementById("startGameBtn")
    .addEventListener("click", () => showScreen("difficulty"));
  document.getElementById("exitBtn").addEventListener("click", () => {
    document.getElementById("app").innerHTML =
      "<p style=\"font-family:'Baloo 2',cursive;font-size:1.4rem;text-align:center;\">Thanks for playing! See you next time.</p>";
  });

  const difficultyGrid = document.getElementById("difficultyGrid");
  const toOperatorBtn = document.getElementById("toOperatorBtn");
  difficultyGrid.addEventListener("click", (e) => {
    const card = e.target.closest(".choice-card");
    if (!card) return;
    difficultyGrid
      .querySelectorAll(".choice-card")
      .forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
    GameState.difficulty = card.dataset.difficulty;
    toOperatorBtn.disabled = false;
  });
  document
    .getElementById("backToMenuBtn")
    .addEventListener("click", () => showScreen("menu"));
  toOperatorBtn.addEventListener("click", () => showScreen("operator"));

  const operatorGrid = document.getElementById("operatorGrid");
  const toGameBtn = document.getElementById("toGameBtn");
  operatorGrid.addEventListener("click", (e) => {
    const card = e.target.closest(".choice-card");
    if (!card) return;
    operatorGrid
      .querySelectorAll(".choice-card")
      .forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
    GameState.operator = card.dataset.operator;
    toGameBtn.disabled = false;
  });
  document
    .getElementById("backToDifficultyBtn")
    .addEventListener("click", () => showScreen("difficulty"));
  toGameBtn.addEventListener("click", startGame);

  document.getElementById("generateBtn").addEventListener("click", () => {
    if (
      GameState.questionIndex >= GameState.totalQuestions ||
      GameState.gameOver ||
      GameState.timeUpScreen
    )
      return;
    generateQuestion();
  });
  document.getElementById("checkBtn").addEventListener("click", checkAnswer);
  document.getElementById("hintBtn").addEventListener("click", showHint);
  document
    .getElementById("nextBtn")
    .addEventListener("click", goToNextQuestion);
  document.getElementById("quitGameBtn").addEventListener("click", () => {
    stopTimer();
    GameState.gameOver = true;
    const actions = document.getElementById("timeUpActions");
    if (actions) actions.remove();
    showScreen("menu");
  });

  const answerInput = document.getElementById("answerInput");
  answerInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (!GameState.answered && !GameState.gameOver && !GameState.timeUpScreen)
        checkAnswer();
      else goToNextQuestion();
    }
  });

  document.getElementById("playAgainBtn").addEventListener("click", () => {
    GameState.gameOver = false;
    GameState.timeUpScreen = false;
    startGame();
  });
  document
    .getElementById("toMenuFromResultsBtn")
    .addEventListener("click", () => {
      GameState.gameOver = false;
      GameState.timeUpScreen = false;
      showScreen("menu");
    });

  showScreen("menu");
});
