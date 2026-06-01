# Aotearoa Match-3

A browser-based **10×10 match-3 puzzle game** themed around Aotearoa (New Zealand). Swap neighbouring tiles, create matches, trigger special power-ups, and reach the target score.

Built with **HTML**, **CSS**, and **vanilla JavaScript** — no build step or dependencies required.

---

## Features

- **10×10 board** with **6 gem types** (balanced match frequency)
- **Drag-to-swap** controls with live gem movement and neighbour preview
- **Animated gameplay**: swap, invalid revert + shake, match break, gravity fall, top refill, cascades
- **Aotearoa tile art** (`assets/tiles/`) on colour-matched cell backgrounds
- **Special power-ups** with visible glow/badge effects
- **Score system** with combo multipliers and floating score popups
- **3 difficulty levels** with move limits and target scores
- **Win condition**: reach the level target score before moves run out

---

## How to run

1. Clone or download this project.
2. Open `index.html` in a modern browser (Chrome, Firefox, Edge, Safari).

Or serve locally (optional):

```bash
# Python 3
python -m http.server 8080

# Then visit http://localhost:8080
```

> Use a local server if your browser blocks file loading for images in some setups.

---

## How to play

1. **Press and drag** a gem toward an adjacent neighbour (up, down, left, or right).
2. Release to **swap** the two gems.
3. If the swap creates **3 or more** of the same type in a **row or column**, they break and you score points.
4. Gems **fall down** into empty spaces; **new gems** drop in from the top.
5. **Cascades** repeat until no more matches exist.
6. If the swap creates **no match**, the gems **swap back** and shake (invalid move — **does not** use a move).
7. Each **valid** swap uses **1 move**.
8. **Win** by reaching the target score. **Lose** if you run out of moves first.
9. Pick **Easy / Medium / Hard** at the top, or press **Restart** to replay the current level.

---

## Levels

| Difficulty | Move limit | Target score |
|------------|------------|--------------|
| **Easy**   | 30 moves   | 2000         |
| **Medium** | 25 moves   | 3500         |
| **Hard**   | 20 moves   | 5000         |

Click a level button to start that level with a fresh board.

---

## Gem types

| Type | Tile image   | Theme (approx.)   |
|------|--------------|-------------------|
| 0    | `red.png`    | Pōhutukawa        |
| 1    | `yellow.png` | Kōwhai            |
| 2    | `green.png`  | Silver fern       |
| 3    | `blue.png`   | Pāua shell        |
| 4    | `brown.png`  | Kiwi              |
| 5    | `orange.png` | Tuatara           |

---

## Special power-ups

Specials are created from the **first match** of a player swap (one cell survives with the power-up).

| Match / shape        | Special   | Icon | Effect when broken in a match      |
|----------------------|-----------|------|------------------------------------|
| **4 in a row**       | Row       | ↔    | Clears the **entire row**          |
| **4 in a column**    | Column    | ↕    | Clears the **entire column**       |
| **5 in a line**      | Rainbow   | ★    | Clears **all gems of that colour** |
| **L or T shape**     | Bomb      | ✦    | Clears a **3×3** area              |
| **6+ in a line**     | Bomb      | ✦    | Clears a **3×3** area              |

**Note:** A special must be **part of a match of 3+** to activate. Swapping it alone without forming a line does not trigger its effect.

---

## Scoring

| Match size | Base points (× combo) |
|------------|------------------------|
| 3          | 30                     |
| 4          | 60                     |
| 5+         | 100                    |

- **Combo ×2, ×3, …** applies on cascade steps after the first clear in a turn.
- Floating text shows `+30`, `+80 Combo x2`, etc.

---

## Game flow (logic)

```
Player swaps two neighbours
    → animate swap
    → update board data
    → any match?
        NO  → swap back + shake
        YES → break matched (+ special expansions)
            → gravity (only affected columns)
            → refill empty cells from top
            → check cascades until stable
```

Only **matched cells**, **falling gems**, and **new spawns** change — the rest of the board stays in place.

---

## Project structure

```
3 match machanic/
├── index.html              # Game page
├── README.md
└── assets/
    ├── css/
    │   └── style.css       # Layout, tiles, animations, specials
    ├── js/
    │   └── script.js       # Game logic and animations
    └── tiles/
        ├── blue.png
        ├── brown.png
        ├── green.png
        ├── orange.png
        ├── red.png
        └── yellow.png
```

---

## Configuration

Edit constants at the top of `assets/js/script.js`:

| Constant        | Default | Description              |
|-----------------|---------|--------------------------|
| `ROWS` / `COLS` | 8       | Board size               |
| `GEM_TYPES`     | 6       | Number of gem colours    |
| `LEVELS`        | —       | Easy / Medium / Hard (moves + target) |
| `BASE_SCORE`    | 10      | Points per gem in a 3-match |

Animation timings (`ANIM_SWAP_MS`, `ANIM_FALL_MS`, etc.) are also defined there.

---

## Tech stack

- HTML5
- CSS3 (Grid, animations, `pointer` events)
- JavaScript (ES6+, async/await for animation sequences)

---

## Browser support

Works best in browsers that support:

- CSS Grid
- Pointer Events
- `async`/`await`

---

## License

Add your license here if this project is shared or published.
