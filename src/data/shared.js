// The songs that can turn up in everyone's parcel. Artist|from|section|title year;title year
// The year is when the song first came out, on a single or an album.
const L = `Queen|UK|Rock|Bohemian Rhapsody 1975;Don't Stop Me Now 1978;Somebody to Love 1976;I Want to Break Free 1984
The Beatles|UK|Rock|Here Comes the Sun 1969;Hey Jude 1968;Let It Be 1970;Yesterday 1965;Come Together 1969
ABBA|Sweden|Pop|Dancing Queen 1976;Mamma Mia 1975;The Winner Takes It All 1980
Fleetwood Mac|UK|Rock|Dreams 1977;The Chain 1977;Everywhere 1987;Landslide 1975
Michael Jackson|US|Pop|Billie Jean 1982;Beat It 1982;Man in the Mirror 1987
Whitney Houston|US|Pop|I Wanna Dance with Somebody (Who Loves Me) 1987;I Will Always Love You 1992;How Will I Know 1985
Prince|US|Pop|Purple Rain 1984;When Doves Cry 1984;Kiss 1986;Raspberry Beret 1985
David Bowie|UK|Rock|"Heroes" 1977;Let's Dance 1983;Life on Mars? 1971;Starman 1972;Space Oddity 1969
Elton John|UK|Pop|Tiny Dancer 1971;Rocket Man 1972;I'm Still Standing 1983;Your Song 1970
Stevie Wonder|US|Soul|Superstition 1972;Sir Duke 1976;Isn't She Lovely 1976
Marvin Gaye|US|Soul|What's Going On 1971;Let's Get It On 1973;Sexual Healing 1982
Bill Withers|US|Soul|Ain't No Sunshine 1971;Lovely Day 1977;Lean on Me 1972
Aretha Franklin|US|Soul|Respect 1967;I Say a Little Prayer 1968;Think 1968
Earth, Wind & Fire|US|Soul|September 1978;Boogie Wonderland 1979;Let's Groove 1981
Bob Marley & The Wailers|Jamaica|Reggae|Three Little Birds 1977;Is This Love 1978;Jamming 1977;Could You Be Loved 1980
Toto|US|Rock|Africa 1982;Hold the Line 1978
Eurythmics|UK|Pop|Sweet Dreams (Are Made of This) 1983
Tears for Fears|UK|Pop|Everybody Wants to Rule the World 1985;Shout 1984;Mad World 1982
Kate Bush|UK|Pop|Running Up That Hill 1985;Wuthering Heights 1978;Babooshka 1980
The Police|UK|Rock|Every Breath You Take 1983;Roxanne 1978;Message in a Bottle 1979
Talking Heads|US|Rock|Once in a Lifetime 1980;This Must Be the Place 1983;Psycho Killer 1977
Blondie|US|Rock|Heart of Glass 1978;Call Me 1980;One Way or Another 1978
The Cure|UK|Indie|Just Like Heaven 1987;Friday I'm in Love 1992;Boys Don't Cry 1979
The Smiths|UK|Indie|There Is a Light That Never Goes Out 1986;This Charming Man 1983
New Order|UK|Dance|Blue Monday 1983;Bizarre Love Triangle 1986
Joy Division|UK|Indie|Love Will Tear Us Apart 1980
Bruce Springsteen|US|Rock|Born to Run 1975;Dancing in the Dark 1984;I'm on Fire 1984
Journey|US|Rock|Don't Stop Believin' 1981
Bon Jovi|US|Rock|Livin' on a Prayer 1986;It's My Life 2000
Guns N' Roses|US|Rock|Sweet Child O' Mine 1987;November Rain 1991
AC/DC|Australia|Rock|Back in Black 1980;Thunderstruck 1990;Highway to Hell 1979
Nirvana|US|Rock|Smells Like Teen Spirit 1991;Come as You Are 1991;Heart-Shaped Box 1993
Red Hot Chili Peppers|US|Rock|Under the Bridge 1991;Californication 1999;Scar Tissue 1999
Radiohead|UK|Indie|Creep 1992;Karma Police 1997;No Surprises 1997;Weird Fishes / Arpeggi 2007
Oasis|UK|Rock|Wonderwall 1995;Champagne Supernova 1995;Live Forever 1994;Don't Look Back in Anger 1995
Blur|UK|Indie|Song 2 1997;Parklife 1994;Girls & Boys 1994
Pulp|UK|Indie|Common People 1995;Disco 2000 1995
The Verve|UK|Rock|Bitter Sweet Symphony 1997
Spice Girls|UK|Pop|Wannabe 1996;Spice Up Your Life 1997
Britney Spears|US|Pop|...Baby One More Time 1998;Toxic 2003;Gimme More 2007
Robbie Williams|UK|Pop|Angels 1997;Rock DJ 2000
Natalie Imbruglia|Australia|Pop|Torn 1997
The Cranberries|Ireland|Indie|Linger 1993;Dreams 1992;Zombie 1994
U2|Ireland|Rock|With or Without You 1987;Beautiful Day 2000;One 1991
Sinéad O'Connor|Ireland|Pop|Nothing Compares 2 U 1990
Fugees|US|Hip-hop|Killing Me Softly With His Song 1996;Ready or Not 1996
Ms. Lauryn Hill|US|Soul|Doo Wop (That Thing) 1998;Ex-Factor 1998
TLC|US|Soul|No Scrubs 1999;Waterfalls 1994
Destiny's Child|US|Soul|Say My Name 1999;Survivor 2001
Beyoncé|US|Pop|Crazy in Love 2003;Halo 2008;Love On Top 2011;CUFF IT 2022;TEXAS HOLD 'EM 2024
Outkast|US|Hip-hop|Hey Ya! 2003;Ms. Jackson 2000;Roses 2003
Dr. Dre|US|Hip-hop|Still D.R.E. 1999;The Next Episode 1999
The Notorious B.I.G.|US|Hip-hop|Juicy 1994;Hypnotize 1997;Big Poppa 1994
Eminem|US|Hip-hop|Lose Yourself 2002;Stan 2000;Without Me 2002;The Real Slim Shady 2000
50 Cent|US|Hip-hop|In Da Club 2003
JAY-Z|US|Hip-hop|Empire State Of Mind 2009;99 Problems 2003
Kendrick Lamar|US|Hip-hop|Alright 2015;HUMBLE. 2017;Money Trees 2012;Not Like Us 2024
Drake|Canada|Hip-hop|Hotline Bling 2015;One Dance 2016;Passionfruit 2017;God's Plan 2018
The Weeknd|Canada|Pop|Blinding Lights 2019;Can't Feel My Face 2015;Starboy 2016;Save Your Tears 2020
Missy Elliott|US|Hip-hop|Work It 2002;Get Ur Freak On 2001
Stormzy|UK|Hip-hop|Vossi Bop 2019;Big For Your Boots 2017
Dave|UK|Hip-hop|Location 2019;Starlight 2022
Little Simz|UK|Hip-hop|Woman 2021;Gorilla 2022
Daft Punk|France|Dance|One More Time 2000;Around the World 1997;Get Lucky 2013;Harder, Better, Faster, Stronger 2001
Stardust|France|Dance|Music Sounds Better with You 1998
Modjo|France|Dance|Lady (Hear Me Tonight) 2000
Justice|France|Dance|D.A.N.C.E. 2007
Faithless|UK|Dance|Insomnia 1995
The Chemical Brothers|UK|Dance|Hey Boy Hey Girl 1999;Go 2015
Fatboy Slim|UK|Dance|Praise You 1998;Right Here, Right Now 1998;The Rockafeller Skank 1998
Basement Jaxx|UK|Dance|Where's Your Head At 2001;Red Alert 1999
Massive Attack|UK|Dance|Teardrop 1998;Unfinished Sympathy 1991
Portishead|UK|Indie|Glory Box 1994
Röyksopp|Norway|Dance|Eple 2001;What Else Is There? 2005
Robyn|Sweden|Pop|Dancing On My Own 2010;With Every Heartbeat 2007
Avicii|Sweden|Dance|Levels 2011;Wake Me Up 2013
Swedish House Mafia|Sweden|Dance|Don't You Worry Child 2012
Calvin Harris|UK|Dance|Feel So Close 2011;Summer 2014
Disclosure|UK|Dance|Latch 2012;You & Me 2013
Kylie Minogue|Australia|Pop|Can't Get You Out of My Head 2001;Padam Padam 2023;Spinning Around 2000
Madonna|US|Pop|Like a Prayer 1989;Vogue 1990;Into the Groove 1985;Hung Up 2005
Cher|US|Pop|Believe 1998;If I Could Turn Back Time 1989
Lady Gaga|US|Pop|Bad Romance 2009;Poker Face 2008;Abracadabra 2025
Rihanna|Barbados|Pop|Umbrella 2007;We Found Love 2011;Diamonds 2012
Shakira|Colombia|Pop|Whenever, Wherever 2001;Hips Don't Lie 2006
Daddy Yankee|Puerto Rico|Pop|Gasolina 2004
Luis Fonsi|Puerto Rico|Pop|Despacito 2017
Rosalía|Spain|Pop|SAOKO 2022;MALAMENTE 2018
Amy Winehouse|UK|Soul|Back to Black 2006;Rehab 2006;Tears Dry On Their Own 2006
Adele|UK|Pop|Rolling in the Deep 2010;Someone Like You 2011;Hello 2015;Easy On Me 2021
Ed Sheeran|UK|Pop|Shape of You 2017;Thinking Out Loud 2014;The A Team 2011
Florence + The Machine|UK|Indie|Dog Days Are Over 2008;Shake It Out 2011
Coldplay|UK|Rock|Yellow 2000;Viva la Vida 2008;Fix You 2005;The Scientist 2002;Clocks 2002
The Killers|US|Rock|Mr. Brightside 2003;Human 2008;When You Were Young 2006
The Strokes|US|Indie|Last Nite 2001;Reptilia 2003;Someday 2001
The White Stripes|US|Rock|Seven Nation Army 2003
Arctic Monkeys|UK|Indie|Do I Wanna Know? 2013;I Bet You Look Good On The Dancefloor 2005;505 2007;Fluorescent Adolescent 2007
Franz Ferdinand|UK|Indie|Take Me Out 2004
Gorillaz|UK|Indie|Feel Good Inc. 2005;Clint Eastwood 2001;On Melancholy Hill 2010
Arcade Fire|Canada|Indie|Wake Up 2004
MGMT|US|Indie|Electric Feel 2007;Little Dark Age 2017
Empire of the Sun|Australia|Dance|Walking on a Dream 2008
Tame Impala|Australia|Indie|The Less I Know The Better 2015;Let It Happen 2015;Feels Like We Only Go Backwards 2012
Lorde|New Zealand|Pop|Royals 2013;Green Light 2017;Ribs 2013
Crowded House|Australia|Rock|Don't Dream It's Over 1986;Weather with You 1991
Men At Work|Australia|Rock|Down Under 1981
INXS|Australia|Rock|Need You Tonight 1987;Never Tear Us Apart 1987
Frank Ocean|US|Soul|Pink + White 2016;Thinkin Bout You 2012;Nights 2016
SZA|US|Soul|Kill Bill 2022;Good Days 2020;Snooze 2022
Solange|US|Soul|Cranes in the Sky 2016
Tyler, The Creator|US|Hip-hop|See You Again 2017;EARFQUAKE 2019
Childish Gambino|US|Soul|Redbone 2016;This Is America 2018
Bruno Mars|US|Pop|Just the Way You Are 2010;Locked Out of Heaven 2012;24K Magic 2016
Mark Ronson|UK|Pop|Uptown Funk 2014
Pharrell Williams|US|Pop|Happy 2013
Justin Timberlake|US|Pop|Cry Me a River 2002;SexyBack 2006;Mirrors 2013
Nelly Furtado|Canada|Pop|Maneater 2006;I'm Like a Bird 2000
Carly Rae Jepsen|Canada|Pop|Call Me Maybe 2011;Run Away With Me 2015
Alanis Morissette|Canada|Rock|Ironic 1995;You Oughta Know 1995
Shania Twain|Canada|Folk and country|Man! I Feel Like a Woman! 1997;That Don't Impress Me Much 1997
Joni Mitchell|Canada|Folk and country|A Case of You 1971;Big Yellow Taxi 1970;River 1971
Leonard Cohen|Canada|Folk and country|Suzanne 1967;Hallelujah 1984
Dolly Parton|US|Folk and country|Jolene 1973;9 to 5 1980
Johnny Cash|US|Folk and country|Ring of Fire 1963;Hurt 2002
John Denver|US|Folk and country|Take Me Home, Country Roads 1971
Simon & Garfunkel|US|Folk and country|Mrs. Robinson 1968;Bridge Over Troubled Water 1970;The Boxer 1969
Bob Dylan|US|Folk and country|Like a Rolling Stone 1965;Blowin' in the Wind 1963;Knockin' on Heaven's Door 1973
Nick Drake|UK|Folk and country|Pink Moon 1972;Northern Sky 1971
Tracy Chapman|US|Folk and country|Fast Car 1988
Noah Kahan|US|Folk and country|Stick Season 2022
Taylor Swift|US|Pop|Love Story 2008;Shake It Off 2014;Cruel Summer 2019;Anti-Hero 2022;cardigan 2020
Phoebe Bridgers|US|Indie|Motion Sickness 2017;Kyoto 2020
Mitski|US|Indie|Nobody 2018;My Love Mine All Mine 2023;Washing Machine Heart 2018
Bon Iver|US|Indie|Holocene 2011;Skinny Love 2007
Vampire Weekend|US|Indie|A-Punk 2008;Oxford Comma 2008
Wet Leg|UK|Indie|Chaise Longue 2021
Fontaines D.C.|Ireland|Indie|Starburster 2024;Favourite 2024
Hozier|Ireland|Indie|Take Me to Church 2013;Too Sweet 2024
Billie Eilish|US|Pop|bad guy 2019;BIRDS OF A FEATHER 2024;everything i wanted 2019
Olivia Rodrigo|US|Pop|drivers license 2021;good 4 u 2021;vampire 2023
Sabrina Carpenter|US|Pop|Espresso 2024;Please Please Please 2024
Chappell Roan|US|Pop|Pink Pony Club 2020;Good Luck, Babe! 2024;HOT TO GO! 2023
Charli xcx|UK|Pop|360 2024;Boom Clap 2014
Dua Lipa|UK|Pop|Don't Start Now 2019;Levitating 2020;New Rules 2017;Houdini 2023
Harry Styles|UK|Pop|As It Was 2022;Watermelon Sugar 2019;Sign of the Times 2017
One Direction|UK|Pop|What Makes You Beautiful 2011;Story of My Life 2013
RAYE|UK|Pop|Escapism. 2022
Ariana Grande|US|Pop|thank u, next 2018;7 rings 2019;Into You 2016
Katy Perry|US|Pop|Teenage Dream 2010;Firework 2010
Miley Cyrus|US|Pop|Flowers 2023;Wrecking Ball 2013;Party In The U.S.A. 2009
Lana Del Rey|US|Pop|Video Games 2011;Summertime Sadness 2012
Doja Cat|US|Pop|Say So 2019;Paint The Town Red 2023
Lizzo|US|Pop|Juice 2019;About Damn Time 2022
LCD Soundsystem|US|Dance|All My Friends 2007;Dance Yrself Clean 2010
Jamie xx|UK|Dance|Loud Places 2015;Gosh 2015
Bicep|UK|Dance|Glue 2017;Apricots 2020
Donna Summer|US|Dance|I Feel Love 1977;Hot Stuff 1979
Bee Gees|UK|Dance|Stayin' Alive 1977;How Deep Is Your Love 1977
CHIC|US|Dance|Le Freak 1978;Good Times 1979
Gloria Gaynor|US|Dance|I Will Survive 1978
The Beach Boys|US|Pop|God Only Knows 1966;Good Vibrations 1966;Wouldn't It Be Nice 1966
The Rolling Stones|UK|Rock|Paint It, Black 1966;Gimme Shelter 1969;(I Can't Get No) Satisfaction 1965
Led Zeppelin|UK|Rock|Stairway to Heaven 1971;Whole Lotta Love 1969
Pink Floyd|UK|Rock|Wish You Were Here 1975;Comfortably Numb 1979
Eagles|US|Rock|Hotel California 1976;Take It Easy 1972
Lou Reed|US|Rock|Walk on the Wild Side 1972;Perfect Day 1972
The Supremes|US|Soul|You Can't Hurry Love 1966;Baby Love 1964
The Jackson 5|US|Soul|I Want You Back 1969;ABC 1970
The Temptations|US|Soul|My Girl 1964;Papa Was a Rollin' Stone 1972
Nina Simone|US|Soul|Feeling Good 1965;Sinnerman 1965
Etta James|US|Soul|At Last 1960
Elvis Presley|US|Rock|Suspicious Minds 1969;Jailhouse Rock 1957;Can't Help Falling in Love 1961
Chuck Berry|US|Rock|Johnny B. Goode 1958
Roy Orbison|US|Rock|Oh, Pretty Woman 1964;You Got It 1989
Linkin Park|US|Rock|In the End 2000;Numb 2003
Evanescence|US|Rock|Bring Me To Life 2003
blink-182|US|Rock|All The Small Things 1999;I Miss You 2003
Green Day|US|Rock|Basket Case 1994;Boulevard of Broken Dreams 2004
Foo Fighters|US|Rock|Everlong 1997;Best of You 2005;Learn to Fly 1999
My Chemical Romance|US|Rock|Welcome to the Black Parade 2006;Helena 2004
Paramore|US|Rock|Misery Business 2007;Still Into You 2013
Rage Against The Machine|US|Rock|Killing in the Name 1992
Metallica|US|Rock|Enter Sandman 1991;Nothing Else Matters 1991
No Doubt|US|Rock|Don't Speak 1995
Sade|UK|Soul|Smooth Operator 1984;No Ordinary Love 1992;By Your Side 2000
Seal|UK|Soul|Kiss from a Rose 1994
George Michael|UK|Pop|Careless Whisper 1984;Faith 1987
Wham!|UK|Pop|Wake Me Up Before You Go-Go 1984;Last Christmas 1984
Soul II Soul|UK|Soul|Back to Life 1989
Sister Sledge|US|Dance|We Are Family 1979;He's the Greatest Dancer 1979
PSY|South Korea|Pop|Gangnam Style 2012
BTS|South Korea|Pop|Dynamite 2020
NewJeans|South Korea|Pop|Super Shy 2023;Ditto 2022
Wizkid|Nigeria|Afrobeats|Essence 2020
Rema|Nigeria|Afrobeats|Calm Down 2022
Burna Boy|Nigeria|Afrobeats|Last Last 2022;Ye 2018
Tyla|South Africa|Afrobeats|Water 2023
Phoenix|France|Indie|1901 2009;Lisztomania 2009
Air|France|Dance|Sexy Boy 1998
Stromae|Belgium|Dance|Alors on danse 2009;Papaoutai 2013
Kraftwerk|Germany|Dance|The Model 1978;Autobahn 1974
Nena|Germany|Pop|99 Luftballons 1983
Björk|Iceland|Pop|Army of Me 1995;Hyperballad 1995;Human Behaviour 1993
Of Monsters and Men|Iceland|Indie|Little Talks 2011
The Cardigans|Sweden|Pop|Lovefool 1996
Ace of Base|Sweden|Pop|The Sign 1993
First Aid Kit|Sweden|Folk and country|Emmylou 2012;My Silver Lining 2014
José González|Sweden|Folk and country|Heartbeats 2003
Laufey|Iceland|Pop|From The Start 2023`;
export const SHARED = L.split('\n').flatMap(l => { const [a, from, kind, s] = l.split('|'); return s.split(';').map(x => ({ t: x.slice(0, -5), a, y: +x.slice(-4), from, kind })); });
