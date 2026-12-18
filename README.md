# <img src="https://raw.githubusercontent.com/ChrisKra/ha-appliance-status-card/main/brand/icon.png?v=2" alt="" width="56" align="absmiddle"> Appliance Status Card

[![Validate](https://github.com/ChrisKra/ha-appliance-status-card/actions/workflows/validate.yml/badge.svg)](https://github.com/ChrisKra/ha-appliance-status-card/actions/workflows/validate.yml)

A compact Home Assistant dashboard card for washing machines, dryers, dishwashers and other appliances that run a program.

![Appliance Status Card – running, done and idle](https://raw.githubusercontent.com/ChrisKra/ha-appliance-status-card/main/images/overview-light.png)

- **Status icon** in three colours: running, done (with a check-mark badge) and idle
- **Secondary line** with the current program phase (with an animated phase icon) or the program name, plus the finish time
- **Progress bar** with the remaining time while a program is running
- Works with any integration – you only point it at your existing entities
- Visual editor support, no other custom cards required

## Installation

<!-- ha-marketplace:exclude-start -->
### Marketplace (recommended)

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=ChrisKra&repository=ha-appliance-status-card&category=plugin)

Or add it by hand:

1. Go to **Settings** → **Marketplace**
2. Select **Add from link** in the upper-right corner
3. Enter `https://github.com/ChrisKra/ha-appliance-status-card` and select **Add** (type: **Dashboard**)
4. Download **Appliance Status Card** and reload your browser

On Home Assistant versions before 2026.11, add the same link as a custom repository of type **Dashboard** in HACS.

### Manual

1. Download `appliance-status-card.js` from the latest release
2. Copy it to `config/www/`
3. Add a dashboard resource: `/local/appliance-status-card.js` (type: JavaScript module)
<!-- ha-marketplace:exclude-end -->

## Usage

Minimal:

```yaml
type: custom:appliance-status-card
entity: binary_sensor.washing_machine_running
```

Full example:

```yaml
type: custom:appliance-status-card
entity: binary_sensor.washing_machine_running
name: Washing machine
icon: mdi:washing-machine
remaining_minutes_entity: sensor.washing_machine_remaining_minutes
remaining_time_entity: sensor.washing_machine_remaining_time
finish_time_entity: sensor.washing_machine_finish_time
progress_entity: sensor.washing_machine_progress
phase_entity: sensor.washing_machine_phase
```

### Display modes

`secondary_info_style: combined` shows phase and finish time on one line; `secondary_info_mode: program` shows the program name instead of the phase.

![Combined and program display modes](https://raw.githubusercontent.com/ChrisKra/ha-appliance-status-card/main/images/modes.png)

The card follows your theme, including dark mode:

![Appliance Status Card in dark mode](https://raw.githubusercontent.com/ChrisKra/ha-appliance-status-card/main/images/overview-dark.png)

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | entity | **required** | Entity that is `on` while the appliance runs |
| `name` | string | `Appliance` | Card title |
| `icon` | icon | `mdi:washing-machine` | Main icon |
| `remaining_minutes_entity` | entity | – | Remaining time as a number of minutes |
| `remaining_time_entity` | entity | – | Remaining time as text (e.g. `1 h 12 min`), shown in the progress bar |
| `finish_time_entity` | entity | – | Finish time as text (e.g. `14:35`), shown as "Done at …" |
| `progress_entity` | entity | – | Progress in percent (0–100) |
| `phase_entity` | entity | – | Current program phase (e.g. `Washing`, `Spinning`) |
| `program_entity` | entity | – | Current program name, used with `secondary_info_mode: program` |
| `uptime_entity` | entity | `sensor.uptime` | Timestamp sensor of the last Home Assistant start; suppresses the "done" state right after a restart |
| `active_states` | list | `[on]` | States of `entity` that count as running |
| `min_minutes_active` | number | `2` | Below this many remaining minutes the program is treated as done |
| `use_minutes_threshold` | boolean | `true` | Enable the `min_minutes_active` rule (needs `remaining_minutes_entity`) |
| `done_window_minutes` | number | `60` | How long the "done" state is shown after the appliance switched off |
| `secondary_info_mode` | `phase` \| `program` | `phase` | Show the phase with an icon, or the program name |
| `secondary_info_style` | `alternate` \| `combined` | `alternate` | In `phase` mode: fade between phase and finish time, or show both on one line |
| `phase_icons` | map | see below | Icon and rotation speed per phase |
| `colors` | map | see below | Colour overrides |
| `tap_action` | action | `more-info` | `more-info`, `toggle`, `navigate`, `url`, `perform-action` or `none` |

### Phase icons

Keys are the phase states reported by your `phase_entity`. `spin` is the duration of one rotation in seconds (`0` = no animation). Setting `phase_icons` replaces the defaults.

```yaml
phase_icons:
  Weighing: { icon: mdi:scale, spin: 0 }
  Washing: { icon: mdi:circle-half-full, spin: 1.5 }
  Rinsing: { icon: mdi:water, spin: 0 }
  Spinning: { icon: mdi:cached, spin: 0.25 }
  Drying: { icon: mdi:tumble-dryer, spin: 0 }
  Delaying: { icon: mdi:timer-sand, spin: 0 }
```

### Colours

Any subset can be overridden:

```yaml
colors:
  active: "#44739e"
  active_bg: "rgba(68,115,158,0.2)"
  active_muted: "rgba(68,115,158,0.7)"
  done: "#4caf50"
  done_bg: "rgba(76,175,80,0.2)"
  idle: "#9e9e9e"
  idle_bg: "rgba(158,158,158,0.2)"
```

## States

| State | When | Display |
| --- | --- | --- |
| Running | `entity` is on (and enough minutes remain) | Blue icon, phase/finish time, progress bar |
| Done | Switched off within `done_window_minutes`, or fewer than `min_minutes_active` minutes left | Green icon with check badge, "Off · Done" |
| Idle | Otherwise | Grey icon, "Off" |

## License

MIT
