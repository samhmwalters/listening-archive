// An invented listener. The songs are real; the person, and every play, is made up from a fixed seed.
import { Builder } from './engine.js';
const L = `Fleetwood Mac|Rumours|Dreams;Go Your Own Way;The Chain;Never Going Back Again;Don't Stop
Radiohead|In Rainbows|Weird Fishes / Arpeggi;Reckoner;Nude;Jigsaw Falling Into Place;House of Cards
Radiohead|OK Computer|Karma Police;No Surprises;Let Down;Paranoid Android
Tame Impala|Currents|The Less I Know The Better;Let It Happen;Eventually;New Person, Same Old Mistakes
Frank Ocean|Blonde|Nights;Pink + White;Ivy;Self Control;White Ferrari
Kendrick Lamar|good kid, m.A.A.d city|Money Trees;Bitch, Don't Kill My Vibe;Swimming Pools (Drank)
Kendrick Lamar|To Pimp A Butterfly|Alright;King Kunta;These Walls
Arctic Monkeys|AM|Do I Wanna Know?;R U Mine?;505;Why'd You Only Call Me When You're High?
Daft Punk|Discovery|One More Time;Digital Love;Harder, Better, Faster, Stronger;Something About Us
Daft Punk|Random Access Memories|Get Lucky;Instant Crush;Giorgio by Moroder
Phoebe Bridgers|Punisher|Kyoto;Garden Song;I Know The End;Chinese Satellite
Bon Iver|For Emma, Forever Ago|Skinny Love;Holocene;re: stacks;Flume
The Strokes|Is This It|Last Nite;Someday;Hard To Explain;Is This It
Stevie Wonder|Songs in the Key of Life|Sir Duke;I Wish;As;Isn't She Lovely
Stevie Wonder|Talking Book|Superstition;You Are the Sunshine of My Life
Khruangbin|Con Todo El Mundo|Maria Tambien;Evan Finds the Third Room;August 10;Friday Morning
Little Simz|Sometimes I Might Be Introvert|Woman;Introvert;Point and Kill;Two Worlds Apart
Loyle Carner|Not Waving, But Drowning|Ottolenghi;Loose Ends;Ice Water;You Don't Know
Bicep|Isles|Apricots;Atlas;Saku;Sundial
Bicep|Bicep|Glue;Opal;Aura
Four Tet|There Is Love in You|Angel Echoes;Love Cry;Sing;She Just Likes to Fight
Jamie xx|In Colour|Gosh;Loud Places;Girl;Obvs
Beyoncé|RENAISSANCE|CUFF IT;ALIEN SUPERSTAR;BREAK MY SOUL;VIRGO'S GROOVE
SZA|SOS|Kill Bill;Snooze;Good Days;Nobody Gets Me
Charli xcx|BRAT|360;Von dutch;Apple;Everything is romantic;Club classics
Mitski|Be the Cowboy|Nobody;Washing Machine Heart;Geyser
Mitski|The Land Is Inhospitable and So Are We|My Love Mine All Mine;Heaven;Bug Like an Angel
Nina Simone|Pastel Blues|Sinnerman;Be My Husband;Strange Fruit
Miles Davis|Kind Of Blue|So What;Blue in Green;Freddie Freeloader;All Blues
Bill Evans|Waltz For Debby|My Foolish Heart;Waltz for Debby;Some Other Time
Max Richter|Sleep|Dream 3 (in the midst of my life);Path 5 (delta)
Nils Frahm|All Melody|Says;My Friend the Forest;All Melody
Big Thief|U.F.O.F.|Cattails;Orange;UFOF
Big Thief|Dragon New Warm Mountain I Believe in You|Simulation Swarm;Change;Certainty;Little Things
Fontaines D.C.|Skinty Fia|Jackie Down the Line;I Love You;Roman Holiday
Fontaines D.C.|Romance|Starburster;Favourite;In the Modern World
IDLES|Joy as an Act of Resistance.|Danny Nedelko;Never Fight a Man With a Perm;Colossus
Wet Leg|Wet Leg|Chaise Longue;Wet Dream;Ur Mum
Caribou|Suddenly|Home;Never Come Back;You and I
Caribou|Swim|Odessa;Sun
Talking Heads|Remain In Light|Once in a Lifetime;Born Under Punches (The Heat Goes On);Crosseyed and Painless
Talking Heads|Speaking in Tongues|This Must Be the Place (Naive Melody);Burning Down the House
David Bowie|"Heroes"|"Heroes";Sound and Vision;Blackout
David Bowie|The Rise and Fall of Ziggy Stardust|Starman;Five Years;Moonage Daydream;Suffragette City
Kate Bush|Hounds of Love|Running Up That Hill (A Deal With God);Cloudbusting;Hounds of Love;The Big Sky
ABBA|Arrival|Dancing Queen;Knowing Me, Knowing You;Money, Money, Money
Olivia Dean|Messy|Dive;The Hardest Part;UFO;Carmen
Raye|My 21st Century Blues|Escapism.;The Thrill Is Gone.;Oscar Winning Tears.
Chappell Roan|The Rise and Fall of a Midwest Princess|Good Luck, Babe!;Pink Pony Club;HOT TO GO!;Red Wine Supernova
Vampire Weekend|Modern Vampires of the City|Step;Ya Hey;Diane Young;Hannah Hunt
LCD Soundsystem|Sound of Silver|All My Friends;Someone Great;North American Scum
Gorillaz|Demon Days|Feel Good Inc.;DARE;Dirty Harry;El Mañana
Gorillaz|Plastic Beach|On Melancholy Hill;Stylo;Empire Ants
Erykah Badu|Baduizm|On & On;Next Lifetime;Appletree
D'Angelo|Voodoo|Untitled (How Does It Feel);Spanish Joint;Feel Like Makin' Love
Solange|A Seat at the Table|Cranes in the Sky;Don't Touch My Hair;Losing You
Tyler, The Creator|IGOR|EARFQUAKE;I THINK;NEW MAGIC WAND;A BOY IS A GUN*
Tyler, The Creator|Flower Boy|See You Again;911 / Mr. Lonely;Boredom
Dua Lipa|Future Nostalgia|Levitating;Don't Start Now;Physical;Hallucinate
Lorde|Melodrama|Green Light;Supercut;Ribs;The Louvre
Sufjan Stevens|Carrie & Lowell|Should Have Known Better;Fourth of July;Death with Dignity
Joni Mitchell|Blue|A Case of You;River;Carey;California
Nick Drake|Pink Moon|Pink Moon;Place To Be;Things Behind The Sun
Burial|Untrue|Archangel;Ghost Hardware;Near Dark
Aphex Twin|Selected Ambient Works 85-92|Xtal;Ageispolis;Heliosphan
Rosalía|MOTOMAMI|SAOKO;CANDY;BIZCOCHITO;HENTAI
Bad Bunny|Un Verano Sin Ti|Tití Me Preguntó;Me Porto Bonito;Efecto;Ojitos Lindos
Portishead|Dummy|Glory Box;Roads;Sour Times
Massive Attack|Mezzanine|Teardrop;Angel;Inertia Creeps`;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function makeExample() {
  const R = rng(20261), b = new Builder(), cat = L.split('\n').map((l, i) => { const [a, al, s] = l.split('|'); return { a, al, s: s.split(';'), i }; });
  const T0 = Date.UTC(2018, 8, 3) / 1000, DAYS = 2990, trips = [[330, 9, 'PT'], [700, 6, 'DE'], [1180, 16, 'JP'], [1560, 10, 'MX'], [1905, 5, 'FR'], [2290, 21, 'AU'], [2660, 8, 'ES'], [2901, 4, 'IS']];
  // each artist drifts in and out of favour; now and then one song takes over completely
  const taste = cat.map(() => ({ from: Math.pow(R(), 1.15) * DAYS * .9 - 260, peak: 120 + R() * 500, w: .25 + Math.pow(R(), 3) * 3.2, stay: R() < .35 ? .0004 : .03 + R() * .14 })), crazes = Array.from({ length: 34 }, () => { const c = Math.floor(R() * cat.length); return { c, s: Math.floor(R() * cat[c].s.length), d: Math.floor(R() * DAYS), n: 8 + R() * 22, p: .05 + R() * .11 }; });
  const pl = d => d < 900 ? (R() < .8 ? 'ios' : 'OS X 13') : d < 1700 ? (R() < .6 ? 'ios' : R() < .7 ? 'Partner sonos_ppc' : 'OS X 13') : (R() < .5 ? 'android' : R() < .6 ? 'OS X 14' : 'Partner sonos_ppc');
  for (let d = 0; d < DAYS; d++) {
    if ((d > 1010 && d < 1052) || R() < .055) continue; const wd = (d + 1) % 7, trip = trips.find(t => d >= t[0] && d < t[0] + t[1]), cc = trip ? trip[2] : 'GB', base = 12 + 9 * Math.sin(d / 365 * 6.28 + 1) + d / 420 + (wd > 4 ? 7 : 0) + (trip ? 9 : 0); let n = Math.max(1, Math.round(base * (.3 + 1.5 * R()) + (R() < .02 ? 70 : 0)));
    const wt = cat.map((c, i) => { const t = taste[i], x = d - t.from; return x < 0 ? 0 : t.w * (Math.exp(-Math.pow((x - t.peak * .3) / t.peak, 2)) + t.stay); }), sum = wt.reduce((a, x) => a + x, 0), hot = crazes.filter(c => d >= c.d && d < c.d + c.n);
    const starts = wd > 4 ? [10.5, 15, 20.5] : [7.4, 12.6, 17.5, 21]; let block = null;
    while (n > 0) {
      let t = T0 + d * 86400 + (starts[Math.floor(R() * starts.length)] + (R() - .5) * 2.4 + (R() < .04 ? 5 : 0)) * 3600, k = Math.min(n, 3 + Math.floor(R() * 14)); n -= k; const shuffle = R() < .45, p = pl(d);
      while (k-- > 0) {
        let ci, si; const h = hot.find(c => R() < c.p); if (h) { ci = h.c; si = h.s; } else { if (block === null || R() < .3) { let r = R() * sum; ci = 0; while (ci < wt.length - 1 && (r -= wt[ci]) > 0) ci++; block = ci; } else ci = block; si = Math.floor(Math.pow(R(), 1.5) * cat[ci].s.length); }
        const c = cat[ci], full = 170000 + ((ci * 37 + si * 91) % 160) * 1000; let skip = R() < .3 ? 1 + Math.floor(R() * 3) : 0;
        while (skip-- > 0) { const x = cat[Math.floor(R() * cat.length)], ms = 1200 + R() * 16000; t += ms / 1000; row(t, ms, x, Math.floor(R() * x.s.length), 'fwdbtn', 'fwdbtn'); }
        const done = R() < .68, ms = done ? full : 32000 + R() * (full - 40000); t += ms / 1000 + 1; row(t, ms, c, si, R() < .2 ? 'clickrow' : 'trackdone', done ? 'trackdone' : R() < .7 ? 'fwdbtn' : 'endplay');
        function row(t, ms, c, si, rs, re) { b.extendedRow({ ts: new Date(t * 1000).toISOString(), platform: p, ms_played: Math.round(ms), conn_country: cc, master_metadata_track_name: c.s[si], master_metadata_album_artist_name: c.a, master_metadata_album_album_name: c.al, spotify_track_uri: null, reason_start: rs, reason_end: re, shuffle, offline: trip && R() < .2, incognito_mode: false }, false); }
      }
    }
  }
  return b.build();
}
