# The Listening Archive

Turns a Spotify data export into a record shop that only stocks what you have played.
Everything is read in the browser. Nothing is uploaded.

It is live at https://thelisteningarchive.netlify.app

## Open it on this computer

    npm install      (first time only)
    npm run dev

## Put it online

    npm run build

    netlify deploy --prod --no-build --dir=dist --site=thelisteningarchive

Or drag the `dist` folder, and only that folder, onto the site's Deploys page in Netlify. The old
versions are kept on the computer this was made on, next to this folder: the one-page site in `../backup-live-2026-12-26`, version 2 in `../backup-v2-2026-12-26`, version 3.0
in `../backup-v3-2026-12-27`, version 3.1 (built files only) in `../backup-v3.1-2026-12-27`, and all are in Netlify's own list of deploys.

Version 3.2, which adds Now spinning, went live on 27 December 2026, later the same day as 3.1. Version 3.2.1 followed the same day. It
corrects the ListenBrainz sign-up link and adds the step about confirming the email. This folder holds 3.2.1.

Only ever publish `dist`. Keep Spotify zips out of this folder and out of git: they have an email address,
private messages and searches in them.

## Check it

    npm test

Thirty-one checks on the counting rules, the example, the games, topping up a file, joining a file and a
ListenBrainz diary, parcels and links.

## Keys

`/` search. `Esc` closes things. Left and right arrows flick through days, years and the crate. In Higher or
lower, up means more and down means fewer. `Tab` and `Enter` reach everything else.

## Where things are

- `src/data`   reading the zip, counting, time zones, the invented example listener, adding newer files
  (`restock`), the daily parcel (`daily`, `shared`), links to send (`links`)
- `src/shop`   the rooms: laying covers and lettering into the pictures (`scene`, `scenes.json`), the
  crate you flick through (`crate`), stickers, tape and labels (`bits`), pictures to save (`prints`)
- `public/shop` the finished pictures of the rooms and props
- `art`        the Blender scripts that made them. Not needed to run or publish the site
- `src/ui`     the tabs, the film, search, the song panel, the landing page
- `src/games`  the five games
- `src/net`    covers and 30-second clips (Apple first, Spotify covers for gaps), new plays (`listens`)
- `DESIGN.md`  the look, the rules behind it, and how plays are counted
- `public/licences.txt`  typefaces, pictures, sounds and code this uses
