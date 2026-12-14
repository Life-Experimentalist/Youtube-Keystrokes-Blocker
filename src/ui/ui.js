// Shared by the popup and the options page. Needs ui/settings.js first.
/* global chrome, SETTING_GROUPS, DEFAULT_SETTINGS */

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

document.getElementById("version").textContent =
  `v${chrome.runtime.getManifest().version}`;

chrome.storage.sync.get(DEFAULT_SETTINGS, (current) => {
  const groups = document.getElementById("groups");
  const count = document.getElementById("count");
  const status = document.getElementById("status");
  const inputs = {};

  const updateCount = () => {
    const n = Object.values(inputs).filter((i) => i.checked).length;
    count.textContent = `${n} ${n === 1 ? "key" : "keys"} blocked`;
  };

  // Changes apply immediately; open YouTube tabs pick them up without reload.
  const save = (values) =>
    chrome.storage.sync.set(values, () => {
      const error = chrome.runtime.lastError;
      status.textContent = error ? `Could not save: ${error.message}` : "";
      updateCount();
    });

  SETTING_GROUPS.forEach(([title, items]) => {
    const section = node("section", "group");
    section.appendChild(node("h2", "", title));
    items.forEach(([id, action, key]) => {
      const row = node("label", "row");
      row.dataset.search = `${title} ${action} ${key}`.toLowerCase();
      const input = node("input");
      input.type = "checkbox";
      input.checked = !!current[id];
      input.onchange = () => save({ [id]: input.checked });
      inputs[id] = input;
      row.append(node("span", "", action), node("kbd", "", key), input);
      section.appendChild(row);
    });
    groups.appendChild(section);
  });
  updateCount();

  document.getElementById("reset").onclick = () => {
    for (const [id, input] of Object.entries(inputs)) {
      input.checked = DEFAULT_SETTINGS[id];
    }
    save(DEFAULT_SETTINGS);
  };

  document.getElementById("search").oninput = (e) => {
    const query = e.target.value.trim().toLowerCase();
    groups.querySelectorAll(".group").forEach((section) => {
      const rows = [...section.querySelectorAll(".row")];
      rows.forEach((row) => {
        row.hidden = !row.dataset.search.includes(query);
      });
      section.hidden = rows.every((row) => row.hidden);
    });
    document.getElementById("empty").hidden =
      !!groups.querySelector(".group:not([hidden])");
  };
});
