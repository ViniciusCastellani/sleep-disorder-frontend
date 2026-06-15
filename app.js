// ===========================
// CONFIGURATION
// ===========================
const API_URL = window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
  ? "http://127.0.0.1:5000"
  : "https://sleep-disorder-prediction-api-lg5n.onrender.com";

// ===========================
// DOM REFERENCES
// ===========================
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const messages = document.getElementById("messages");
const chatContainer = document.getElementById("chatContainer");
const emptyState = document.getElementById("emptyState");
const newChatBtn = document.getElementById("newChatBtn");
const historyList = document.getElementById("historyList");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebar = document.getElementById("sidebar");

// ===========================
// STATE
// ===========================
let sessionHistory = [];
let isLoading = false;
let accumulatedFields = {}; // stores partial fields across messages

// ===========================
// REFERENCE PANEL
// ===========================
const refToggle = document.getElementById("refToggle");
const refPanel = document.getElementById("refPanel");
const refClose = document.getElementById("refClose");

refToggle.addEventListener("click", () => refPanel.classList.toggle("open"));
refClose.addEventListener("click", () => refPanel.classList.remove("open"));

// ===========================
// AUTO-RESIZE TEXTAREA
// ===========================
userInput.addEventListener("input", () => {
  userInput.style.height = "auto";
  userInput.style.height = Math.min(userInput.scrollHeight, 200) + "px";
  sendBtn.disabled = userInput.value.trim() === "" || isLoading;
});

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!sendBtn.disabled) sendMessage();
  }
});

// ===========================
// SEND
// ===========================
sendBtn.addEventListener("click", sendMessage);

async function sendMessage() {
  const text = userInput.value.trim();
  if (!text || isLoading) return;

  showChat();
  appendUserMessage(text);

  userInput.value = "";
  userInput.style.height = "auto";
  sendBtn.disabled = true;
  isLoading = true;

  const typingId = appendTyping();

  // Build text that includes accumulated context if any
  let requestText = text;
  if (Object.keys(accumulatedFields).length > 0) {
    const context = Object.entries(accumulatedFields)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    requestText = `[Dados já coletados: ${context}] Nova informação: ${text}`;
  }

  try {
    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: requestText }),
    });

    removeTyping(typingId);

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      appendErrorMessage(err.message || `Erro HTTP ${response.status}`);
    } else {
      const data = await response.json();
      appendAIMessage(data);
    }
  } catch (err) {
    removeTyping(typingId);
    appendErrorMessage(
      "Não foi possível conectar à API. Certifique-se de que o servidor Flask está rodando em " + API_URL
    );
  } finally {
    isLoading = false;
    sendBtn.disabled = userInput.value.trim() === "";
    scrollToBottom();
  }
}

// ===========================
// SHOW / HIDE CHAT
// ===========================
function showChat() {
  emptyState.style.display = "none";
  chatContainer.style.display = "flex";
}

// ===========================
// APPEND USER MESSAGE
// ===========================
function appendUserMessage(text) {
  const el = document.createElement("div");
  el.className = "message user";
  el.innerHTML = `
    <div class="avatar user-av">EU</div>
    <div class="bubble">${escapeHtml(text)}</div>
  `;
  messages.appendChild(el);
  scrollToBottom();
}

// ===========================
// TYPING INDICATOR
// ===========================
function appendTyping() {
  const id = "typing-" + Date.now();
  const el = document.createElement("div");
  el.className = "message ai";
  el.id = id;
  el.innerHTML = `
    <div class="avatar ai">◐</div>
    <div class="bubble">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  messages.appendChild(el);
  scrollToBottom();
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ===========================
// APPEND AI MESSAGE
// ===========================
function appendAIMessage(data) {
  const el = document.createElement("div");
  el.className = "message ai";

  let bubbleContent = "";

  if (data.status === "success") {
    accumulatedFields = {}; // reset on success
    bubbleContent = buildSuccessMessage(data);
  } else if (data.status === "incomplete") {
    // Merge newly extracted fields into accumulated
    const newFields = data.extracted || {};
    accumulatedFields = { ...accumulatedFields, ...newFields };
    bubbleContent = buildIncompleteMessage(data);
  } else {
    bubbleContent = `<p>Resposta inesperada da API.</p>`;
  }

  el.innerHTML = `
    <div class="avatar ai">◐</div>
    <div class="bubble">${bubbleContent}</div>
  `;
  messages.appendChild(el);

  // Animate confidence bar after render
  requestAnimationFrame(() => {
    const fill = el.querySelector(".bar-fill");
    if (fill) {
      const prob = parseFloat(fill.dataset.prob);
      fill.style.width = (prob * 100).toFixed(1) + "%";
    }
  });

  // Add to sidebar history
  addToHistory(data);
  scrollToBottom();
}

// ===========================
// BUILD SUCCESS HTML
// ===========================
function buildSuccessMessage(data) {
  const pred = data.prediction;
  const className = pred.class_name.toLowerCase().replace(" ", "-");
  const colorClass = className === "none" ? "none" : className === "insomnia" ? "insomnia" : "apnea";

  const icons = { none: "✓", insomnia: "⚠", apnea: "⚡" };
  const icon = icons[colorClass] || "◉";

  const diagnosisLabel = {
    none: "Sem Distúrbio",
    insomnia: "Insônia",
    apnea: "Apneia do Sono"
  }[colorClass] || pred.class_name;

  const modelLabel = pred.model_used === "decision_tree" ? "Árvore de Decisão" : "Rede Neural";
  const prob = pred.probability;

  // Build fields HTML
  const fields = data.extracted_fields || {};
  const fieldLabels = {
    gender: "Gênero", age: "Idade", occupation: "Ocupação",
    sleep_duration: "Duração do Sono", quality_of_sleep: "Qualidade do Sono",
    physical_activity_level: "Atividade Física (min)", stress_level: "Nível de Estresse",
    bmi_category: "IMC", heart_rate: "Freq. Cardíaca (bpm)", daily_steps: "Passos Diários",
    systolic: "Sistólica", diastolic: "Diastólica"
  };

  let fieldsHtml = '<div class="fields-grid">';
  for (const [key, label] of Object.entries(fieldLabels)) {
    if (fields[key] !== undefined) {
      fieldsHtml += `
        <div class="field-item">
          <span class="field-key">${label}</span>
          <span class="field-val">${fields[key]}</span>
        </div>`;
    }
  }
  fieldsHtml += "</div>";

  return `
    <p style="color: var(--text-dim); font-size: 13px; margin-bottom: 4px;">Análise concluída. Aqui está o diagnóstico:</p>
    <div class="result-card">
      <div class="result-header ${colorClass}">
        <span class="result-icon">${icon}</span>
        <span>Diagnóstico</span>
      </div>
      <div class="result-body">
        <div class="result-diagnosis ${colorClass}">${diagnosisLabel}</div>
        <div class="confidence-bar">
          <div class="confidence-label">
            <span>Confiança do modelo</span>
            <span>${(prob * 100).toFixed(1)}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill ${colorClass}" data-prob="${prob}" style="width: 0%"></div>
          </div>
        </div>
        <div class="result-meta">
          <span class="meta-tag">Modelo: ${modelLabel}</span>
          <span class="meta-tag">ID: ${pred.class_id}</span>
        </div>
        ${fieldsHtml}
      </div>
    </div>
  `;
}

// ===========================
// BUILD INCOMPLETE HTML
// ===========================
function buildIncompleteMessage(data) {
  const missing = data.missing_fields || [];
  const extracted = data.extracted || {};
  const totalFields = 11; // total expected fields
  const collectedCount = Object.keys(accumulatedFields).length;
  const progressPct = Math.round((collectedCount / totalFields) * 100);

  let extractedHtml = "";
  if (Object.keys(accumulatedFields).length > 0) {
    extractedHtml = `
      <p style="font-size: 13px; color: var(--text-dim); margin-top: 8px;">Dados coletados até agora:</p>
      <div class="fields-grid">
        ${Object.entries(accumulatedFields).map(([k, v]) =>
      `<div class="field-item">
            <span class="field-key">${k}</span>
            <span class="field-val">${v}</span>
          </div>`
    ).join("")}
      </div>
    `;
  }

  return `
    <div class="progress-banner">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
      <span>Progresso: <span class="progress-count">${collectedCount}/${totalFields} campos</span> coletados (${progressPct}%)</span>
    </div>
    <p>Ainda faltam alguns dados. Continue fornecendo as informações abaixo:</p>
    <div class="result-card" style="margin-top: 12px;">
      <div class="result-header incomplete">
        <span class="result-icon">○</span>
        <span>Campos Ausentes (${missing.length})</span>
      </div>
      <div class="result-body">
        <div class="missing-list">
          ${missing.map(f => `<span class="missing-tag">${f}</span>`).join("")}
        </div>
        ${extractedHtml}
      </div>
    </div>
    <p style="margin-top: 12px; font-size: 13px; color: var(--text-dim);">
      💡 Dica: use o botão <strong>Guia</strong> no canto superior direito para ver exemplos de como fornecer cada campo.
    </p>
  `;
}

// ===========================
// ERROR MESSAGE
// ===========================
function appendErrorMessage(msg) {
  const el = document.createElement("div");
  el.className = "message ai";
  el.innerHTML = `
    <div class="avatar ai">◐</div>
    <div class="bubble">
      <div class="error-bubble">⚠ ${escapeHtml(msg)}</div>
    </div>
  `;
  messages.appendChild(el);
  scrollToBottom();
}

// ===========================
// SIDEBAR HISTORY
// ===========================
function addToHistory(data) {
  // Remove "empty" placeholder if present
  const existing = historyList.querySelector(".history-item");
  if (existing && existing.querySelector("span:last-child")?.textContent === "Nova Consulta") {
    existing.remove();
  }

  const label = data.status === "success"
    ? `Predição: ${data.prediction.class_name}`
    : "Dados incompletos";

  const item = document.createElement("div");
  item.className = "history-item active";
  item.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
    <span>${label}</span>
  `;

  // Remove active from all
  historyList.querySelectorAll(".history-item").forEach(i => i.classList.remove("active"));

  historyList.insertBefore(item, historyList.firstChild);
}

// ===========================
// NEW CHAT
// ===========================
newChatBtn.addEventListener("click", () => {
  messages.innerHTML = "";
  chatContainer.style.display = "none";
  emptyState.style.display = "flex";
  accumulatedFields = {}; // reset session memory

  const newItem = document.createElement("div");
  newItem.className = "history-item active";
  newItem.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
    <span>Nova Consulta</span>
  `;
  historyList.querySelectorAll(".history-item").forEach(i => i.classList.remove("active"));
  historyList.prepend(newItem);
});

// ===========================
// SUGGESTION CARDS
// ===========================
document.querySelectorAll(".suggestion-card").forEach((card) => {
  card.addEventListener("click", () => {
    const text = card.dataset.text;
    userInput.value = text;
    userInput.style.height = "auto";
    userInput.style.height = Math.min(userInput.scrollHeight, 200) + "px";
    sendBtn.disabled = false;
    sendMessage();
  });
});

// ===========================
// SIDEBAR TOGGLE (MOBILE)
// ===========================
sidebarToggle.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

// ===========================
// UTILS
// ===========================
function scrollToBottom() {
  setTimeout(() => {
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }, 50);
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}