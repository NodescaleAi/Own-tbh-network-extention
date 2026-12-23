const list = document.querySelector("#domains");
const count = document.querySelector("#count");
const status = document.querySelector("#status");
const form = document.querySelector("#register-form");
const submit = document.querySelector("#submit");
const resolveForm = document.querySelector("#resolve-form");
const resolveStatus = document.querySelector("#resolve-status");

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "var(--danger)" : "var(--accent)";
}

resolveForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#open-name");
  const name = input.value.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.tbh$/.test(name)) {
    resolveStatus.textContent = "Enter a valid name such as example.tbh.";
    return;
  }
  resolveStatus.textContent = "Opening through TBH Gateway…";
  window.location.assign(`/go/${encodeURIComponent(name)}`);
});

async function loadDomains() {
  list.textContent = "Loading registry…";
  try {
    const response = await fetch("/api/v1/domains");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load registry.");
    count.textContent = `${data.domains.length} registered name(s)`;
    list.replaceChildren();
    if (data.domains.length === 0) {
      list.className = "empty";
      list.textContent = "No names registered yet.";
      return;
    }
    list.className = "";
    for (const domain of data.domains) {
      const item = document.createElement("div");
      item.className = "domain";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = domain.name;
      const target = document.createElement("a");
      target.href = domain.target;
      target.target = "_blank";
      target.rel = "noopener noreferrer";
      target.textContent = domain.target;
      const gateway = document.createElement("a");
      gateway.href = `/go/${encodeURIComponent(domain.name)}`;
      gateway.textContent = "Open via TBH Gateway";
      gateway.style.display = "block";
      gateway.style.marginTop = "5px";
      info.append(name, target, gateway);
      item.append(info);
      list.append(item);
    }
  } catch (error) {
    list.className = "empty";
    list.textContent = error.message;
    count.textContent = "Registry unavailable";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submit.disabled = true;
  setStatus("Registering…");
  try {
    const name = document.querySelector("#name").value.trim().toLowerCase();
    const target = document.querySelector("#target").value.trim();
    const token = document.querySelector("#token").value;
    const response = await fetch("/api/v1/domains", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ name, target })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Registration failed.");
    form.reset();
    setStatus(`${data.name} registered successfully.`);
    await loadDomains();
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    submit.disabled = false;
  }
});

document.querySelector("#refresh").addEventListener("click", loadDomains);
loadDomains();

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" })
      .catch((error) => console.warn("TBH offline shell registration failed:", error));
  });
}
