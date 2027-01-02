# 🗼 Sky Climb

A 3D obstacle tower game for kids. Run, jump and climb to the golden star at the top, and don't touch anything red!

## Play
Double-click `index.html`. It opens in Chrome or Safari and works without internet. Nothing to install.

(`dist/SkyClimb.html` is the same game under another name, handy for copying to another computer.)

Each child makes their own climber. Progress is saved in that browser, on that computer only, and is never uploaded. A new download starts from scratch.

## What's in it
- **5 worlds:** Cloud Park, Neon City, Frost Peaks, Lava Land (the lava rises) and Star Station (low gravity)
- **50 towers**, the same for everyone, with 3 stars each
- **22 kinds of obstacle floor:** balance beams, vanishing blocks, lasers, swinging hammers, trampolines, a big wheel and more
- **Race the ghost:** the family's fastest climb on each tower runs beside you
- **Classic:** a new random tower every time, no checkpoints, 8 minutes, and twists such as moon gravity
- **Lava chase:** how high can you get before the lava catches you?
- **Daily tower**, 36 trophies and a family board with the fastest times
- **Shop:** outfits, hats, trails and flying pets, all bought with coins earned in the game
- **Gadgets** for when you're stuck: double-jump boots, spring shoes, a glider and a slow watch

## Difficulty
| Level | Checkpoints |
|---|---|
| 🐣 Easy | Every floor |
| 🧗 Normal | Every 2 floors |
| 💀 Hard | None |

## Controls
| Key | Action |
|---|---|
| W A S D or arrow keys | Run |
| Space | Jump |
| Mouse, or Q and E | Look around (the view also turns with the tower by itself) |
| Scroll | Camera closer or further |
| R | Back to your checkpoint (counts as a fall) |
| P or Esc, H | Pause, help |

## Troubleshooting
- **Slow:** the game lowers its picture quality by itself. Closing other tabs or making the window smaller also helps.
- **The climber doesn't move:** click once inside the game, then hold W or the up arrow.

## Change the code
Install Node.js, run `npm install` once, then `npm run build` after each change. Edit `src/` and `style.css`; `index.html` is generated, so changes made in it are overwritten.
