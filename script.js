let cardData = {};
let generatedLink = "";
let mediaRecorder;
let audioChunks = [];
let recordedAudioBase64 = "";

function compressImage(file) {
  return new Promise(function (resolve) {
    if (!file) { resolve(null); return; }
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement("canvas");
        const maxW = 400;
        const scale = maxW / img.width;
        canvas.width = maxW;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.65));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

window.addEventListener("DOMContentLoaded", async function () {
  const hash = window.location.hash.substring(1);
  if (hash) {
    document.getElementById("creator-screen").classList.add("hidden");
    try {
      if (hash.startsWith("cloud_")) {
        const pasteId = hash.replace("cloud_", "");
        const res = await fetch("https://dpaste.com" + pasteId + ".txt");
        if (!res.ok) throw new Error("Card not found");
        const textData = await res.text();
        cardData = JSON.parse(textData);
      } else {
        cardData = JSON.parse(decodeURIComponent(atob(hash)));
      }
      document.getElementById("pin-screen").classList.remove("hidden");
      document.getElementById("share-box").classList.add("hidden");
    } catch (e) {
      alert("Card link expired or broken. Creating a new card...");
      document.getElementById("creator-screen").classList.remove("hidden");
    }
  }

  document.getElementById("createBtn").addEventListener("click", createCard);
  document.getElementById("copyBtn").addEventListener("click", shareAnywhere);
  document.getElementById("waBtn").addEventListener("click", shareAnywhere);
  document.getElementById("shareAgainBtn").addEventListener("click", shareAnywhere);
  document.getElementById("unlockBtn").addEventListener("click", unlockCard);
  document.getElementById("resetBtn").addEventListener("click", function () {
    window.location.href = window.location.href.split("#")[0];
  });

  const recBtn = document.getElementById("recBtn");
  if (recBtn) {
    recBtn.addEventListener("click", toggleRecording);
  }
});

async function toggleRecording() {
  const btn = document.getElementById("recBtn");
  const status = document.getElementById("recStatus");
  const preview = document.getElementById("audioPreview");

  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      audioChunks = [];

      mediaRecorder.ondataavailable = function (event) {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = function () {
        const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
        if (preview) {
          preview.src = URL.createObjectURL(audioBlob);
          preview.style.display = "block";
        }
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = function () {
          recordedAudioBase64 = reader.result;
        };
      };

      mediaRecorder.start();
      btn.innerText = "⏹️ Stop Recording";
      if (status) status.innerText = "Recording... Speak now";
    } catch (err) {
      alert("Microphone permission denied.");
    }
  } else {
    mediaRecorder.stop();
    btn.innerText = "🎤 Record Again";
    if (status) status.innerText = "✅ Voice recorded!";
  }
}

async function createCard() {
  const name = document.getElementById("friendName").value.trim();
  const pin = document.getElementById("secretPin").value.trim();

  if (!name) {
    alert("Please enter their name!");
    return;
  }
  if (pin.length < 4) {
    alert("Please enter a Secret PIN of at least 4 digits!");
    return;
  }

  const btn = document.getElementById("createBtn");
  btn.innerText = "⏳ Generating Short Shareable Link...";
  btn.disabled = true;

  const f1 = document.getElementById("img1").files[0];
  const f2 = document.getElementById("img2").files[0];
  const p1 = await compressImage(f1);
  const p2 = await compressImage(f2);

  const photosList = [];
  if (p1) photosList.push({ url: p1, cap: document.getElementById("cap1").value });
  if (p2) photosList.push({ url: p2, cap: document.getElementById("cap2").value });

  cardData = {
    name: name,
    pin: pin,
    photos: photosList,
    balloons: [
      { a: document.getElementById("b1a").value, b: document.getElementById("b1b").value },
      { a: document.getElementById("b2a").value, b: document.getElementById("b2b").value },
      { a: document.getElementById("b3a").value, b: document.getElementById("b3b").value },
      { a: document.getElementById("b4a").value, b: document.getElementById("b4b").value }
    ],
    letter: document.getElementById("letterText").value,
    signOff: document.getElementById("signOff").value,
    finalMsg: document.getElementById("finalMsg").value,
    audio: recordedAudioBase64
  };

  try {
    const formData = new URLSearchParams();
    formData.append("content", JSON.stringify(cardData));
    formData.append("syntax", "json");
    formData.append("expiry_days", "30");

    const response = await fetch("https://dpaste.com", {
      method: "POST",
      body: formData
    });

    if (!response.ok) throw new Error("Upload failed");
    const pasteUrl = (await response.text()).trim();
    const pasteId = pasteUrl.split("/").filter(Boolean).pop();

    generatedLink = window.location.href.split("#")[0] + "#cloud_" + pasteId;
  } catch (err) {
    // Fallback if offline or API blocked
    const encoded = btoa(encodeURIComponent(JSON.stringify(cardData)));
    generatedLink = window.location.href.split("#")[0] + "#" + encoded;
  }

  document.getElementById("shareLinkBox").value = generatedLink;
  btn.innerText = "🎆 CREATE 2027 SURPRISE CARD 🎆";
  btn.disabled = false;
  document.getElementById("creator-screen").classList.add("hidden");
  document.getElementById("pin-screen").classList.remove("hidden");
}

async function shareAnywhere() {
  const linkToShare = generatedLink || document.getElementById("shareLinkBox").value;
  const msg = "🎆 I made a special New Year 2027 Surprise Card for " + cardData.name + "! Open it here (Secret PIN 🔒):";

  if (navigator.share) {
    try {
      await navigator.share({
        title: "Happy New Year 2027 🎆",
        text: msg,
        url: linkToShare
      });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }

  window.open("https://whatsapp.com" + encodeURIComponent(msg + "\n" + linkToShare), "_blank");
}

function unlockCard() {
  const entered = document.getElementById("enterPin").value.trim();
  if (entered !== cardData.pin) {
    document.getElementById("pin-error").innerText = "❌ Wrong PIN! Please try again.";
    return;
  }

  document.getElementById("pin-screen").classList.add("hidden");
  document.getElementById("surprise-screen").classList.remove("hidden");
  launchConfetti();

  document.getElementById("displayTitle").innerText = "Happy New Year 2027, " + cardData.name + "! 🎆";
  document.getElementById("displayLetter").innerText = cardData.letter;
  document.getElementById("displaySign").innerText = cardData.signOff;
  document.getElementById("displayFinal").innerText = cardData.finalMsg;

  const bArea = document.getElementById("balloons-area");
  bArea.innerHTML = "";
  cardData.balloons.forEach(function (b, i) {
    const div = document.createElement("div");
    div.className = "balloon";
    div.innerHTML = "⭐ Tap Star #" + (i + 1);
    div.addEventListener("click", function () {
      div.classList.add("popped");
      div.innerHTML = "<span>" + b.a + " <span class='gold'>" + b.b + "</span></span>";
    });
    bArea.appendChild(div);
  });

  const pArea = document.getElementById("photos-area");
  pArea.innerHTML = "";
  (cardData.photos || []).forEach(function (item) {
    const card = document.createElement("div");
    card.className = "photo-card";
    card.innerHTML = "<img src='" + item.url + "'><p>" + item.cap + "</p>";
    pArea.appendChild(card);
  });

  if (cardData.audio) {
    document.getElementById("audio-area").classList.remove("hidden");
    document.getElementById("player").src = cardData.audio;
  }
}

function launchConfetti() {
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const pieces = [];
  const colors = ["#fbbf24", "#38bdf8", "#ffffff", "#a855f7", "#f43f5e"];

  for (let i = 0; i < 120; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 8 + 4,
      h: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: Math.random() * 3 + 2
    });
  }

  function update() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(function (p) {
      p.y += p.speed;
      if (p.y > canvas.height) p.y = -10;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
    });
    requestAnimationFrame(update);
  }
  update();
}
