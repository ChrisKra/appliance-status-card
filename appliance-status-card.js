/**
 * Appliance Status Card
 * A Home Assistant Lovelace card for washing machines, dryers, dishwashers and
 * other appliances: a status icon with a "done" badge, the current program
 * phase or program name, and a progress bar with the remaining time.
 */

const CARD_VERSION = "1.0.2";

const DEFAULT_COLORS = {
  active: "#44739e",
  active_bg: "rgba(68,115,158,0.2)",
  active_muted: "rgba(68,115,158,0.7)",
  done: "#4caf50",
  done_bg: "rgba(76,175,80,0.2)",
  idle: "#9e9e9e",
  idle_bg: "rgba(158,158,158,0.2)",
};

/** Phase name -> { icon, spin } (spin = seconds per rotation, 0 = static). */
const DEFAULT_PHASE_ICONS = {
  Weighing: { icon: "mdi:scale", spin: 0 },
  Washing: { icon: "mdi:circle-half-full", spin: 1.5 },
  Rinsing: { icon: "mdi:water", spin: 0 },
  Spinning: { icon: "mdi:cached", spin: 0.25 },
  Drying: { icon: "mdi:tumble-dryer", spin: 0 },
  Delaying: { icon: "mdi:timer-sand", spin: 0 },
};

const DEFAULTS = {
  name: "Appliance",
  icon: "mdi:washing-machine",
  uptime_entity: "sensor.uptime",
  active_states: ["on"],
  min_minutes_active: 2,
  done_window_minutes: 60,
  use_minutes_threshold: true,
  secondary_info_mode: "phase", // phase | program
  secondary_info_style: "alternate", // alternate | combined
  tap_action: { action: "more-info" },
};

const ENTITY_KEYS = [
  "entity",
  "remaining_minutes_entity",
  "remaining_time_entity",
  "finish_time_entity",
  "progress_entity",
  "phase_entity",
  "program_entity",
  "uptime_entity",
];

const CHECK_SVG = `<svg viewBox="0 0 24 24"><polyline points="4,13 9,18 20,6" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const STYLES = `
  :host { display: block; height: 100%; }
  ha-card {
    display: flex;
    align-items: center;
    height: 100%;
    box-sizing: border-box;
    padding: 9px;
    overflow: hidden;
    line-height: normal;
    color: var(--primary-text-color);
  }
  ha-card.running { padding: 14px 9px 11px 9px; }
  ha-card.clickable { cursor: pointer; }
  .grid {
    display: grid;
    width: 100%;
    align-items: center;
    grid-template-areas: "icon name" "icon info" "bar bar";
    grid-template-columns: 40px 1fr;
    grid-template-rows: 36px;
  }
  .ellipsis { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .icon-cell {
    grid-area: icon;
    position: relative;
    justify-self: start;
    align-self: start;
    width: 36px;
    height: 36px;
  }
  .icon-bg {
    width: 36px;
    height: 36px;
    border-radius: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .icon-bg ha-icon { --mdc-icon-size: 24px; width: 24px; height: 24px; }
  .badge {
    position: absolute;
    top: 0;
    right: 0;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 0 2px var(--card-background-color, white);
    z-index: 10;
  }
  .badge svg { width: 9px; height: 9px; display: block; }
  .name {
    grid-area: name;
    justify-self: start;
    max-width: calc(100% - 6px);
    margin: -10px 0 0 6px;
    padding-bottom: 5px;
    font-size: 14px;
    font-weight: 500;
  }
  .info {
    grid-area: info;
    justify-self: start;
    align-self: start;
    max-width: calc(100% - 6px);
    margin: -14px 0 0 6px;
    font-size: 12px;
  }
  .row { display: inline-flex; align-items: center; gap: 3px; }
  .phase-icon {
    --mdc-icon-size: 12px;
    width: 12px;
    height: 12px;
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }
  .swap {
    display: inline-grid;
    grid-template-areas: "x";
    align-items: center;
    height: 16px;
  }
  .swap > span { grid-area: x; }
  .swap .a { animation: asc-show-a 10s linear infinite; }
  .swap .b { animation: asc-show-b 10s linear infinite; }
  @keyframes asc-show-a {
    0% { opacity: 1; } 38% { opacity: 1; } 44% { opacity: 0; }
    94% { opacity: 0; } 100% { opacity: 1; }
  }
  @keyframes asc-show-b {
    0% { opacity: 0; } 44% { opacity: 0; } 50% { opacity: 1; }
    88% { opacity: 1; } 94% { opacity: 0; } 100% { opacity: 0; }
  }
  @keyframes asc-rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .bar {
    grid-area: bar;
    position: relative;
    margin-top: 13px;
    width: 100%;
    height: 42px;
    border-radius: 12px;
    overflow: hidden;
  }
  .bar-label {
    position: absolute;
    top: 0;
    left: 0;
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-right: 14px;
    box-sizing: border-box;
    font-weight: 500;
    font-size: 14px;
    white-space: nowrap;
  }
  .bar-label ha-icon { --mdc-icon-size: 16px; width: 16px; height: 16px; margin-right: 3px; display: inline-flex; }
  .bar-fill {
    position: absolute;
    z-index: 2;
    top: 0;
    left: 0;
    height: 42px;
    border-radius: 12px;
    overflow: hidden;
    transition: width 0.6s ease;
  }
  .bar-fill .bar-label { color: white; }
`;

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const isValid = (v) => v !== undefined && v !== null && v !== "" && v !== "unavailable" && v !== "unknown";

class ApplianceStatusCard extends HTMLElement {
  static getConfigForm() {
    const entity = (domain) => ({ entity: domain ? { domain } : {} });
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: {} } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "name", selector: { text: {} } },
            { name: "icon", selector: { icon: {} } },
          ],
        },
        {
          type: "expandable",
          name: "",
          title: "Sensors",
          flatten: true,
          schema: [
            { name: "remaining_minutes_entity", selector: entity("sensor") },
            { name: "remaining_time_entity", selector: entity("sensor") },
            { name: "finish_time_entity", selector: entity("sensor") },
            { name: "progress_entity", selector: entity("sensor") },
            { name: "phase_entity", selector: entity() },
            { name: "program_entity", selector: entity() },
            { name: "uptime_entity", selector: entity("sensor") },
          ],
        },
        {
          type: "expandable",
          name: "",
          title: "Behaviour",
          flatten: true,
          schema: [
            {
              name: "secondary_info_mode",
              selector: { select: { mode: "dropdown", options: [
                { value: "phase", label: "Phase" },
                { value: "program", label: "Program" },
              ] } },
            },
            {
              name: "secondary_info_style",
              selector: { select: { mode: "dropdown", options: [
                { value: "alternate", label: "Alternate" },
                { value: "combined", label: "Combined" },
              ] } },
            },
            { name: "use_minutes_threshold", selector: { boolean: {} } },
            { name: "min_minutes_active", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "min" } } },
            { name: "done_window_minutes", selector: { number: { min: 0, max: 1440, mode: "box", unit_of_measurement: "min" } } },
          ],
        },
      ],
      computeLabel: (s) => ({
        entity: "Status entity (on while running)",
        name: "Name",
        icon: "Icon",
        remaining_minutes_entity: "Remaining minutes",
        remaining_time_entity: "Remaining time (readable)",
        finish_time_entity: "Finish time (readable)",
        progress_entity: "Progress (%)",
        phase_entity: "Program phase",
        program_entity: "Program",
        uptime_entity: "Uptime sensor",
        secondary_info_mode: "Secondary info",
        secondary_info_style: "Finish time display",
        use_minutes_threshold: "Treat last minutes as done",
        min_minutes_active: "Done threshold",
        done_window_minutes: "Show 'done' for",
      }[s.name] ?? s.name),
    };
  }

  static getStubConfig(hass) {
    const candidate = Object.keys(hass?.states ?? {}).find(
      (id) => id.startsWith("binary_sensor.") && /wash|dry|dish/i.test(id)
    );
    return { entity: candidate ?? "", name: "Washing machine", icon: "mdi:washing-machine" };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("Please define an entity");
    this._config = {
      ...DEFAULTS,
      ...config,
      colors: { ...DEFAULT_COLORS, ...(config.colors || {}) },
      phase_icons: config.phase_icons ?? DEFAULT_PHASE_ICONS,
      active_states: [].concat(config.active_states ?? DEFAULTS.active_states).map(String),
    };
    this._lastKey = undefined;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${STYLES}</style><ha-card></ha-card>`;
      this.shadowRoot.querySelector("ha-card").addEventListener("click", () => this._handleTap());
    }
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    // Only re-render when one of the watched entities changed.
    const key = ENTITY_KEYS.map((k) => {
      const s = this._config?.[k] && hass.states[this._config[k]];
      return s ? `${s.state}|${s.last_changed}` : "";
    }).join(";");
    if (key === this._lastKey) return;
    this._lastKey = key;
    this._render();
  }

  connectedCallback() {
    // "Done" depends on elapsed time, so refresh once a minute.
    this._timer = setInterval(() => this._render(), 60000);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  getCardSize() {
    return 2;
  }

  getGridOptions() {
    return { columns: 6, min_columns: 4, rows: "auto" };
  }

  _state(key) {
    const id = this._config[key];
    return id ? this._hass?.states[id] : undefined;
  }

  _value(key) {
    return this._state(key)?.state;
  }

  _status() {
    const c = this._config;
    const main = this._state("entity");
    const isOn = !!main && c.active_states.includes(main.state);
    const minsLeft = parseInt(this._value("remaining_minutes_entity"), 10) || 0;
    const thresholdApplies = c.use_minutes_threshold && !!c.remaining_minutes_entity;
    const active = isOn && (thresholdApplies ? minsLeft >= c.min_minutes_active : true);

    const offMinutes = main ? (Date.now() - new Date(main.last_changed)) / 60000 : Infinity;
    const uptime = this._value("uptime_entity");
    const upMinutes = isValid(uptime) ? (Date.now() - new Date(uptime)) / 60000 : Infinity;
    const recentlyStarted = upMinutes < 60;

    const done =
      (!isOn && offMinutes < c.done_window_minutes && !recentlyStarted) ||
      (thresholdApplies && isOn && minsLeft < c.min_minutes_active);

    return { isOn, active, done };
  }

  _secondaryInfo({ isOn, active, done }) {
    const c = this._config;
    const offText = done ? "Off · Done" : "Off";

    if (c.secondary_info_mode === "program") {
      if (!isOn) return offText;
      const program = this._value("program_entity");
      const doneAt = this._value("finish_time_entity");
      const parts = [];
      if (isValid(program)) parts.push(escapeHtml(program));
      if (isValid(doneAt)) parts.push(`Done at ${escapeHtml(doneAt)}`);
      return parts.join("  ·  ") || "On";
    }

    if (!active) return offText;

    const phase = this._value("phase_entity");
    const doneAt = this._value("finish_time_entity");
    const hasPhase = isValid(phase);
    const info = hasPhase ? c.phase_icons?.[phase] : null;
    const spin = Number(info?.spin) || 0;
    const iconHtml = info?.icon
      ? `<ha-icon class="phase-icon" icon="${escapeHtml(info.icon)}"${spin ? ` style="animation:asc-rotate ${spin}s linear infinite;"` : ""}></ha-icon>`
      : "";

    const stateA = hasPhase ? `On  ·  ${iconHtml}${escapeHtml(phase)}` : "On";
    if (!isValid(doneAt)) return `<span class="row">${stateA}</span>`;

    const stateB = `Done at ${escapeHtml(doneAt)}`;
    if (c.secondary_info_style === "combined") {
      return `<span class="row">${stateA}  ·  ${stateB}</span>`;
    }
    return `<span class="swap"><span class="row a">${stateA}</span><span class="row b">${stateB}</span></span>`;
  }

  _bar() {
    const c = this._config;
    const percent = Math.max(0, Math.min(100, parseInt(this._value("progress_entity"), 10) || 0));
    const time = this._value("remaining_time_entity");
    const label = isValid(time)
      ? `<ha-icon icon="mdi:timer-outline"></ha-icon><span>${escapeHtml(time)}</span>`
      : "";
    // The inner label is as wide as the whole bar so it lines up with the outer one.
    const innerWidth = percent > 0 ? 10000 / percent : 10000;
    return `
      <div class="bar" style="background:${c.colors.active_bg}">
        <div class="bar-label" style="width:100%;z-index:1;color:${c.colors.active_muted}">${label}</div>
        <div class="bar-fill" style="width:${percent}%;background:${c.colors.active}">
          <div class="bar-label" style="width:${innerWidth}%">${label}</div>
        </div>
      </div>`;
  }

  _render() {
    if (!this._config || !this._hass || !this.shadowRoot) return;
    const c = this._config;
    const card = this.shadowRoot.querySelector("ha-card");
    const main = this._state("entity");

    if (!main) {
      card.className = "";
      card.innerHTML = `<div style="padding:8px;color:var(--error-color)">Entity not found: ${escapeHtml(c.entity)}</div>`;
      return;
    }

    const status = this._status();
    const { isOn, active, done } = status;
    const color = active ? c.colors.active : done ? c.colors.done : c.colors.idle;
    const bg = active ? c.colors.active_bg : done ? c.colors.done_bg : c.colors.idle_bg;
    const badge = done ? `<div class="badge" style="background:${c.colors.done}">${CHECK_SVG}</div>` : "";
    const clickable = c.tap_action?.action && c.tap_action.action !== "none";

    card.className = [isOn ? "running" : "", clickable ? "clickable" : ""].join(" ").trim();
    card.innerHTML = `
      <div class="grid">
        <div class="icon-cell">
          <div class="icon-bg" style="background:${bg}">
            <ha-icon icon="${escapeHtml(c.icon)}" style="color:${color}"></ha-icon>
          </div>
          ${badge}
        </div>
        <div class="name ellipsis">${escapeHtml(c.name)}</div>
        <div class="info ellipsis">${this._secondaryInfo(status)}</div>
        ${active ? this._bar() : ""}
      </div>`;
  }

  _handleTap() {
    const action = this._config.tap_action || {};
    switch (action.action) {
      case "none":
        return;
      case "navigate":
        if (!action.navigation_path) return;
        history.pushState(null, "", action.navigation_path);
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
        return;
      case "url":
        if (action.url_path) window.open(action.url_path, "_blank");
        return;
      case "toggle":
        this._hass.callService("homeassistant", "toggle", { entity_id: this._config.entity });
        return;
      case "perform-action":
      case "call-service": {
        const svc = action.perform_action || action.service;
        if (!svc) return;
        const [domain, service] = svc.split(".");
        this._hass.callService(domain, service, action.data || action.service_data || {}, action.target);
        return;
      }
      default: {
        const ev = new Event("hass-more-info", { bubbles: true, composed: true });
        ev.detail = { entityId: action.entity || this._config.entity };
        this.dispatchEvent(ev);
      }
    }
  }
}

customElements.define("appliance-status-card", ApplianceStatusCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "appliance-status-card",
  name: "Appliance Status Card",
  description: "Status, program phase and progress bar for washing machines, dryers and other appliances.",
  preview: true,
  documentationURL: "https://github.com/ChrisKra/ha-appliance-status-card",
});

console.info(
  `%c APPLIANCE-STATUS-CARD %c v${CARD_VERSION} `,
  "color:white;background:#44739e;font-weight:700;",
  "color:#44739e;background:white;font-weight:700;"
);
