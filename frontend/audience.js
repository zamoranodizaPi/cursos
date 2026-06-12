const API_BASE = window.TRAINING_HUB_API_URL || "http://localhost:3000";

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value || "";
}

function renderAudience(state) {
  const stage = document.querySelector(".audience-stage");
  const primaryBody = state.primaryBlockBody || "";
  const summary = state.lessonSummary || "";
  const visibleBlocks = (state.blocks || []).slice(0, 3);
  const contentSize = primaryBody.length + summary.length + visibleBlocks.reduce((total, block) => {
    return total + (block.title || "").length + (block.body || "").length;
  }, 0);

  stage?.classList.toggle("is-dense", contentSize > 850 || visibleBlocks.length >= 3);

  setText("#audienceCourse", state.courseTitle);
  setText("#audienceModule", state.moduleTitle);
  setText("#audienceLesson", state.lessonTitle);
  setText("#audienceSummary", state.lessonSummary);
  setText("#audiencePrimaryTitle", state.primaryBlockTitle);
  setText("#audiencePrimaryBody", state.primaryBlockBody);
  setText("#audiencePresenter", state.presenterName);
  setText("#audienceUpdated", state.updatedAt ? `Actualizado ${new Date(state.updatedAt).toLocaleTimeString()}` : "");
  const lessonIndex = Number(state.lessonIndex || 0);
  const lessonTotal = Number(state.lessonTotal || 0);
  const progressPercent = Number(state.progressPercent || 0);
  setText("#audienceProgressLabel", lessonTotal ? `Lección ${lessonIndex} de ${lessonTotal}` : "Sesión en vivo");
  const progressFill = document.querySelector("#audienceProgressFill");
  if (progressFill) progressFill.style.width = `${Math.max(0, Math.min(100, progressPercent))}%`;

  const blocks = document.querySelector("#audienceBlocks");
  blocks.innerHTML = visibleBlocks.map((block) => `
    <article class="audience-block">
      <strong>${block.title || "Contenido"}</strong>
      <p>${block.body || ""}</p>
    </article>
  `).join("");
}

async function refreshAudience() {
  try {
    const response = await fetch(`${API_BASE}/presentation/state`);
    if (!response.ok) throw new Error(response.statusText);
    renderAudience(await response.json());
  } catch {
    setText("#audienceUpdated", "Sin conexión con la sesión");
  }
}

refreshAudience();
setInterval(refreshAudience, 1800);
