const list = document.getElementById("adminList");

function render(records) {
  if (!records.length) {
    list.innerHTML = `<article class="deposit"><p>Zatiaľ tu nie sú žiadne vklady.</p></article>`;
    return;
  }

  list.innerHTML = records.map(record => {
    const date = new Date(record.createdAt);
    const user = record.user || {};
    const userName = user.name || record.userLabel || "anonym";
    const userEmail = user.email || "bez e-mailu";
    const audio = record.audioFile
      ? `<audio controls src="/data/${record.audioFile}"></audio>`
      : "";
    return `
      <article class="deposit">
        <time datetime="${record.createdAt}">${date.toLocaleString("sk-SK")}</time>
        <div class="deposit-user">
          <strong>${escapeHtml(userName)}</strong>
          <span>${escapeHtml(userEmail)}</span>
        </div>
        <p>${escapeHtml(record.transcript || "Bez automatického prepisu.")}</p>
        ${audio}
      </article>
    `;
  }).join("");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function loadDeposits() {
  try {
    const response = await fetch("/api/deposits");
    const data = await response.json();
    render(data.records || []);
  } catch {
    list.innerHTML = `<article class="deposit"><p>Admin dáta sa nepodarilo načítať.</p></article>`;
  }
}

loadDeposits();
setInterval(loadDeposits, 15000);
