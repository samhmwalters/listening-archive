# The Listening Archive, version 3.2

## The one idea

Your listening is a record shop, and you are the only person who has ever shopped there. Every play is
stock. Each tab is a corner of the shop, and every fact is written on something a record shop really has:
a receipt, a year planner, a poster, a price sticker, a cassette label, a till, a "back in stock" sign.

Version 2 drew the whole shop live in 3D. It worked, but live 3D in a browser looks flat, and the numbers
were lost behind it. Version 3 keeps live 3D for the one place where handling things is the point, the
record crate in Music, and makes everything else as pictures and print.

## How the rooms are made

- Each room is a still, path-traced in Blender: real light, soft shadows, real materials. One wide
  version and one tall version for phones.
- Signs, sleeves, calendar pages and the TV screen are left blank in the picture. `src/shop/scenes.json`
  holds where their corners are, and the page lays your own covers and numbers there in perspective, with
  the picture's own light and shadow over the top.
- The cat has six poses. It blinks, twitches an ear, watches the pointer and can be stroked.
- To change a room: edit `art/sets.py`, render it in Blender, then run `art/pack.py` on the folder of new renders. Rooms with no new render keep the pictures they have.

## Rules

1. **One thing to read at a time.** A big number, one plain sentence, then the detail.
2. **Say it as an object.** If a fact cannot be a thing in the shop, it is probably not a good fact yet.
3. **Every tab has its own wallpaper.** Same record-groove pattern, its own colours.
4. **Honest numbers.** Bars, stacks, dots and shelves are in proportion. "One record is one play in a
   hundred" means exactly that. How plays are counted is written on the page.
5. **Things move the way they would.** A receipt prints, a calendar page tears, a needle drops. Nothing
   floats about for the sake of it, and it all stays still if the device asks for less motion.
6. **Sound follows what you see.** Off until asked for. Real recordings of paper, tape, a till and a cat.
   Never two at once, never on a timer.
7. **Plain words.** Tabs are called what they are.
8. **Everything is also text**, and works from the keyboard.
9. **Always a way back.** Choosing a tab opens it at the top. Pressing something that takes you elsewhere
   leaves a yellow cloakroom ticket at the top left, which puts you back exactly where you were.
10. **Nothing straight onto the cork.** Numbers and labels go on paper, a sticker or a price label. Plain
   text on a painted wall should aim for 4.5 to 1. The mustard wall takes dark ink, the others take cream.
11. **Bring people back kindly.** One parcel a day. A missed day costs nothing, and nothing counts down.

## Type

- **Dela Gothic One** for signs and big numbers.
- **Archivo** for facts.
- **Shantell Sans** for anything the shop wrote by hand.
- **Share Tech Mono** for receipts and price stickers.

## Tabs

| Tab | Colour | At the top | What is in it |
|---|---|---|---|
| Overview | teal | the counter, the cat and the record player | receipt, first and latest play, noticeboard, every week on one shelf |
| Now spinning | avocado green and orange | the listening corner: one big deck, a lamp box, the last three sleeves | what is on now, what your file knows about it, today's list, the two halves explained, how to connect, a link for friends |
| Today | pink | today's parcel, tied with string | your own parcel, everyone's parcel, this date in other years, stamp card, one you forgot |
| Days | red | the tear-off calendar | the day in full, year planner, opening hours, busiest and quietest |
| Years | purple | shelves, one box a year | poster for every year, top five league table |
| Music | blue | the crate you can flick through | top 40, new to you, what you finish, which section you shop in |
| Places | green | the travel desk | map, a cassette for every trip |
| Habits | mustard | the till | skips, how plays begin and end, shuffle, after hours, devices, records, longest sittings |
| Stories | plum | the poster wall | the obsession, stuck in the groove, back in stock, missing, closed, time card |
| Games | dark blue and pink | the back room TV | higher or lower, name it, drop the needle, in that order, challenge a friend |
| Share | sea blue | the print counter | five pictures to save, a shop window link, a mixtape link, games to send |
| Your file (from the foot of the page) | cardboard brown | the stockroom | how to order a new file, topping up, a copy to keep |

## Keeping it up to date

- Spotify's download page offers three boxes. Only **Extended streaming history** is wanted. Account data
  covers the past year and has no countries, devices or skips. Technical log has no music in it.
- A newer file replaces the older one. An older file is ignored, and the page says so. A one-year file
  dropped into a full archive only adds the plays that are missing.
- After 45 days the shop suggests ordering a new file. "I asked today" remembers the date on this device.
- Between files, somebody who already keeps a ListenBrainz diary can type its user name, and new plays are
  fetched once a day. Nothing is fetched unless a name has been typed.
- "Save a copy" makes one small `.archive` file that opens on another device.

## Sharing

- Pictures are drawn on the device. Nothing is uploaded.
- A shop window link and a tape link hold everything inside the link itself, after the `#`, which browsers
  do not send to the server. Whoever has the link can read it.
- Everybody gets the same parcel on the same day. The list is in `src/data/shared.js`.

## Where things come from

- The archive is read in the browser and never uploaded. It is remembered on the device.
- Covers, clips, genre and song length: Apple's search, and Spotify's public cover lookup for the gaps.
  Only artist and song names are sent. Both can be switched off.
- New plays, if a user name is typed: ListenBrainz.
- Example archive: an invented listener. No real person's history ships with the site.
- Models and surfaces from Poly Haven, sounds from BigSoundBank and Kenney. All free to use.

## The file and the diary
Two sources, and it must always be clear which one is talking. Orange tags are live (ListenBrainz), blue tags are from the Spotify file. Never swap them.

- The file wins for every day it covers. The diary only fills the days after it. `renew()` (Extended file) and `addYear()` (one-year file) in `src/data/restock.js` do this, and keep plays that come after the file. Diary plays carry the `F_DIARY` mark, so a one-year file is never called a diary.
- A gap between the file and the first diary play is shown as blank days, and any play count then says "at least".
- ListenBrainz stamps a song copied from Spotify at its end, and most other players at the start. `playsOf()` in `src/data/live.js` puts both on the same footing. Listening time from the diary is worked out, not measured.
- A song counts as the same one by Spotify's number, then by title and anyone credited. A remaster is a different song on the shelves, but is never called new to you.
- `src/net/live.js` asks what is on every 15 seconds while something plays, every 25 when not, and stops when the page is out of sight. It slows down when ListenBrainz does not answer.
- What is on can be a little behind, and can linger after a pause. Say so, and never show a countdown.
- `#n=name` opens somebody's record player with no file and no account.
- The example listener's deck is labelled Pretend.
- Every room with a record player uses `put_deck()`. The arm has to be a child of the deck, or it stays behind when the deck moves.
