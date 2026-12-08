# Ularn Isometric Web

**TL;DR** Play it at https://uchat.github.io/ularn/

![Ularn Isometric Web](imgs/screenshot_4.png)
| | | |
|:---:|:---:|:---:|
| ![Ularn Isometric Web](imgs/screenshot_3.png) | ![Ularn Isometric Web](imgs/screenshot_2.png) | ![Ularn Isometric Web](imgs/screenshot_1.png) |


A long while ago my CS professor asked us to figure out how to compile a C program on HP-UX.  That program was ularn.  I've been playing it on and off since, but I think it would be nice to play it on a phone while commute, so I ask AI to create the web version that works well with both large and small screens.  

Originally intended for my own time-killing, but after a few iterations, it turns out to be quite enjoyable so I guess I would post it here so hopefully a few people can enjoy it too, and learn how brutal the old games were \:)

This code is based on https://github.com/ularn/ularn.

**HINTS**
1. Ignore the lemmings \;)
2. See https://github.com/ularn/ularn/blob/master/README.spoilers




## Quick Start

- **Requirements**: Node.js (with ES module support and `node --test`).
- **Start the local server**:
  ```bash
  npm start
  # or: npm run dev
  ```
  Serves the app at `http://127.0.0.1:4173` (configurable via `PORT` env var) using `server.mjs`.
- **Run tests**:
  ```bash
  npm test
  ```
  Runs `node --test tests/engine.test.mjs`.
