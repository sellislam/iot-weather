// Relative paths only (no localhost) so it also works once deployed
const api = "/api/readings";
const $ = (id) => document.getElementById(id);

function fmt(date) {
  return new Date(date).toLocaleString("en-GB");
}

function showMessage(text, isError = false) {
  const m = $("message");
  m.textContent = text;
  m.className = "message" + (isError ? " error" : "");
}

async function loadCurrent() {
  const res = await fetch(`${api}/current`);
  if (!res.ok) {
    $("temp").textContent = "--";
    $("hum").textContent = "--";
    $("time").textContent = "No reading yet.";
    return;
  }
  const r = await res.json();
  $("temp").textContent = r.temperature;
  $("hum").textContent = r.humidity;
  $("time").textContent = "Last update: " + fmt(r.timestamp);
}

function fillTable(bodyId, readings, withDelete) {
  const body = $(bodyId);
  body.innerHTML = "";
  if (readings.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = withDelete ? 4 : 3;
    td.className = "empty";
    td.textContent = "No readings.";
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  readings.forEach((r) => {
    const tr = document.createElement("tr");
    [fmt(r.timestamp), r.temperature, r.humidity].forEach((v) => {
      const td = document.createElement("td");
      td.textContent = v;
      tr.appendChild(td);
    });
    if (withDelete) {
      const td = document.createElement("td");
      const b = document.createElement("button");
      b.className = "del";
      b.textContent = "Delete";
      b.addEventListener("click", () => deleteReading(r._id));
      td.appendChild(b);
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
}

async function loadLast24() {
  const res = await fetch(`${api}/last24`);
  fillTable("last24Body", await res.json(), false);
}

async function loadAll() {
  const res = await fetch(api);
  fillTable("allBody", await res.json(), true);
}

async function refreshAll() {
  await Promise.all([loadCurrent(), loadLast24(), loadAll()]);
}

async function fetchNow() {
  const btn = $("fetchBtn");
  btn.disabled = true;
  showMessage("Fetching...");
  try {
    const res = await fetch(`${api}/fetch-now`, { method: "POST" });
    if (!res.ok) throw new Error((await res.json()).error || "Error");
    showMessage("New reading stored.");
    await refreshAll();
  } catch (err) {
    showMessage(err.message, true);
  } finally {
    btn.disabled = false;
  }
}

async function deleteReading(id) {
  if (!confirm("Delete this reading?")) return;
  const res = await fetch(`${api}/${id}`, { method: "DELETE" });
  if (res.ok) {
    showMessage("Reading deleted.");
    await refreshAll();
  } else {
    showMessage("Could not delete the reading.", true);
  }
}

$("fetchBtn").addEventListener("click", fetchNow);
refreshAll();
