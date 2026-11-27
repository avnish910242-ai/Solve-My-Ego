# Solve My Ego
Local offline chess game using Stockfish 19 full single-threaded WASM and chess.js 1.4.0. Click launch-chess.bat; it starts a loopback static server and opens the browser. Keep its window open. The full engine network is about 94.5 MiB. It runs locally in a worker; no game data leaves this device. Scores and win chances are estimates, not guarantees. State is saved in browser localStorage. Game results distinguish wins, losses, and draws; **Review Game** steps through recorded moves without changing the saved final position.

Licenses: Stockfish 19 / Stockfish.js is GPLv3 (LICENSES/Stockfish-GPL-3.0.txt). chess.js is BSD-2-Clause (LICENSES/chess.js-BSD-2-Clause.txt). Original interface is MIT (LICENSES/PROJECT-MIT.txt).

Chrome PWA: serve the app from HTTPS or localhost (the included launcher uses localhost), open it in Chrome, then choose **Install app** in the header or **Install page as app** from Chrome's menu. The app shell and chess scripts are cached for offline use. Stockfish's large WASM engine is cached only when the engine is first loaded; let that download finish once while online before expecting offline computer play.

PWA updates: the service worker checks for a new version when the app opens online and refreshes the cached app shell without reinstalling. If the app was already open during a deployment, reconnect and reload or close and reopen it once to display the updated interface.
