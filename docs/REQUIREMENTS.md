# My Screen List — Build Specification

> **Purpose of this document.** A complete, self-contained specification for (re)building the My Screen List web application. Give it to an AI coding assistant (Claude Code, Antigravity, etc.) or a developer, together with the data files listed in §14, and ask them to build the app. It describes *what* the app must do and the decisions already made, plus the reference architecture of the current build.
>
> **Keep this document current.** Every change to the app's behaviour must be reflected here (see `CLAUDE.md`). Last updated: 2026-11-23 (show/hide password toggle; invite code management).

---

## 1. Overview

A private web app that tracks the TV shows and Movies I watch on all streaming platforms and cable, and allows me to manage a few different versions of watchlists to ensure I don't forget to watch.
Core ideas:
- A general list of TV shows and movies that I watch
- The list should allow selection of TV shows or Movies that have been released or have upcoming release dates.  The app should support a search ability to lookup a show detail when trying to select items to add to the list
- The app should provide details on the show including seasons and episode details, general info about the show, its current status (eg. active, renewed, cancelled)
- The ability to be alerted and informed of upcoming release dates
- The ability to create mulitple watch priority lists (eg. shows to watch alone, shows to watch with my wife, etc)
- Ability to track which episodes or movies have been watched and when, provide a short review, etc.

## 2. Users and roles

The application should support a single viewer favorites shows and watchlists.  However, it should also allow the ability for the user to share read access to the site for friends to review.

Rules:
- The user must create a list of MyShows for the app to track further details on.
- This list of selected shows can be used to create watch lists that allow user to manage a prioritized list of the shows to watch in the order they wish to watch them
- The user should select a few watch list preferences (eg. prefer to watch when most or all episodes have dropped, want to alternate comedy with suspense, etc.)
- The app should use the preferences to suggest a watch order
- The user should be able to easily drag and drop shows in the watchlist to re-order the viewing list
- The app should regularly refresh the status of shows and organize the selected shows accordingly (eg. Active, Renewed, Cancelled, etc.)

## 3. Data Sources

- TV data can be obtained from the TVMAZE api.
- Movie data can be obtained from TMDB


## 4. Look and feel
- The lists should support a tile view of each TV show that includes The TV show icon and title.
- The ability to drag and drop when organizing lists


## 5. Notifications (email)
- the app should send an email weekly to alert about upcoming releases.  the email address to mail should be part of the user preferences
