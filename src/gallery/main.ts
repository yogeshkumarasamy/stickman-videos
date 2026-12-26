import "./style.css";
import { VIDEOS } from "./videos";

const grid = document.getElementById("video-grid");
if (!grid) throw new Error("Missing gallery grid");

for (const video of VIDEOS) {
  const card = document.createElement("a");
  card.className = "card";
  card.href = video.href;
  card.innerHTML = `
    <div class="thumb">
      <span class="badge">${video.duration}</span>
      <strong>${video.title}</strong>
    </div>
    <div class="meta">
      <h2>${video.title}</h2>
      <p>${video.blurb}</p>
      <span>Watch /${video.slug}/</span>
    </div>
  `;
  grid.append(card);
}
