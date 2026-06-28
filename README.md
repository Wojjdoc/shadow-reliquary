# Shadow Reliquary

A small browser action RPG prototype inspired by classic isometric dungeon crawlers.

## Play

Open `index.html` directly, or run the local server:

```powershell
node server.js
```

Then visit:

```text
http://127.0.0.1:5173
```

## Controls

- `WASD` or arrow keys: move
- Mouse: aim
- Left click or `Space`: attack
- Right click or `Shift`: dash
- `E`: blood nova

## Files

- `index.html`: page shell and HUD
- `styles.css`: visual styling
- `game.js`: canvas game loop, combat, loot, and leveling
- `server.js`: tiny local static server
