import { recommendPhones, ACTIVITY_PROFILES } from "./recommender.js?v=2";

let PHONES = [];
let selectedActivity = "";

const LABELS = {
  procesador: "Procesador",
  camaras: "Cámara",
  bateria: "Batería",
  ram: "RAM",
  pantalla: "Pantalla",
};

const form = document.getElementById("rec-form");
const budgetInput = document.getElementById("budget");
const brandSelect = document.getElementById("brand-filter");
const sortSelect = document.getElementById("sort-by");
const feedbackEl = document.getElementById("feedback");
const resultsEl = document.getElementById("results");
const datasetCountEl = document.getElementById("dataset-count");
const activityDescEl = document.getElementById("activity-desc");
const manualBoxEl = document.getElementById("manual-priorities-box");

function setActivity(activityKey) {
  selectedActivity = activityKey || "";

  document.querySelectorAll(".activity-btn").forEach((btn) => {
    const isMatch = (btn.dataset.activity || "") === selectedActivity;
    btn.classList.toggle("active", isMatch);
  });

  if (selectedActivity && ACTIVITY_PROFILES[selectedActivity]) {
    const profile = ACTIVITY_PROFILES[selectedActivity];
    activityDescEl.hidden = false;
    activityDescEl.innerHTML = `<strong>${profile.label}:</strong> ${profile.description}`;
    manualBoxEl.hidden = true;
  } else {
    activityDescEl.hidden = true;
    manualBoxEl.hidden = false;
  }

  if (budgetInput.value !== "" && PHONES.length > 0) {
    render();
  }
}

function render() {
  feedbackEl.innerHTML = "";
  resultsEl.innerHTML = "";

  if (PHONES.length === 0) {
    feedbackEl.innerHTML = `<div class="error">Cargando base de datos, intenta de nuevo en un segundo...</div>`;
    return;
  }

  const priorities = [...form.querySelectorAll('input[name="prio"]:checked')].map(
    (el) => el.value
  );
  const selectedBrand = brandSelect.value;

  const pool = selectedBrand
    ? PHONES.filter((p) => p.marca === selectedBrand)
    : PHONES;

  const output = recommendPhones({
    phones: pool,
    budgetCop: budgetInput.value,
    activity: selectedActivity,
    priorities,
    sortBy: sortSelect.value,
    limit: 15,
  });

  if (!output.ok) {
    feedbackEl.innerHTML = `<div class="error">${output.error}</div>`;
    return;
  }

  if (output.empty) {
    feedbackEl.innerHTML = `<div class="summary-bar"><span>${output.message}</span></div>`;
    return;
  }

  const activeWeights = Object.entries(output.weights)
    .filter(([, w]) => w > 0)
    .map(([k, w]) => `${LABELS[k]}: ${(w * 100).toFixed(0)}%`)
    .join(" · ");

  const gamingTip =
    selectedActivity === "gaming"
      ? `<div style="width:100%; font-size:0.82rem; color:#1e3a8a;"><strong>Sugerencia de almacenamiento para juegos:</strong> para títulos pesados (Genshin Impact, COD Mobile, PUBG), procura elegir la variante de <strong>256 GB</strong> o superior del modelo recomendado.</div>`
      : "";

  feedbackEl.innerHTML = `
    <div class="summary-bar">
      <div>
        Mostrando <strong>${output.results.length}</strong> de <strong>${output.totalCandidates}</strong> modelos
        ${selectedBrand ? `de <strong>${selectedBrand}</strong> ` : ""}
        dentro de <strong>$${Number(budgetInput.value).toLocaleString("es-CO")} COP</strong>.
      </div>
      <span class="weights-pill">Ponderación: ${activeWeights}</span>
      ${gamingTip}
    </div>
  `;

  resultsEl.innerHTML = output.results
    .map((phone, idx) => {
      const isTop = idx === 0 && sortSelect.value === "score";
      const isHighlighted = (key) => output.weights[key] >= 0.25;
      const specBoxClass = (key) =>
        isHighlighted(key) ? "spec-box highlight" : "spec-box";

      return `
        <article class="card ${isTop ? "top-pick" : ""}">
          <div class="card-header">
            <div>
              <div>
                ${isTop ? `<span class="badge">Mejor opción</span>` : `<span class="badge" style="background:#64748b;">#${idx + 1}</span>`}
                <strong style="font-size: 1.05rem;">${phone.marca} ${phone.modelo}</strong>
              </div>
              <div style="font-size: 0.85rem; color: var(--muted); margin-top: 0.2rem;">
                Procesador: <strong>${phone.procesador}</strong> (Nivel ${phone.procesador_nivel}/10)
              </div>
            </div>
            <div style="text-align: right;">
              <strong style="font-size: 1.1rem;">$${phone.precio_cop.toLocaleString("es-CO")} COP</strong>
              <div style="font-size: 0.85rem; color: var(--muted);">
                Puntaje: <strong>${phone.puntaje}</strong>
              </div>
            </div>
          </div>

          <div class="specs">
            <div class="${specBoxClass("ram")}">
              RAM: <strong>${phone.ram} GB</strong>
            </div>
            <div class="${specBoxClass("camaras")}">
              Cámara: <strong>${phone.camaras} MP</strong>
            </div>
            <div class="${specBoxClass("bateria")}">
              Batería: <strong>${phone.bateria} mAh</strong>
            </div>
            <div class="${specBoxClass("pantalla")}">
              Pantalla: <strong>${phone.pantalla}"</strong>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// Delegación global de clics para botones de presupuesto rápido y actividad
document.addEventListener("click", (e) => {
  const presetBtn = e.target.closest(".preset-btn");
  if (presetBtn) {
    e.preventDefault();
    budgetInput.value = presetBtn.dataset.budget;
    render();
    return;
  }

  const activityBtn = e.target.closest(".activity-btn");
  if (activityBtn) {
    e.preventDefault();
    setActivity(activityBtn.dataset.activity);
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  render();
});

sortSelect.addEventListener("change", () => {
  if (budgetInput.value !== "") render();
});

brandSelect.addEventListener("change", () => {
  if (budgetInput.value !== "") render();
});

async function loadDataset() {
  const response = await fetch("./data/clean_mobiles.json");
  if (!response.ok) {
    throw new Error("No se pudo cargar el dataset limpio.");
  }
  PHONES = await response.json();
  datasetCountEl.textContent = `${PHONES.length} modelos cargados`;

  const brands = [...new Set(PHONES.map((p) => p.marca).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "es")
  );
  for (const brand of brands) {
    const opt = document.createElement("option");
    opt.value = brand;
    opt.textContent = brand;
    brandSelect.appendChild(opt);
  }
}


loadDataset().catch((err) => {
  feedbackEl.innerHTML = `<div class="error">${err.message}</div>`;
});