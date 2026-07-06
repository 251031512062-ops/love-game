const screens = {
  welcome: document.getElementById("welcomeScreen"),
  catch: document.getElementById("catchScreen"),
  quiz: document.getElementById("quizScreen"),
  find: document.getElementById("findScreen"),
  reward: document.getElementById("rewardScreen"),
  final: document.getElementById("finalScreen")
};

// Sửa câu hỏi, đáp án và đáp án đúng ở đây.
const questions = [
  {
    question: "Tớ có đẹp trai khum?",
    answers: ["Có chứ", "Rất đẹp trai", "Đẹp trai nhất", "Cả ba đều đúng"],
    correct: 3,
    praise: "Biết nhìn người ghê á ❤️"
  },
  {
    question: "Em có iu tớ nhìu khum?",
    answers: ["Có", "Có nhìu", "Có nhìu nhìu", "Có siêu nhìu"],
    correct: 3,
    praise: "Tớ nghe xong tim bay luôn!"
  },
  {
    question: "Em có hạnh phúc khi ở bên tớ không?",
    answers: ["Có", "Có chứ", "Có rất nhìu", "Có, vì ở bên tớ vui mà"],
    correct: 3,
    praise: "Vậy là tớ hạnh phúc gấp đôi."
  },
  {
    question: "Nếu tớ bín thành con lợn thì em có iu tớ khum?",
    answers: ["Có", "Vẫn iu", "Iu cả lúc ụt ịt", "Iu luôn chứ sao"],
    correct: 3,
    praise: "Ụt ịt nhưng vẫn được iu, quá đã!"
  },
  {
    question: "Em có vui khi có tui bên cạnh khum?",
    answers: ["Vui", "Rất vui", "Vui cực kỳ", "Vui vì có tui mỗi ngày"],
    correct: 3,
    praise: "Tui cũng vui vì có em bên cạnh."
  }
];

const hiddenHeartPositions = [
  [12, 20], [28, 34], [44, 18], [62, 28], [78, 16],
  [18, 66], [36, 78], [57, 62], [72, 72], [86, 52]
];

let catchScore = 0;
let catchTime = 30;
let catchTimer = null;
let heartSpawner = null;
let currentQuestion = 0;
let foundHearts = 0;
let audioContext = null;
let musicInterval = null;
let fireworksFrame = null;

const loader = document.getElementById("loader");
const particleField = document.getElementById("particleField");
const toast = document.getElementById("toast");

window.addEventListener("load", () => {
  createAmbient();
  setTimeout(() => loader.classList.add("hide"), 900);
});

document.getElementById("startBtn").addEventListener("click", () => {
  showScreen("catch");
  startCatchGame();
});

document.getElementById("giftBox").addEventListener("click", openGift);
document.getElementById("giftBox").addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") openGift();
});
document.getElementById("musicBtn").addEventListener("click", toggleMusic);
document.getElementById("claimBtn").addEventListener("click", startFinalReward);

function showScreen(name) {
  Object.values(screens).forEach((screen) => screen.classList.remove("active"));
  screens[name].classList.add("active");
}

function createAmbient() {
  for (let i = 0; i < 42; i++) {
    const item = document.createElement("span");
    const isHeart = i % 4 === 0;
    item.className = isHeart ? "ambient-heart" : "particle";
    item.textContent = isHeart ? "❤" : "";
    item.style.left = `${Math.random() * 100}%`;
    item.style.animationDuration = `${8 + Math.random() * 10}s`;
    item.style.animationDelay = `${Math.random() * -12}s`;
    item.style.opacity = `${0.35 + Math.random() * 0.65}`;
    particleField.appendChild(item);
  }
}

function startCatchGame() {
  const stage = document.getElementById("catchStage");
  const basket = document.getElementById("basket");
  catchScore = 0;
  catchTime = 30;
  document.getElementById("catchScore").textContent = catchScore;
  document.getElementById("catchTime").textContent = catchTime;
  stage.querySelectorAll(".falling-heart").forEach((heart) => heart.remove());

  const moveBasket = (clientX) => {
    const rect = stage.getBoundingClientRect();
    const x = Math.max(58, Math.min(rect.width - 58, clientX - rect.left));
    basket.style.left = `${x}px`;
  };

  stage.onmousemove = (event) => moveBasket(event.clientX);
  stage.ontouchmove = (event) => {
    event.preventDefault();
    moveBasket(event.touches[0].clientX);
  };

  heartSpawner = setInterval(spawnCatchHeart, 520);
  catchTimer = setInterval(() => {
    catchTime--;
    document.getElementById("catchTime").textContent = catchTime;
    if (catchTime <= 0) {
      if (catchScore >= 20) winCatchGame();
      else restartCatchGame();
    }
  }, 1000);
}

function spawnCatchHeart() {
  const stage = document.getElementById("catchStage");
  const heart = document.createElement("div");
  heart.className = "falling-heart";
  heart.textContent = "❤";
  heart.style.left = `${Math.random() * 88 + 4}%`;
  heart.style.animationDuration = `${2.6 + Math.random() * 1.4}s`;
  stage.appendChild(heart);

  const checker = setInterval(() => {
    const basketRect = document.getElementById("basket").getBoundingClientRect();
    const heartRect = heart.getBoundingClientRect();
    const caught =
      heartRect.bottom > basketRect.top &&
      heartRect.left < basketRect.right &&
      heartRect.right > basketRect.left;

    if (caught) {
      clearInterval(checker);
      heart.remove();
      catchScore++;
      document.getElementById("catchScore").textContent = catchScore;
      burstHearts(heartRect.left, heartRect.top);
      if (catchScore >= 20) winCatchGame();
    }
  }, 40);

  heart.addEventListener("animationend", () => {
    clearInterval(checker);
    heart.remove();
  });
}

function winCatchGame() {
  clearInterval(catchTimer);
  clearInterval(heartSpawner);
  confetti();
  notify("Xuất sắc! Qua màn tiếp theo nha.");
  setTimeout(() => {
    showScreen("quiz");
    currentQuestion = 0;
    renderQuestion();
  }, 1200);
}

function restartCatchGame() {
  clearInterval(catchTimer);
  clearInterval(heartSpawner);
  notify("Thiếu một chút nữa thôi, mình chơi lại màn này nha.");
  setTimeout(startCatchGame, 900);
}

function renderQuestion() {
  const data = questions[currentQuestion];
  document.getElementById("quizCounter").textContent = `Câu ${currentQuestion + 1}/${questions.length}`;
  document.getElementById("quizProgress").style.width = `${(currentQuestion / questions.length) * 100}%`;
  document.getElementById("questionText").textContent = data.question;
  document.getElementById("quizFeedback").textContent = "";

  const answers = document.getElementById("answers");
  answers.innerHTML = "";
  data.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.className = "answer";
    button.textContent = answer;
    button.addEventListener("click", () => checkAnswer(button, index));
    answers.appendChild(button);
  });
}

function checkAnswer(button, index) {
  const data = questions[currentQuestion];
  if (index !== data.correct) {
    button.classList.add("wrong");
    document.getElementById("quizFeedback").textContent = "Sai xíu thôi, em thử lại nha.";
    setTimeout(() => button.classList.remove("wrong"), 350);
    return;
  }

  button.classList.add("correct");
  document.getElementById("quizFeedback").textContent = data.praise;
  burstHearts(window.innerWidth / 2, window.innerHeight / 2);

  setTimeout(() => {
    currentQuestion++;
    if (currentQuestion >= questions.length) {
      document.getElementById("quizProgress").style.width = "100%";
      confetti();
      showScreen("find");
      startFindGame();
    } else {
      renderQuestion();
    }
  }, 850);
}

function startFindGame() {
  const scene = document.getElementById("romanceScene");
  scene.querySelectorAll(".hidden-heart").forEach((heart) => heart.remove());
  foundHearts = 0;
  document.getElementById("foundCount").textContent = foundHearts;

  hiddenHeartPositions.forEach(([left, top], index) => {
    const button = document.createElement("button");
    button.className = "hidden-heart";
    button.textContent = "❤";
    button.style.left = `${left}%`;
    button.style.top = `${top}%`;
    button.style.fontSize = `${18 + (index % 3) * 4}px`;
    button.setAttribute("aria-label", "Trái tim bí mật");
    button.addEventListener("click", () => {
      if (button.classList.contains("found")) return;
      button.classList.add("found");
      foundHearts++;
      document.getElementById("foundCount").textContent = foundHearts;
      burstHearts(button.getBoundingClientRect().left, button.getBoundingClientRect().top);
      if (foundHearts === 10) {
        confetti();
        notify("Tìm đủ trái tim rồi!");
        setTimeout(() => showScreen("reward"), 1100);
      }
    });
    scene.appendChild(button);
  });
}

function openGift() {
  const gift = document.getElementById("giftBox");
  gift.classList.add("open");
  setTimeout(() => {
    document.getElementById("rewardContent").classList.add("show");
    confetti();
  }, 450);
}

function toggleMusic() {
  const button = document.getElementById("musicBtn");
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
    button.textContent = "Bật nhạc nền";
    return;
  }

  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  playMelody();
  musicInterval = setInterval(playMelody, 4200);
  button.textContent = "Tắt nhạc nền";
}

function playMelody() {
  const melody = [659.25, 739.99, 783.99, 987.77, 880, 783.99, 739.99, 659.25, 587.33, 659.25, 783.99, 880];
  const chords = [
    [261.63, 329.63, 392],
    [349.23, 440, 523.25],
    [392, 493.88, 587.33],
    [329.63, 392, 493.88]
  ];

  chords.forEach((chord, chordIndex) => {
    chord.forEach((frequency) => playTone(frequency, chordIndex * 0.9, 1.05, "triangle", 0.018));
  });

  melody.forEach((frequency, index) => {
    playTone(frequency, index * 0.28, 0.26, "sine", 0.06);
  });
}

function playTone(frequency, delay, duration, type, volume) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function startFinalReward() {
  showScreen("final");
  fullFireworks();
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}

function burstHearts(x, y) {
  for (let i = 0; i < 12; i++) {
    const heart = document.createElement("span");
    heart.className = "burst-heart";
    heart.textContent = "❤";
    heart.style.left = `${x}px`;
    heart.style.top = `${y}px`;
    heart.style.setProperty("--x", `${Math.cos(i) * (70 + Math.random() * 60)}px`);
    heart.style.setProperty("--y", `${Math.sin(i) * (70 + Math.random() * 60)}px`);
    document.body.appendChild(heart);
    setTimeout(() => heart.remove(), 900);
  }
}

function confetti() {
  const colors = ["#ff5fa2", "#ffd36b", "#ffffff", "#ff9fc9"];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.top = `${-10 - Math.random() * 30}px`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = `${Math.random() * 0.45}s`;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 2200);
  }
}

function fullFireworks() {
  const canvas = document.getElementById("fireworksCanvas");
  const ctx = canvas.getContext("2d");
  const particles = [];

  const resize = () => {
    canvas.width = window.innerWidth * window.devicePixelRatio;
    canvas.height = window.innerHeight * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  };

  resize();
  window.addEventListener("resize", resize);

  const launch = () => {
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight * 0.55 + 60;
    for (let i = 0; i < 52; i++) {
      const angle = (Math.PI * 2 * i) / 52;
      const speed = 2 + Math.random() * 4;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 70,
        color: ["#ffffff", "#ff5fa2", "#ffd36b", "#ffbad4"][i % 4]
      });
    }
  };

  const animate = () => {
    ctx.fillStyle = "rgba(255, 143, 189, 0.12)";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    particles.forEach((p, index) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.025;
      p.life--;
      ctx.globalAlpha = Math.max(p.life / 70, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      if (p.life <= 0) particles.splice(index, 1);
    });

    ctx.globalAlpha = 1;
    fireworksFrame = requestAnimationFrame(animate);
  };

  if (fireworksFrame) cancelAnimationFrame(fireworksFrame);
  setInterval(launch, 520);
  launch();
  launch();
  animate();
}
