document.addEventListener("DOMContentLoaded", () => {
  // GitHub contribution heatmap
  const contribData = window.GH_CONTRIBUTIONS;
  const gridEl = document.getElementById("contrib-grid");
  const readoutEl = document.getElementById("contrib-readout");
  if (contribData && gridEl) {
    const totalEl = document.getElementById("contrib-total");
    const reposEl = document.getElementById("contrib-repos");
    if (totalEl) totalEl.textContent = contribData.total.toLocaleString();
    if (reposEl) reposEl.textContent = String(contribData.repos);

    const frag = document.createDocumentFragment();
    const months = document.querySelector(".contrib-months");
    const monthName = new Intl.DateTimeFormat("en", {
      month: "short",
      timeZone: "UTC",
    });
    for (const [index, week] of contribData.weeks.entries()) {
      const first = week.find(([date]) => date.endsWith("-01"));
      if (first && months) {
        const label = document.createElement("span");
        label.textContent = monthName.format(new Date(first[0]));
        label.style.gridColumn = String(index + 1);
        months.append(label);
      }
      for (const [date, count, level] of week) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.tabIndex = -1;
        cell.className = `contrib-cell c-l${level}`;
        cell.dataset.date = date;
        cell.dataset.count = String(count);
        cell.title = `${count} contribution${count === 1 ? "" : "s"} on ${date}`;
        frag.appendChild(cell);
      }
    }
    gridEl.appendChild(frag);

    const cells = gridEl.children;
    let current = cells.length - 1;
    cells[current].tabIndex = 0;
    gridEl.parentElement.scrollLeft = gridEl.scrollWidth;
    const inspect = (event) => {
      const cell = event.target.closest(".contrib-cell");
      if (cell && readoutEl) readoutEl.textContent = cell.title;
    };
    for (const name of ["mouseover", "focusin", "click"]) {
      gridEl.addEventListener(name, inspect);
    }
    gridEl.addEventListener("focusin", ({ target }) => {
      cells[current].tabIndex = -1;
      current = Array.prototype.indexOf.call(cells, target);
      target.tabIndex = 0;
    });
    gridEl.addEventListener("keydown", (event) => {
      const delta = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
      if (!Object.hasOwn(delta, event.key)) return;
      event.preventDefault();
      cells[current + delta[event.key]]?.focus();
    });
  }
});
