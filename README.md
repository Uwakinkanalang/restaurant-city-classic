# Restaurant City Classic

An original browser-based restaurant management and decorating game inspired by classic social restaurant simulators. It uses original implementation and presentation and does not include EA/Playfish source code or proprietary assets.

## Run locally

Requires Node.js 20+.

```sh
npm start
```

Open http://localhost:8080. The app is configured for Railway using the included Dockerfile. Progress is saved in browser local storage on the current device; use the in-game backup controls to export or restore a JSON save.

## Gameplay systems

- Build an isometric restaurant with tables, chairs, kitchen stations and decorations.
- Place, move and sell furniture; moving highlights the selected item and selling returns half the purchase price.
- Seat guests, route them around furniture, take orders, prepare meals and collect payment.
- Manage a menu of seven recipes, ingredient stock and the stations required to cook each dish.
- Set individual dish prices, view estimated margins, and balance order revenue against guest happiness.
- Unlock the oven, fryer and blender as the restaurant levels up.
- Welcome regulars, food critics, VIPs, family groups and celebrity guests, each with different patience and tip behavior. Guest traffic scales with restaurant progress.
- Track live customer orders, service status, daily progress and a changing restaurant star rating.
- Hire and dismiss cooks, waiters and cleaners; staff provide service bonuses and receive daily wages.
- Complete rotating daily goals and special contracts for bonus coins.
- Earn achievements, customer reviews, reputation, levels and restaurant expansions.
- Expand the floor, rename the restaurant, pause service and back up or restore progress.

## Current limitations

This is an actively developed single-player game, not yet feature-complete or at parity with the original Restaurant City. Player accounts, server-side/cloud saves, friends, restaurant visits, global leaderboards, broader quest/story progression, richer original character animations, and full browser/device QA are still outstanding. No external database is currently required for the local-save version.
