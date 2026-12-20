# Welcome ripple implementation plan

**Goal** Give the welcome wallpaper a tap response and sequence the choice introduction.
**Architecture** Reuse the wallpaper canvases and keep hover and wave state independent. Drive the introduction with native scroll progress and keep static content available under reduced motion.
**Tech stack** React, Canvas 2D, CSS view timelines, Playwright.
**Spec** December 19 interactive pixel ripple brief, extending the welcome plan.

- [x] In e2e/lot02-welcome.mjs and the wallpaper browser checks, run the new assertions before editing the page.
- [x] In WelcomePaws and welcome.css, draw 10px cells on a 12px pitch. Keep the mouse trail on the grid without yellow paw prints. Given empty paper, repeated taps should produce independent waves that clear within two seconds. Given scrolling, cancellation, controls or reduced motion, no wave should start.
- [x] In welcome-motion.css and WelcomeCards, mask the translated text. Given upward scrolling, the same progress should restore the same reveal. Check wrapped text and keyboard access. Keep the 14px cue travel over 1.4s.
- [x] In WelcomeFooter, replace sharing with the labelled Instagram link. Check its destination, focus style and new tab.
- [x] Run the welcome browser checks, inspect desktop and phone renders and run project quality checks.
