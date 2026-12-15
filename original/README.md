# Seesaw — original 2013 source (preserved)

This folder backs up the core pieces of **Seesaw**, the game built in
24 hours for the Nordeus Hackathon 2013 (theme "Shoot 'Em Up", 3rd place).
It is preserved for history — please don't modify it. The web remake
lives in `web/`.

Sanitization note: the only changes vs the 2013 original are cosmetic —
one profane code comment was reworded and two non-English local variable
names were translated (`centarOka` → `eyeCenter`, `raz` → `offset`).
No behavior was changed.

## Credits

- Nenad Božidarević (coding)
- Nikola Stojiljković (coding)
- Dušan Zdravković (coding)
- Nemanja Manjenčić (design)

Links:

- Write-up: https://www.bozidarevic.com/2013/11/nordeus-hackathon-2013/
- Gameplay video: https://www.youtube.com/watch?v=UfLRbpU0IVc

## What's here

- `Hackathon.sln` — Visual Studio 2010 solution.
- `Hackathon/` — C# game source (XNA 4, .NET 4.0, Windows, x86).
- `HackathonContent/` — art, maps, font, and music.

Left out on purpose: release binaries (`Release/`), per-user files
(`*.suo`, `*.user`), build outputs (`bin/`, `obj/`), and the VS upgrade
report. Nothing needed to rebuild was removed.

## How to build

You need a Windows machine with:

1. Visual Studio 2010 (XNA Game Studio 4.0 only integrates with VS 2010 —
   newer versions won't load the content project).
2. [XNA Game Studio 4.0 Refresh](https://www.microsoft.com/en-us/download/details.aspx?id=27599)
   (free download, includes the XNA 4 runtime).

Then:

1. Open `Hackathon.sln`.
2. Build the solution (x86, Debug or Release).
3. Run — or play the compiled game from the build output folder.

To run a build on a machine without Visual Studio, install the
[XNA Framework 4.0 Redistributable](https://www.microsoft.com/en-us/download/details.aspx?id=20914).

### Modern alternative

XNA is discontinued, so the toolchain above is increasingly hard to find.
The usual modern path is porting to [MonoGame](https://www.monogame.net/)
(open-source XNA successor): the C# gameplay code carries over with small
changes and the PNG assets load directly, but the `.contentproj` needs
rebuilding through the MonoGame Content Builder. Nobody has done that
migration for this project yet — contributions welcome.

## How the original plays

- Menu: left-click for Quest mode, right-click for Rush mode.
- Move with WASD, aim with the mouse, hold left-click to shoot.
- Press B for the shop, then 1–6 to buy (shop closes after each purchase).
- Quest: destroy the 4 guardian towers, then the main barracks. You lose
  when your HP hits zero.
- Esc quits to the menu; Space leaves the win/game-over screens.
