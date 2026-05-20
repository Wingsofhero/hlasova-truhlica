const recordButton = document.getElementById("recordButton");
const recordLabel = document.getElementById("recordLabel");
const statusEl = document.getElementById("status");
const consentEl = document.getElementById("consent");
const resultCard = document.getElementById("resultCard");
const transcriptPreview = document.getElementById("transcriptPreview");
const celebration = document.getElementById("celebration");
const loginCard = document.getElementById("loginCard");
const googleLoginButton = document.getElementById("googleLoginButton");
const nameInput = document.getElementById("nameInput");
const emailInput = document.getElementById("emailInput");
const saveProfileButton = document.getElementById("saveProfileButton");
const userPill = document.getElementById("userPill");
const userName = document.getElementById("userName");
const logoutButton = document.getElementById("logoutButton");

let recorder;
let chunks = [];
let startedAt = 0;
let transcript = "";
let recognition;

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function setStatus(text) {
  statusEl.textContent = text;
}

function getProfile() {
  try {
    return JSON.parse(localStorage.getItem("voiceChestProfile") || "null");
  } catch {
    return null;
  }
}

function saveProfile(profile) {
  localStorage.setItem("voiceChestProfile", JSON.stringify(profile));
  localStorage.setItem("voiceChestUser", profile.name || profile.email || "anonym");
  renderProfile();
}

function renderProfile() {
  const profile = getProfile();
  const isLoggedIn = Boolean(profile?.email || profile?.name);
  loginCard.hidden = isLoggedIn;
  userPill.hidden = !isLoggedIn;
  recordButton.disabled = !isLoggedIn;

  if (isLoggedIn) {
    userName.textContent = profile.name || profile.email;
    setStatus("Stlač tlačidlo a povedz, čo si dnes robil.");
  } else {
    setStatus("Najprv sa prihlás, potom môžeš nahrať vklad.");
  }
}

function playSuccessSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0, ctx.currentTime + index * .12);
    gain.gain.linearRampToValueAtTime(.12, ctx.currentTime + index * .12 + .02);
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + index * .12 + .28);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + index * .12);
    osc.stop(ctx.currentTime + index * .12 + .32);
  });
}

function speakSuccess() {
  if (!("speechSynthesis" in window)) return;
  const msg = new SpeechSynthesisUtterance("Tvoje vklady boli zaznamenané a večer sa ti zobrazia celé.");
  msg.lang = "sk-SK";
  msg.rate = .95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(msg);
}

function startSpeechRecognition() {
  transcript = "";
  if (!SpeechRecognition) return;
  recognition = new SpeechRecognition();
  recognition.lang = "sk-SK";
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.onresult = event => {
    transcript = Array.from(event.results)
      .map(result => result[0].transcript)
      .join(" ")
      .trim();
  };
  recognition.start();
}

async function blobToDataUrl(blob) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

async function submitDeposit(blob) {
  const audioBase64 = await blobToDataUrl(blob);
  const profile = getProfile() || {};
  const payload = {
    transcript,
    audioBase64,
    durationSeconds: Math.round((Date.now() - startedAt) / 1000),
    userLabel: profile.name || profile.email || "anonym",
    user: {
      name: profile.name || "",
      email: profile.email || "",
      provider: profile.provider || "test",
      subject: profile.subject || ""
    }
  };

  const response = await fetch("/api/deposits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) throw new Error("Nepodarilo sa odoslať vklad.");
  return response.json();
}

function celebrate() {
  resultCard.hidden = false;
  transcriptPreview.textContent = transcript
    ? `Zachytený text: ${transcript}`
    : "Zvuk je uložený. Automatický prepis v tomto zariadení nebol dostupný.";
  celebration.hidden = false;
  celebration.querySelectorAll(".spark").forEach(spark => {
    spark.style.animation = "none";
    void spark.offsetHeight;
    spark.style.animation = "";
  });
  setTimeout(() => { celebration.hidden = true; }, 1000);
  playSuccessSound();
  speakSuccess();
}

async function startRecording() {
  if (!getProfile()) {
    setStatus("Najprv sa prihlás.");
    return;
  }

  if (!consentEl.checked) {
    setStatus("Najprv potvrď súhlas so spracovaním hlasu.");
    return;
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  chunks = [];
  startedAt = Date.now();
  recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
  recorder.ondataavailable = event => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  recorder.onstop = async () => {
    stream.getTracks().forEach(track => track.stop());
    recognition?.stop();
    recordButton.disabled = true;
    setStatus("Ukladám tvoj vklad...");
    try {
      const blob = new Blob(chunks, { type: "audio/webm" });
      await submitDeposit(blob);
      setStatus("Hotovo. Ďakujeme za dnešný vklad.");
      celebrate();
    } catch (error) {
      setStatus(error.message);
    } finally {
      recordButton.disabled = false;
      recordButton.classList.remove("recording");
      recordLabel.textContent = "Nahrať ďalší vklad";
    }
  };
  startSpeechRecognition();
  recorder.start();
  recordButton.classList.add("recording");
  recordLabel.textContent = "Zastaviť";
  setStatus("Nahrávam. Povedz, čo si dnes robil.");
}

function stopRecording() {
  if (recorder?.state === "recording") recorder.stop();
}

recordButton.addEventListener("click", async () => {
  try {
    if (recorder?.state === "recording") {
      stopRecording();
      return;
    }
    await startRecording();
  } catch (error) {
    setStatus("Mikrofón sa nepodarilo spustiť. Skontroluj povolenia.");
  }
});

saveProfileButton.addEventListener("click", () => {
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  if (!name || !email) {
    setStatus("Vyplň meno aj e-mail.");
    return;
  }
  saveProfile({
    name,
    email,
    provider: "test",
    subject: email.toLowerCase()
  });
});

googleLoginButton.addEventListener("click", () => {
  setStatus("Google prihlásenie napojíme cez OAuth Client ID. Zatiaľ použi test profil.");
  emailInput.focus();
});

logoutButton.addEventListener("click", () => {
  localStorage.removeItem("voiceChestProfile");
  localStorage.removeItem("voiceChestUser");
  renderProfile();
});

renderProfile();
