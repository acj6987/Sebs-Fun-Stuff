// ============================================================
// Seb's Space Explorer — the data
// Every place we've explored: planets, moons, dwarf planets,
// comets, deep space — with moon counts, facts, and whether
// animals could live there.
// ============================================================

const CATEGORIES = {
  sun:   { label: "Our Star",                  blurb: "The Sun — the giant ball of burning gas that everything in the Solar System orbits around." },
  rocky: { label: "Rocky Planets",             blurb: "The four small, solid planets closest to the Sun. You could stand on all of them (though you really wouldn't want to on Venus)." },
  giant: { label: "Gas & Ice Giants",          blurb: "The four enormous outer planets. They have no solid surface to land on — your spaceship would just sink in forever." },
  moon:  { label: "Amazing Moons",             blurb: "Some of the most exciting places in the Solar System aren't planets at all — they're moons, and a few might even hide alien oceans." },
  dwarf: { label: "Dwarf Planets",             blurb: "Small round worlds that orbit the Sun but share their neighbourhood with other objects. Pluto is the most famous one." },
  small: { label: "Asteroids, Comets & the Edge", blurb: "Space rocks, ice balls with glowing tails, and the mysterious frozen edges of our Solar System." },
  human: { label: "Humans & Animals in Space", blurb: "The places we've actually been — and the surprising number of animals that have been astronauts too." },
  deep:  { label: "Deep Space Discoveries",    blurb: "Beyond our Solar System: star nurseries, exploding stars, black holes, whole other galaxies and planets around other suns." }
};

const BODIES = [
  // ================= THE SUN =================
  {
    id: "sun", name: "The Sun", category: "sun",
    tagline: "Our very own star",
    art: { kind: "sun", base: ["#ffe28a", "#ff9d2e"] },
    moons: null,
    stats: [
      { label: "Type", value: "Yellow dwarf star" },
      { label: "Size", value: "1.39 million km wide — 109 Earths side by side" },
      { label: "Surface temp", value: "5,500 °C (core: 15 million °C)" },
      { label: "Age", value: "About 4.6 billion years old" }
    ],
    description: "The Sun is a gigantic ball of glowing hydrogen and helium gas. It's so big that 1.3 million Earths could fit inside it, and it holds 99.8% of all the stuff in the Solar System. Every bit of light and warmth on Earth comes from it.",
    facts: [
      "Sunlight takes 8 minutes and 20 seconds to travel from the Sun to Earth — so you always see the Sun as it was 8 minutes ago.",
      "The Sun turns 600 million tonnes of hydrogen into helium every single second.",
      "Solar flares can fling a billion tonnes of charged gas into space — when it hits Earth, we get the glowing northern lights.",
      "The Sun is halfway through its life. In about 5 billion years it will swell into a red giant bigger than Earth's orbit.",
      "Even though it's a ball of gas, the Sun 'rings' like a bell — scientists study sun-quakes to see inside it."
    ],
    life: { status: "no", title: "Could animals live here?", text: "Definitely not! The Sun is a ball of fire hotter than anything on Earth — even robot spacecraft can only get so close. NASA's Parker Solar Probe flew nearer than anything ever built and still stayed millions of kilometres away." }
  },

  // ================= ROCKY PLANETS =================
  {
    id: "mercury", name: "Mercury", category: "rocky",
    tagline: "The speedy little scorcher",
    art: { kind: "planet", base: ["#b8a890", "#6e6050"], craters: true },
    moons: 0, moonNames: [],
    stats: [
      { label: "Moons", value: "0 — none at all" },
      { label: "Distance from Sun", value: "58 million km (closest planet)" },
      { label: "Size", value: "4,880 km wide — the smallest planet" },
      { label: "Year length", value: "88 Earth days" },
      { label: "Temperature", value: "430 °C by day, −180 °C at night" }
    ],
    description: "Mercury is the smallest planet and the closest to the Sun, zipping around it faster than anything else — a whole year takes just 88 days. With almost no air to trap heat, it roasts by day and freezes solid at night.",
    facts: [
      "Mercury has the biggest day-night temperature swing of any planet: over 600 degrees!",
      "A single day on Mercury (sunrise to sunrise) lasts 176 Earth days — two whole Mercury years.",
      "It's covered in craters like our Moon, including one 1,550 km wide called the Caloris Basin.",
      "Despite being closest to the Sun, there's ice hiding in shadowy craters at its poles that never see sunlight.",
      "It's named after the speedy Roman messenger god, because it races across our sky."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No animals could survive here — by day you'd roast, by night you'd freeze, and there's no air to breathe at all. Not even the toughest Earth creature could manage it." }
  },
  {
    id: "venus", name: "Venus", category: "rocky",
    tagline: "The beautiful furnace",
    art: { kind: "planet", base: ["#f0d8a0", "#c89a50"], clouds: true },
    moons: 0, moonNames: [],
    stats: [
      { label: "Moons", value: "0 — none" },
      { label: "Distance from Sun", value: "108 million km" },
      { label: "Size", value: "12,104 km wide — almost Earth's twin in size" },
      { label: "Day length", value: "243 Earth days — longer than its year!" },
      { label: "Temperature", value: "465 °C — hot enough to melt lead" }
    ],
    description: "Venus looks like a bright, beautiful star in our evening sky, but up close it's the most hostile planet of all. Thick clouds of acid trap the Sun's heat like a giant greenhouse, making it even hotter than Mercury — the hottest planet in the Solar System.",
    facts: [
      "Venus spins backwards compared to almost every other planet — the Sun rises in the west there.",
      "A day on Venus (243 Earth days) is longer than its year (225 Earth days).",
      "The air pressure on the surface is like being 900 metres underwater — early landers were crushed in minutes.",
      "Its clouds are made of sulphuric acid, and it rains acid that evaporates before hitting the ground.",
      "Venus is the brightest natural thing in our night sky after the Moon — people have mistaken it for a UFO."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No chance — Venus would cook, crush and dissolve any animal in seconds. But here's a twist: some scientists wonder if tiny microbes could float high up in the clouds, where it's cooler. No animals though!" }
  },
  {
    id: "earth", name: "Earth", category: "rocky",
    tagline: "The only home of animals… so far",
    art: { kind: "planet", base: ["#5aa8e0", "#1d5d9e"], continents: true },
    moons: 1, moonNames: ["The Moon"],
    stats: [
      { label: "Moons", value: "1 — our Moon" },
      { label: "Distance from Sun", value: "150 million km — the perfect spot" },
      { label: "Size", value: "12,742 km wide" },
      { label: "Year length", value: "365.25 days" },
      { label: "Temperature", value: "−89 °C to 57 °C — just right for life" }
    ],
    description: "Our home! Earth is the only place in the whole universe where we know for certain that life exists. It sits in the 'Goldilocks zone' — not too hot, not too cold — with liquid water oceans, breathable air and a magnetic shield that protects every living thing.",
    facts: [
      "Earth is home to around 8.7 million species of living things — and scientists think most are still undiscovered.",
      "More than 70% of Earth is covered by ocean, and we've explored less of the deep sea than the surface of Mars.",
      "Earth is the only planet not named after a Greek or Roman god.",
      "Our planet's magnetic field deflects deadly solar particles — without it, the air could be stripped away like on Mars.",
      "Life has existed here for at least 3.7 billion years — the first animals appeared about 800 million years ago."
    ],
    life: {
      status: "yes", title: "Animals live EVERYWHERE here!",
      text: "Earth is bursting with animals — in the deepest oceans, hottest deserts, iciest poles and highest skies. Here are some champions from every zone:",
      animals: [
        { e: "🐋", n: "Blue whale", d: "Oceans — the biggest animal that has EVER lived, bigger than any dinosaur" },
        { e: "🐙", n: "Octopus", d: "Deep sea — has three hearts and blue blood" },
        { e: "🦁", n: "Lion", d: "African savannah — a roar you can hear 8 km away" },
        { e: "🐘", n: "Elephant", d: "Grasslands — the biggest land animal alive today" },
        { e: "🦅", n: "Peregrine falcon", d: "Skies — dives at over 300 km/h, the fastest animal on Earth" },
        { e: "🐧", n: "Emperor penguin", d: "Antarctica — survives −60 °C blizzards" },
        { e: "🐻‍❄️", n: "Polar bear", d: "Arctic ice — can smell a seal from 30 km away" },
        { e: "🐪", n: "Camel", d: "Deserts — can go weeks without water" },
        { e: "🦎", n: "Gecko", d: "Rainforests — climbs glass walls with sticky toes" },
        { e: "🦠", n: "Tardigrade", d: "EVERYWHERE — a microscopic 'water bear' so tough it can survive in space!" }
      ]
    }
  },
  {
    id: "mars", name: "Mars", category: "rocky",
    tagline: "The red planet we might live on",
    art: { kind: "planet", base: ["#e07a4e", "#9e3d20"], ice: true, craters: true },
    moons: 2, moonNames: ["Phobos", "Deimos"],
    stats: [
      { label: "Moons", value: "2 — Phobos and Deimos" },
      { label: "Distance from Sun", value: "228 million km" },
      { label: "Size", value: "6,779 km wide — about half of Earth" },
      { label: "Year length", value: "687 Earth days" },
      { label: "Temperature", value: "Average −63 °C" }
    ],
    description: "Mars is the planet most like Earth, with ice caps, volcanoes, canyons and seasons. It's red because its soil is full of rust! Billions of years ago it had rivers and lakes — and robot rovers are hunting for signs that tiny life once lived there.",
    facts: [
      "Olympus Mons on Mars is the biggest volcano in the Solar System — about two and a half times the height of Mount Everest.",
      "Mars's canyon Valles Marineris is so long it would stretch across the whole United States.",
      "Its moon Phobos is slowly spiralling inward and will one day break apart into a ring around Mars.",
      "Dust storms on Mars can grow to cover the ENTIRE planet for weeks.",
      "Five robot rovers have driven on Mars — Perseverance is collecting rock samples for a future mission to bring home."
    ],
    life: {
      status: "maybe", title: "Could animals live here?",
      text: "Not yet — the air is too thin to breathe and it's freezing. But Mars is the planet humans most want to visit, and one day astronauts might build bases there with their own air. Rovers are searching for fossils of ancient Martian microbes. Fun fact: any human city on Mars would probably bring animals along — imagine the first chicken on Mars!",
      animals: [
        { e: "🤖", n: "Robot rovers", d: "The only 'creatures' roaming Mars today — Curiosity and Perseverance" }
      ]
    }
  },

  // ================= GAS & ICE GIANTS =================
  {
    id: "jupiter", name: "Jupiter", category: "giant",
    tagline: "King of the planets",
    art: { kind: "planet", base: ["#e8c9a0", "#b5793f"], bands: ["#c89060", "#e8d0ae", "#a86838", "#dec09a"], spot: "#c0503a" },
    moons: 95, moonNames: ["Io", "Europa", "Ganymede", "Callisto", "and 91 more!"],
    stats: [
      { label: "Moons", value: "95 confirmed — and counting!" },
      { label: "Distance from Sun", value: "778 million km" },
      { label: "Size", value: "139,820 km wide — 11 Earths across" },
      { label: "Day length", value: "Just 10 hours — the fastest spinner" },
      { label: "Temperature", value: "−110 °C at the cloud tops" }
    ],
    description: "Jupiter is the giant of the Solar System — more than twice as heavy as all the other planets put together. It's a huge ball of swirling gas with no surface at all, striped with storms, and its Great Red Spot is a hurricane bigger than Earth that has raged for centuries.",
    facts: [
      "Jupiter has 95 confirmed moons — including Ganymede, the biggest moon in the Solar System (bigger than the planet Mercury!).",
      "The Great Red Spot is a storm wider than Earth that has been blowing for at least 350 years.",
      "Jupiter spins so fast (a day is 10 hours) that it bulges out at its middle.",
      "Its gravity acts like a giant shield, pulling in comets and asteroids that might otherwise hit Earth.",
      "In 1994, comet Shoemaker-Levy 9 smashed into Jupiter — the explosions were bigger than Earth and we watched it happen."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — there's nowhere to stand! Jupiter is all gas and storms, with crushing pressure and radiation. BUT three of its moons (especially Europa) might hide oceans where life could exist — check them out in the Amazing Moons section!" }
  },
  {
    id: "saturn", name: "Saturn", category: "giant",
    tagline: "Lord of the rings",
    art: { kind: "planet", base: ["#efdcab", "#c9a860"], bands: ["#e3cb92", "#d9b878"], rings: "#d8c9a8" },
    moons: 274, moonNames: ["Titan", "Enceladus", "Mimas", "Rhea", "and 270 more!"],
    stats: [
      { label: "Moons", value: "274 — the most of any planet!" },
      { label: "Distance from Sun", value: "1.4 billion km" },
      { label: "Size", value: "116,460 km wide — 9 Earths across" },
      { label: "Day length", value: "10.7 hours" },
      { label: "Rings", value: "280,000 km wide but only ~10 metres thick in places" }
    ],
    description: "Saturn is the jewel of the Solar System, wrapped in dazzling rings made of billions of chunks of ice — from tiny specks to pieces as big as houses. In 2025 astronomers counted its moons past 270, making it the undisputed moon champion of the Solar System.",
    facts: [
      "Saturn has 274 known moons — more than all the other planets combined.",
      "Saturn is so light for its size that it would FLOAT in a bathtub big enough to hold it.",
      "The rings look solid but are billions of separate ice chunks, each orbiting like a tiny moon.",
      "Saturn's moon Mimas has a giant crater that makes it look exactly like the Death Star from Star Wars.",
      "There's a bizarre hexagon-shaped storm at Saturn's north pole, wider than two Earths — nobody fully knows why it's six-sided."
    ],
    life: { status: "no", title: "Could animals live here?", text: "Not on Saturn itself — like Jupiter, it's a giant ball of gas with nothing to stand on. But its moons Titan and Enceladus are two of the most exciting places in the Solar System to look for alien life!" }
  },
  {
    id: "uranus", name: "Uranus", category: "giant",
    tagline: "The sideways ice giant",
    art: { kind: "planet", base: ["#a8e0e8", "#5fa8b8"], rings: "#8fc8d4", tiltRings: true },
    moons: 28, moonNames: ["Titania", "Oberon", "Miranda", "Ariel", "Umbriel", "and 23 more"],
    stats: [
      { label: "Moons", value: "28 — named after Shakespeare characters" },
      { label: "Distance from Sun", value: "2.9 billion km" },
      { label: "Size", value: "50,724 km wide — 4 Earths across" },
      { label: "Year length", value: "84 Earth years" },
      { label: "Temperature", value: "−224 °C — the coldest planet" }
    ],
    description: "Uranus is the weirdo of the Solar System: it rolls around the Sun on its side, like a ball rolling along the ground, probably because something huge crashed into it long ago. It's a pale blue-green ball of ice, gas and slush — and the coldest planet of all.",
    facts: [
      "Uranus is tipped over 98 degrees — its poles take turns pointing at the Sun, giving 42 years of daylight then 42 years of night.",
      "Its 28 moons are named after characters from Shakespeare plays, like Titania, Oberon and Puck.",
      "It was the first planet ever discovered with a telescope, by William Herschel in 1781.",
      "Scientists think it may rain DIAMONDS deep inside Uranus and Neptune.",
      "It has 13 faint rings — discovered almost 200 years after Saturn's."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — it's the coldest planet, with freezing toxic clouds and no surface. Any Earth animal would turn into an ice cube instantly. Even our fastest spacecraft took 9 years just to fly past it." }
  },
  {
    id: "neptune", name: "Neptune", category: "giant",
    tagline: "The windy blue mystery",
    art: { kind: "planet", base: ["#5a8ae8", "#2a4aa8"], spot: "#2a3f8a" },
    moons: 16, moonNames: ["Triton", "Proteus", "Nereid", "and 13 more"],
    stats: [
      { label: "Moons", value: "16 — the biggest, Triton, orbits backwards" },
      { label: "Distance from Sun", value: "4.5 billion km — the farthest planet" },
      { label: "Size", value: "49,244 km wide" },
      { label: "Year length", value: "165 Earth years" },
      { label: "Winds", value: "Up to 2,100 km/h — the fastest in the Solar System" }
    ],
    description: "Neptune is the farthest planet from the Sun, a deep-blue giant whipped by the fastest winds anywhere — over 2,000 km/h, faster than a fighter jet. It's so far away that it has only completed one full orbit since humans discovered it in 1846.",
    facts: [
      "Neptune was discovered by maths before anyone saw it — astronomers predicted where it must be from the way it tugged on Uranus.",
      "One year on Neptune lasts 165 Earth years — it finished its first known orbit in 2011.",
      "Its giant moon Triton orbits BACKWARDS, so it's probably a captured dwarf planet from the Kuiper Belt.",
      "Triton has ice volcanoes that erupt frozen nitrogen.",
      "Only one spacecraft has ever visited: Voyager 2 flew past in 1989 after a 12-year journey."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — imagine the coldest, windiest storm ever, then make it a thousand times worse, in the dark, with no ground. Neptune is beautiful but absolutely deadly." }
  },

  // ================= AMAZING MOONS =================
  {
    id: "the-moon", name: "The Moon", category: "moon",
    tagline: "The only other world humans have walked on",
    art: { kind: "planet", base: ["#d8d4cc", "#8a867e"], craters: true },
    moons: null,
    stats: [
      { label: "Belongs to", value: "Earth" },
      { label: "Distance from Earth", value: "384,400 km — 3 days by rocket" },
      { label: "Size", value: "3,475 km wide — about as wide as Australia" },
      { label: "Gravity", value: "1/6 of Earth's — you could jump 6× higher" },
      { label: "Humans who've walked there", value: "12 (so far!)" }
    ],
    description: "Our Moon is the only other world where humans have stood. Twelve astronauts walked, hopped and even drove a buggy on it between 1969 and 1972 — and NASA's Artemis programme is planning to send people back, this time to stay.",
    facts: [
      "The Moon was probably made when a Mars-sized planet smashed into baby Earth 4.5 billion years ago.",
      "The astronauts' footprints are still there — with no wind or rain, they could last millions of years.",
      "The Moon is drifting away from Earth by about 3.8 cm every year.",
      "It causes our ocean tides by tugging on Earth's water as it orbits.",
      "The same side always faces us — nobody saw the far side until a spacecraft photographed it in 1959."
    ],
    life: {
      status: "visited", title: "Have animals been here?",
      text: "No animals live on the Moon — no air, no water, boiling days and freezing nights. But animals HAVE visited: in 1968, two tortoises flew around the Moon on a Soviet spacecraft (before any human did!) and came home safely. And in 2019 a crashed lander spilled thousands of tardigrades onto the surface — the toughest animals ever may still be there, asleep.",
      animals: [
        { e: "🐢", n: "Tortoises", d: "Flew AROUND the Moon in 1968 — before humans!" },
        { e: "🦠", n: "Tardigrades", d: "Possibly on the surface right now after a 2019 crash — dried out but maybe not dead" }
      ]
    }
  },
  {
    id: "europa", name: "Europa", category: "moon",
    tagline: "The ice moon with a hidden ocean",
    art: { kind: "planet", base: ["#e8e2d4", "#b09a80"], cracks: true },
    moons: null,
    stats: [
      { label: "Belongs to", value: "Jupiter" },
      { label: "Size", value: "3,122 km wide — a bit smaller than our Moon" },
      { label: "Surface", value: "Smooth ice, criss-crossed with reddish cracks" },
      { label: "Hidden ocean", value: "60–150 km deep under the ice" }
    ],
    description: "Europa might be the best place in the Solar System to find alien life. Under its shell of ice lies a salty ocean with MORE water than all of Earth's oceans combined. Where there's water, there could be life — and NASA's Europa Clipper spacecraft is on its way right now to find out.",
    facts: [
      "Europa's hidden ocean holds about twice as much water as every ocean on Earth put together.",
      "The ice shell is criss-crossed with red-brown cracks where the ocean may seep up through.",
      "Jupiter's gravity squeezes and stretches Europa, heating its insides — that's what keeps the ocean liquid.",
      "NASA's Europa Clipper launched in October 2024 and arrives at Jupiter in 2030 to scan the ocean from above.",
      "Scientists have spotted what look like plumes of water vapour venting from cracks into space."
    ],
    life: {
      status: "maybe", title: "Could animals live here?",
      text: "This is the big question! On Earth, strange creatures thrive around deep-sea volcanic vents in total darkness — and Europa's ocean floor might have the same vents. If anything swims in Europa's dark ocean, it would be the biggest discovery in history. Scientists imagine anything from microbes to — just maybe — something like sea creatures.",
      animals: [
        { e: "🦐", n: "Vent shrimp (Earth)", d: "Creatures like these thrive at Earth's dark ocean vents — could Europa have its own version?" },
        { e: "👽", n: "Europan life?", d: "Nothing found yet — Europa Clipper is going to look!" }
      ]
    }
  },
  {
    id: "titan", name: "Titan", category: "moon",
    tagline: "The moon with lakes and rain",
    art: { kind: "planet", base: ["#e8b45a", "#b07820"], haze: true },
    moons: null,
    stats: [
      { label: "Belongs to", value: "Saturn" },
      { label: "Size", value: "5,150 km wide — bigger than planet Mercury!" },
      { label: "Atmosphere", value: "Thicker than Earth's — the only moon with real air" },
      { label: "Lakes", value: "Liquid methane, some bigger than our Great Lakes" }
    ],
    description: "Titan is the only moon with a thick atmosphere and the only place besides Earth with rain, rivers, lakes and seas on its surface. But its lakes aren't water — they're liquid methane at −179 °C! A nuclear-powered drone helicopter called Dragonfly is being sent to fly through its orange skies.",
    facts: [
      "Titan's air is so thick and its gravity so low that a human with strap-on wings could literally FLY by flapping.",
      "It rains methane on Titan, carving rivers into hills made of rock-hard ice.",
      "The Huygens probe landed on Titan in 2005 — the farthest landing from Earth ever achieved.",
      "Under its surface, Titan probably hides a water ocean too — an ocean under the ground, under lakes, under orange smog.",
      "NASA's Dragonfly drone is planned to arrive in 2034 and hop across Titan like a flying rover."
    ],
    life: {
      status: "maybe", title: "Could animals live here?",
      text: "Earth animals? No — it's far too cold and there's no oxygen. But Titan has all the chemical ingredients for life, and some scientists wonder if a totally DIFFERENT kind of life could exist there — creatures that breathe hydrogen and drink liquid methane instead of water. If they exist, they'd be truly alien!",
      animals: [
        { e: "👾", n: "Methane life?", d: "Pure speculation — but Titan is the one place such weird life might work" }
      ]
    }
  },
  {
    id: "enceladus", name: "Enceladus", category: "moon",
    tagline: "The moon that sprays its ocean into space",
    art: { kind: "planet", base: ["#f0f4f8", "#a8bcd0"], cracks: true, geysers: true },
    moons: null,
    stats: [
      { label: "Belongs to", value: "Saturn" },
      { label: "Size", value: "504 km wide — small enough to fit inside the UK" },
      { label: "Special power", value: "Geysers that blast ocean water 100s of km into space" },
      { label: "Surface", value: "The shiniest, whitest surface in the Solar System" }
    ],
    description: "Tiny Enceladus hides a warm salty ocean under its ice — and it helpfully SPRAYS that ocean into space through giant geysers at its south pole. The Cassini spacecraft flew right through the spray and tasted salt, ice and the chemical building blocks of life.",
    facts: [
      "Over 100 geysers blast ice and water vapour from cracks nicknamed 'tiger stripes'.",
      "The spray from Enceladus creates one of Saturn's rings — the E ring is made of Enceladus ocean water!",
      "Cassini flew through the plumes and found organic molecules — ingredients that life uses.",
      "Its surface ice is so clean and white it reflects 90% of sunlight, making it super cold on top (−201 °C) while warm below.",
      "Scientists ranked Enceladus one of the top places in the Solar System to search for alien life."
    ],
    life: {
      status: "maybe", title: "Could animals live here?",
      text: "The ocean under the ice has warm vents, salt and organic chemicals — on Earth, places exactly like that are crawling with life. Nothing has been found yet, but a future mission could fly through the geysers and catch alien microbes without even landing!",
      animals: [
        { e: "🦠", n: "Alien microbes?", d: "If they exist, the geysers are spraying free samples into space" }
      ]
    }
  },
  {
    id: "io", name: "Io", category: "moon",
    tagline: "The pizza moon of a thousand volcanoes",
    art: { kind: "planet", base: ["#e8d060", "#c07828"], volcanic: true },
    moons: null,
    stats: [
      { label: "Belongs to", value: "Jupiter" },
      { label: "Size", value: "3,643 km wide — a bit bigger than our Moon" },
      { label: "Active volcanoes", value: "Over 400 — the most volcanic world known" },
      { label: "Looks like", value: "A mouldy pizza (really!)" }
    ],
    description: "Io is the most volcanic place in the entire Solar System. Jupiter's massive gravity kneads the little moon like dough, melting its insides, so over 400 volcanoes constantly erupt — some blasting lava fountains hundreds of kilometres into space. Its yellow-orange-red surface makes scientists lovingly call it 'the pizza moon'.",
    facts: [
      "Io's volcanoes shoot plumes up to 500 km high — in the low gravity they rise like giant umbrellas.",
      "Its surface is repaved by lava so often that it has almost NO craters.",
      "The colours come from sulphur — yellow, orange and red, like a cosmic pizza.",
      "Io sits inside Jupiter's radiation belts, getting zapped by a lethal dose every day.",
      "Some of its lava is hotter than any lava on Earth today."
    ],
    life: { status: "no", title: "Could animals live here?", text: "Absolutely not — Io is a volcanic, radiation-blasted nightmare. It might be the single most dangerous surface in the Solar System. Amazing to look at, terrible to visit!" }
  },

  // ================= DWARF PLANETS =================
  {
    id: "pluto", name: "Pluto", category: "dwarf",
    tagline: "The little planet with a big heart",
    art: { kind: "planet", base: ["#d8bfa0", "#9a7a5c"], heart: true },
    moons: 5, moonNames: ["Charon", "Styx", "Nix", "Kerberos", "Hydra"],
    stats: [
      { label: "Moons", value: "5 — the biggest, Charon, is half Pluto's size" },
      { label: "Distance from Sun", value: "5.9 billion km on average" },
      { label: "Size", value: "2,377 km wide — smaller than our Moon" },
      { label: "Year length", value: "248 Earth years" },
      { label: "Temperature", value: "−230 °C" }
    ],
    description: "Pluto was the ninth planet for 76 years until 2006, when it was reclassified as a dwarf planet — and people are still arguing about it! When the New Horizons spacecraft finally flew past in 2015, it found an amazing world with ice mountains, blue skies and a giant heart-shaped glacier.",
    facts: [
      "Pluto has a bright heart-shaped glacier of frozen nitrogen bigger than France, called Sputnik Planitia.",
      "It was discovered in 1930 by 24-year-old Clyde Tombaugh — and an 11-year-old girl named Venetia suggested the name Pluto.",
      "Pluto and its big moon Charon orbit each other like a spinning pair of dancers — some call them a 'double dwarf planet'.",
      "A year on Pluto is 248 Earth years — it hasn't completed even one orbit since it was discovered.",
      "New Horizons took 9.5 years to reach Pluto, and some of Clyde Tombaugh's ashes are on board — he's the first human whose remains left the Solar System's planets behind."
    ],
    life: { status: "no", title: "Could animals live here?", text: "Far too cold — at −230 °C, the air itself freezes and snows onto the ground. But Pluto might have a slushy ocean deep inside, so scientists never say never about microbes… animals, though? No." }
  },
  {
    id: "ceres", name: "Ceres", category: "dwarf",
    tagline: "Queen of the asteroid belt",
    art: { kind: "planet", base: ["#b8b0a4", "#6e685e"], craters: true, brightspot: true },
    moons: 0, moonNames: [],
    stats: [
      { label: "Moons", value: "0" },
      { label: "Lives in", value: "The asteroid belt, between Mars and Jupiter" },
      { label: "Size", value: "940 km wide — the biggest thing in the belt" },
      { label: "Special", value: "The closest dwarf planet to Earth" }
    ],
    description: "Ceres is the largest object in the asteroid belt — so big it makes up a third of the belt's entire mass. It's a dark, cratered ball with mysterious bright white spots that turned out to be shiny salt left behind by salty water seeping up from inside.",
    facts: [
      "Ceres's famous bright spots in Occator Crater are glittering salt deposits — evidence of salty water underground.",
      "It may be 25% water ice — more fresh water than Earth has!",
      "Ceres was called a planet when discovered in 1801, then an asteroid, then a dwarf planet — it keeps getting reclassified, like Pluto.",
      "NASA's Dawn spacecraft orbited Ceres from 2015 to 2018 — the first mission ever to orbit a dwarf planet.",
      "It has a lonely ice volcano, Ahuna Mons, about half the height of Everest."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No animals — no air and very cold. But salty water underground means astrobiologists keep Ceres on their 'worth checking' list for ancient microbes." }
  },
  {
    id: "eris", name: "Eris", category: "dwarf",
    tagline: "The troublemaker that demoted Pluto",
    art: { kind: "planet", base: ["#e4e0d8", "#9a968c"] },
    moons: 1, moonNames: ["Dysnomia"],
    stats: [
      { label: "Moons", value: "1 — Dysnomia" },
      { label: "Distance from Sun", value: "Up to 14.6 billion km — nearly 3× farther than Pluto" },
      { label: "Size", value: "2,326 km — almost exactly Pluto's size, but heavier" },
      { label: "Year length", value: "558 Earth years" }
    ],
    description: "When Eris was discovered in 2005, it turned out to be MORE massive than Pluto — so was it the tenth planet? Instead, astronomers created the 'dwarf planet' category for both of them, and Pluto lost its planet badge. Eris is fittingly named after the Greek goddess of arguments.",
    facts: [
      "Eris caused the great planet debate of 2006 that ended with Pluto's demotion — its discoverer calls himself 'the man who killed Pluto'.",
      "It's the most massive dwarf planet known — 27% heavier than Pluto.",
      "Eris is so far away that from its surface, the Sun would look like just a very bright star.",
      "Its surface is coated in frozen air: when it swings closer to the Sun, its atmosphere thaws out; when it drifts away, the air snows back down.",
      "Before its official name, its discoverers nicknamed it 'Xena' after the TV warrior princess."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — it's one of the coldest, darkest, loneliest places we know. Even the air freezes solid for centuries at a time." }
  },
  {
    id: "haumea", name: "Haumea", category: "dwarf",
    tagline: "The spinning space egg",
    art: { kind: "planet", base: ["#e8e4dc", "#a8a49a"], squash: true, rings: "#b8b4aa" },
    moons: 2, moonNames: ["Hiʻiaka", "Namaka"],
    stats: [
      { label: "Moons", value: "2 — Hiʻiaka and Namaka" },
      { label: "Shape", value: "Egg/rugby-ball shaped!" },
      { label: "Day length", value: "Just 4 hours — the fastest spinner we know" },
      { label: "Special", value: "The only dwarf planet with a ring" }
    ],
    description: "Haumea is the strangest-shaped world we know: it spins so incredibly fast — one day lasts just 4 hours — that it has stretched itself into the shape of a rugby ball. It even has its own ring, discovered when it passed in front of a distant star.",
    facts: [
      "Haumea spins faster than any large object in the Solar System — a full day in 4 hours.",
      "Its crazy spin has squashed it: it's twice as long in one direction as the other.",
      "In 2017 astronomers discovered it has a ring — the first ever found around a dwarf planet.",
      "It's named after the Hawaiian goddess of childbirth; its moons are named after her daughters.",
      "Haumea, its moons and a family of icy fragments all seem to come from one giant ancient collision."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — a frozen, spinning egg billions of kilometres from the Sun is no place for any living thing we know." }
  },
  {
    id: "makemake", name: "Makemake", category: "dwarf",
    tagline: "The Easter bunny of the Kuiper Belt",
    art: { kind: "planet", base: ["#d8a888", "#9a6848"] },
    moons: 1, moonNames: ["MK2"],
    stats: [
      { label: "Moons", value: "1 — nicknamed MK2" },
      { label: "Distance from Sun", value: "About 6.8 billion km" },
      { label: "Size", value: "1,430 km wide" },
      { label: "Year length", value: "305 Earth years" }
    ],
    description: "Makemake is a reddish-brown frozen world out in the Kuiper Belt, discovered just after Easter 2005 — its discoverers nicknamed it 'Easterbunny' before it got its real name, after the creator god of the Rapa Nui people of Easter Island.",
    facts: [
      "Its discovery nickname really was 'Easterbunny' — found days after Easter 2005.",
      "It's named after the chief god of Easter Island's Rapa Nui people, keeping the Easter theme.",
      "Makemake is the second-brightest Kuiper Belt object after Pluto — bright enough for good amateur telescopes.",
      "Its tiny moon MK2 is charcoal-dark while Makemake is bright — a cosmic odd couple.",
      "In 2024, the James Webb telescope found hints that Makemake might be gently warm inside — a surprise for such a frozen world."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — like its Kuiper Belt neighbours, it's hundreds of degrees below freezing. Even the Easter bunny wouldn't last a second." }
  },

  // ================= SMALL BODIES & THE EDGE =================
  {
    id: "asteroid-belt", name: "The Asteroid Belt", category: "small",
    tagline: "A highway of ancient space rocks",
    art: { kind: "belt", base: ["#b0a494", "#6e6454"] },
    moons: null,
    stats: [
      { label: "Where", value: "Between Mars and Jupiter" },
      { label: "How many", value: "Millions of asteroids — over 1.4 million catalogued" },
      { label: "Total mass", value: "Less than our Moon" },
      { label: "Biggest member", value: "The dwarf planet Ceres" }
    ],
    description: "Between Mars and Jupiter circles a vast ring of leftover building blocks from when the planets formed, 4.6 billion years ago. Movies show asteroid fields as crowded obstacle courses, but real asteroids are usually a MILLION kilometres apart — spacecraft fly through without a worry.",
    facts: [
      "If you squashed every asteroid in the belt together, you'd get something smaller than our Moon.",
      "Asteroids are time capsules — unchanged leftovers from the birth of the Solar System.",
      "NASA's OSIRIS-REx grabbed a handful of asteroid Bennu and parachuted it to Earth in 2023.",
      "In 2022, NASA's DART spacecraft deliberately crashed into an asteroid and successfully changed its orbit — practice for saving Earth one day.",
      "Some asteroids have their own tiny moons — asteroid Didymos has little Dimorphos."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — just airless tumbling rocks. But those rocks carry water and carbon, the ingredients of life, and some scientists think asteroids delivered those ingredients to baby Earth. So in a way, every animal owes asteroids a thank-you!" }
  },
  {
    id: "halley", name: "Halley's Comet", category: "small",
    tagline: "The once-in-a-lifetime visitor",
    art: { kind: "comet", base: ["#d8e8f4", "#88a8c8"] },
    moons: null,
    stats: [
      { label: "Returns every", value: "About 76 years" },
      { label: "Next visit", value: "2061 — mark your calendar!" },
      { label: "Nucleus size", value: "15 km — a dirty snowball the size of a city" },
      { label: "Tail length", value: "Up to 100 million km" }
    ],
    description: "Comets are ancient balls of ice and dust that grow glowing tails when they swing near the Sun. Halley's is the most famous — it returns every 76 years, so most people get exactly one chance to see it in their lifetime. It last visited in 1986 and returns in 2061.",
    facts: [
      "Edmond Halley realised in 1705 that comet sightings from 1531, 1607 and 1682 were the SAME comet returning — and correctly predicted its 1758 comeback after his death.",
      "Halley's Comet appears on the Bayeux Tapestry from 1066 — people thought it was an omen before the Battle of Hastings.",
      "A comet's tail always points AWAY from the Sun, pushed by sunlight and solar wind — so sometimes the comet travels tail-first.",
      "Every year, Earth flies through Halley's leftover dust trail, giving us the Orionid meteor shower each October.",
      "Mark Twain was born when Halley's appeared in 1835 and predicted he'd 'go out with it' — he died one day after its 1910 return."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — though comets are packed with water ice and organic chemicals. Many scientists believe comets crashing into early Earth helped deliver the water that all animals swim in, drink and depend on today." }
  },
  {
    id: "kuiper-belt", name: "The Kuiper Belt", category: "small",
    tagline: "The frozen ring beyond Neptune",
    art: { kind: "belt", base: ["#a8c0d8", "#5c7490"], icy: true },
    moons: null,
    stats: [
      { label: "Where", value: "Beyond Neptune, 4.5 to 7.5 billion km out" },
      { label: "Famous residents", value: "Pluto, Eris, Haumea, Makemake, Arrokoth" },
      { label: "How many objects", value: "Likely hundreds of thousands over 100 km wide" }
    ],
    description: "Past Neptune lies a vast doughnut-shaped ring of frozen worlds — the Kuiper Belt. It's like the asteroid belt but far bigger and made of ice instead of rock. Pluto is its most famous citizen, and short-period comets come screaming in from here.",
    facts: [
      "The Kuiper Belt is 20 times wider than the asteroid belt.",
      "In 2019, New Horizons flew past Kuiper Belt object Arrokoth — a red, snowman-shaped world, the most distant object ever visited.",
      "Arrokoth is two ancient balls gently stuck together — a 4.6-billion-year-old fossil of how planets began forming.",
      "Neptune's weird backwards moon Triton is probably a kidnapped Kuiper Belt object.",
      "Many Kuiper Belt objects are reddish because billions of years of radiation 'toasts' their icy surfaces."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — it's a deep-freeze museum of the early Solar System. Beautiful, ancient, and utterly lifeless as far as we know." }
  },
  {
    id: "oort-cloud", name: "The Oort Cloud", category: "small",
    tagline: "The ghostly edge of everything",
    art: { kind: "belt", base: ["#8a9ab8", "#44506a"], icy: true, sphere: true },
    moons: null,
    stats: [
      { label: "Where", value: "A giant bubble around the whole Solar System" },
      { label: "How far", value: "Up to 1.5 light years — halfway to the next star" },
      { label: "How many objects", value: "Maybe TRILLIONS of icy chunks" },
      { label: "Seen by telescope?", value: "Never — it's predicted, not yet photographed" }
    ],
    description: "The Oort Cloud is the Solar System's mysterious outer shell — a vast invisible bubble of trillions of icy objects, stretching halfway to the next star. No telescope has ever seen it directly, but long-journey comets that swoop past the Sun every few thousand years must come from somewhere… and this is it.",
    facts: [
      "The Oort Cloud may stretch 1.5 light years from the Sun — its outer edge is a quarter of the way to the next star system.",
      "It's the source of long-period comets that visit the inner Solar System once in thousands of years.",
      "Voyager 1, the fastest-travelling human object, won't even ENTER the Oort Cloud for about 300 years — and will take 30,000 years to pass through it.",
      "Passing stars can nudge Oort Cloud comets and send them falling toward the Sun — a delivery system billions of years old.",
      "It's named after Dutch astronomer Jan Oort, who predicted it in 1950."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — it's the darkest, coldest, emptiest neighbourhood imaginable, where the Sun looks like any other star. Even light from the Sun takes over a year to reach the far edge." }
  },

  // ================= HUMANS & ANIMALS IN SPACE =================
  {
    id: "iss", name: "International Space Station", category: "human",
    tagline: "Humanity's house in the sky",
    art: { kind: "station", base: ["#d8dce4", "#8a94a8"] },
    moons: null,
    stats: [
      { label: "Height above Earth", value: "About 400 km" },
      { label: "Speed", value: "28,000 km/h — around Earth every 90 minutes" },
      { label: "Size", value: "As big as a football pitch" },
      { label: "Crewed since", value: "November 2000 — nonstop for 25 years!" }
    ],
    description: "The ISS is a giant laboratory flying around Earth 16 times a day, where astronauts from many countries live and work together. Someone has been living in space continuously since the year 2000 — and the station has hosted a surprising zoo of animal experiments too.",
    facts: [
      "Astronauts on the ISS see 16 sunrises and 16 sunsets every single day.",
      "You can see the ISS from your garden — it looks like a bright star gliding across the sky (apps can tell you when).",
      "Water is recycled so well that yesterday's sweat and breath become today's drinking water.",
      "Astronauts grow about 3–5 cm taller in space as their spines stretch out — they shrink back on Earth.",
      "Over 280 people from more than 20 countries have visited the ISS."
    ],
    life: {
      status: "visited", title: "Animal astronauts!",
      text: "Animals got to space before people did, and they've been helping scientists ever since. The ISS has hosted mice, fish, spiders, ants, worms and more — studying how living bodies cope without gravity:",
      animals: [
        { e: "🪰", n: "Fruit flies", d: "The FIRST animals in space — launched on a rocket in 1947, before any human" },
        { e: "🐕", n: "Laika the dog", d: "First animal to orbit Earth (1957) — a true pioneer" },
        { e: "🐒", n: "Monkeys & chimps", d: "Ham the chimp flew a space capsule in 1961 and came home to a hero's welcome" },
        { e: "🐭", n: "Mice", d: "Regular ISS visitors — they learn to run in circles in zero gravity!" },
        { e: "🕷️", n: "Spiders", d: "Spun webs on the ISS — at first wonky, then they adapted" },
        { e: "🐠", n: "Fish", d: "Swam in a special ISS aquarium — they swim in loops at first" },
        { e: "🦠", n: "Tardigrades", d: "Survived raw open space — no suit, no air, no problem" }
      ]
    }
  },
  {
    id: "voyager-1", name: "Voyager 1", category: "human",
    tagline: "The farthest human-made thing ever",
    art: { kind: "probe", base: ["#c8ccd4", "#787e8a"] },
    moons: null,
    stats: [
      { label: "Launched", value: "1977 — older than most people's parents" },
      { label: "Distance now", value: "Over 25 billion km and climbing" },
      { label: "Status", value: "Still phoning home from interstellar space" },
      { label: "Signal travel time", value: "Nearly a full day, one way" }
    ],
    description: "Voyager 1 left Earth in 1977, flew past Jupiter and Saturn, and just kept going. In 2012 it became the first human-made object to leave the Sun's bubble and enter interstellar space — the space between the stars. It carries a golden record of Earth's sounds, music and greetings, just in case anyone ever finds it.",
    facts: [
      "Voyager 1 is the farthest human-made object in existence — over 25 billion km away.",
      "Its Golden Record carries greetings in 55 languages, whale songs, a heartbeat, thunder, and music from Bach to Chuck Berry.",
      "Its computers have less memory than a car key fob, yet it's still working after almost 50 years.",
      "In 1990 it turned its camera around and took the 'Pale Blue Dot' photo — Earth as a single tiny pixel in the dark.",
      "In about 40,000 years it will drift within 1.7 light years of another star — carrying our message onward."
    ],
    life: { status: "visited", title: "Life connection", text: "No animals aboard — but the Golden Record carries the SOUNDS of Earth's animals: whale song, birdsong, barking dogs, crickets and frogs. If aliens ever play it, the first Earthlings they hear might be whales!", animals: [ { e: "🐋", n: "Whale song", d: "Riding on the Golden Record, now in interstellar space" } ] }
  },

  // ================= DEEP SPACE =================
  {
    id: "orion-nebula", name: "The Orion Nebula", category: "deep",
    tagline: "A nursery where stars are born",
    art: { kind: "nebula", base: ["#e86a9a", "#7a3ab8"] },
    moons: null,
    stats: [
      { label: "What is it", value: "A giant cloud of gas and dust forming new stars" },
      { label: "Distance", value: "1,344 light years away" },
      { label: "Size", value: "About 24 light years across" },
      { label: "Can you see it?", value: "Yes! With your bare eyes, in Orion's 'sword'" }
    ],
    description: "Stars aren't born — they're MADE, inside colossal clouds of glowing gas called nebulas. The Orion Nebula is the closest big star factory to Earth: around 700 baby stars are forming inside it right now, many with dusty discs that will become planets. You can see it on a clear night as a fuzzy patch below Orion's Belt.",
    facts: [
      "You can see the Orion Nebula with your bare eyes — it's the fuzzy 'star' in Orion's sword.",
      "About 700 new stars are forming inside it at this very moment.",
      "The Hubble telescope photographed baby solar systems inside it — dusty discs where planets are being built.",
      "The nebula's glow comes from baby stars so hot they make the gas around them shine like a neon sign.",
      "Our own Sun was probably born in a nebula just like this, 4.6 billion years ago."
    ],
    life: { status: "no", title: "Could animals live here?", text: "Not in the nebula itself — but this is where future homes for life are being BUILT. The planets forming there today could, billions of years from now, have oceans and maybe creatures of their own." }
  },
  {
    id: "betelgeuse", name: "Betelgeuse", category: "deep",
    tagline: "The giant star ready to explode",
    art: { kind: "sun", base: ["#ff9a6a", "#d8402a"] },
    moons: null,
    stats: [
      { label: "What is it", value: "A red supergiant star" },
      { label: "Distance", value: "About 550 light years" },
      { label: "Size", value: "If it replaced our Sun, it would swallow Mercury, Venus, Earth, Mars AND Jupiter" },
      { label: "Future", value: "Will explode as a supernova — any time in the next 100,000 years" }
    ],
    description: "Betelgeuse is a dying giant — a star near the end of its life that has swollen to an almost unimaginable size. One day (maybe tomorrow, maybe in 100,000 years) it will explode as a supernova, briefly shining as bright as the full Moon in our sky, visible even in daytime.",
    facts: [
      "Betelgeuse is so huge that light takes 45 minutes just to travel around it.",
      "When it explodes, it will be visible in daylight for weeks — the brightest supernova in recorded human history.",
      "Don't worry: it's far too distant to harm Earth — we just get the greatest light show ever.",
      "In 2019–2020 it mysteriously dimmed and everyone wondered if the explosion was coming — it had actually burped out a huge cloud of dust.",
      "It's the red twinkling 'shoulder' of Orion — you've probably already seen it without knowing."
    ],
    life: { status: "no", title: "Could animals live here?", text: "No — and any planets it once had have likely already been swallowed as it swelled. But supernovas like the one coming are how the universe makes the ingredients of life: the iron in your blood and calcium in your bones were forged inside exploding stars. Animals are literally made of star-stuff!" }
  },
  {
    id: "black-hole", name: "Sagittarius A*", category: "deep",
    tagline: "The black hole at our galaxy's heart",
    art: { kind: "blackhole", base: ["#ffb347", "#ff6a1a"] },
    moons: null,
    stats: [
      { label: "What is it", value: "A supermassive black hole" },
      { label: "Where", value: "The exact centre of our Milky Way galaxy" },
      { label: "Mass", value: "4 million times our Sun" },
      { label: "First photographed", value: "2022, by the Event Horizon Telescope" }
    ],
    description: "A black hole is a place where gravity is SO strong that nothing — not even light — can escape. At the centre of our galaxy sits a supermassive one, Sagittarius A*, as heavy as 4 million Suns. In 2022, scientists linked up telescopes across the whole planet to take its first ever photograph: a glowing orange ring around a circle of perfect darkness.",
    facts: [
      "Nothing that crosses a black hole's edge (the 'event horizon') can ever come back out — not even light.",
      "The 2022 photo of Sagittarius A* needed a 'telescope' effectively the size of planet Earth — eight observatories working as one.",
      "Near a black hole, time itself runs slower — an astronaut there would age less than people on Earth.",
      "If you fell in feet-first, gravity would stretch you like spaghetti — scientists genuinely call it 'spaghettification'.",
      "Don't panic: Sagittarius A* is 26,000 light years away and our Solar System orbits it safely, once every 230 million years."
    ],
    life: { status: "no", title: "Could animals live here?", text: "Nothing can live in a black hole — anything that falls in is stretched into spaghetti and crushed. It's the one place in the universe even light can't survive. Best admired from very, VERY far away." }
  },
  {
    id: "milky-way", name: "The Milky Way", category: "deep",
    tagline: "Our home galaxy",
    art: { kind: "galaxy", base: ["#b8c8f0", "#6a5aa8"] },
    moons: null,
    stats: [
      { label: "What is it", value: "Our galaxy — the city of stars we live in" },
      { label: "Stars", value: "100–400 BILLION" },
      { label: "Size", value: "About 100,000 light years across" },
      { label: "Our address", value: "The Orion Arm, 26,000 light years from the centre" }
    ],
    description: "Every star you've ever seen in the night sky lives in the Milky Way — our vast spiral galaxy of hundreds of billions of stars, slowly spinning like a glittering pinwheel. On a truly dark night, you can see its glowing band arching overhead: that's the view along our galaxy's crowded disc, from the inside.",
    facts: [
      "The Milky Way contains at least 100 billion stars — and probably even more planets than stars.",
      "Our Sun orbits the galaxy's centre at 828,000 km/h, taking about 230 million years per lap — dinosaurs lived one galactic lap ago!",
      "The milky band in the night sky IS the galaxy, seen edge-on from inside it.",
      "The Milky Way is slowly eating smaller galaxies — streams of their stars still trail across our sky.",
      "Scientists estimate there could be billions of Earth-sized planets in habitable zones in our galaxy alone."
    ],
    life: { status: "yes", title: "Animals live here!", text: "Yes — because WE live here! Earth and every animal on it is part of the Milky Way. The bigger question: with billions of possible Earth-like planets in our galaxy, are we really the only ones? Scientists are listening for signals and scanning atmospheres right now.", animals: [ { e: "🌍", n: "All Earth life", d: "Every animal that has ever lived is a citizen of the Milky Way" } ] }
  },
  {
    id: "andromeda", name: "The Andromeda Galaxy", category: "deep",
    tagline: "Our giant neighbour — on a collision course",
    art: { kind: "galaxy", base: ["#f0d8b8", "#a87898"] },
    moons: null,
    stats: [
      { label: "What is it", value: "The nearest big galaxy to ours" },
      { label: "Distance", value: "2.5 million light years" },
      { label: "Stars", value: "About 1 TRILLION" },
      { label: "Big event", value: "Will collide with the Milky Way in ~4.5 billion years" }
    ],
    description: "Andromeda is the Milky Way's big neighbour — a trillion-star spiral galaxy racing toward us at 110 km per second. Don't pack your bags: the collision is about 4.5 billion years away, and when it happens, the two galaxies will swirl together into one giant new galaxy nicknamed 'Milkomeda'.",
    facts: [
      "Andromeda is the farthest thing you can see with your bare eyes — its light left 2.5 million years ago, before humans existed.",
      "In the sky it's actually SIX times wider than the full Moon — just too faint to see all of it.",
      "It's approaching us at 110 km/s, but stars are so spread out that when the galaxies merge, almost no stars will actually crash.",
      "The merged galaxy already has a nickname: 'Milkomeda'.",
      "Andromeda has at least two dozen small satellite galaxies orbiting it like ducklings."
    ],
    life: { status: "maybe", title: "Could animals live there?", text: "A trillion stars means trillions of chances for planets like Earth. If animals exist anywhere else in the universe, a giant galaxy like Andromeda is exactly the kind of place they'd be. We may never know for sure — its light takes 2.5 million years just to reach us." }
  },
  {
    id: "proxima-b", name: "Proxima Centauri b", category: "deep",
    tagline: "The closest planet around another star",
    art: { kind: "planet", base: ["#c8886a", "#7a4838"], redstar: true },
    moons: null,
    stats: [
      { label: "What is it", value: "An exoplanet — a planet orbiting another star" },
      { label: "Distance", value: "4.2 light years — our closest exoplanet neighbour" },
      { label: "Size", value: "At least 1.07 × Earth's mass — roughly Earth-sized" },
      { label: "Year length", value: "Just 11 days" }
    ],
    description: "Proxima b orbits Proxima Centauri, the closest star to our Sun — making it the nearest known planet outside our Solar System. It sits in its star's 'habitable zone', where liquid water could exist. It's the obvious first destination if humans ever travel to another star.",
    facts: [
      "We've now discovered over 5,500 exoplanets — planets around other stars — and Proxima b is the closest of them all.",
      "Its star is a small red dwarf, so even though the planet orbits super close (a year = 11 days), it's not roasted.",
      "One side may always face its star — a world of eternal day on one side, eternal night on the other.",
      "The Breakthrough Starshot project dreams of sending tiny laser-pushed probes there — the trip would still take 20+ years at one-fifth the speed of light.",
      "With today's fastest rockets, the journey would take tens of thousands of years."
    ],
    life: { status: "maybe", title: "Could animals live there?", text: "It's in the habitable zone, so liquid water is possible — but its red dwarf star throws violent flares that may have stripped its air away. If Proxima b kept an atmosphere, it's one of the most exciting places to look for alien life. The honest answer: nobody knows yet!" }
  },
  {
    id: "trappist-1", name: "TRAPPIST-1 System", category: "deep",
    tagline: "Seven Earth-sized worlds around one tiny star",
    art: { kind: "system", base: ["#e8a080", "#a85848"] },
    moons: null,
    stats: [
      { label: "What is it", value: "A star with SEVEN Earth-sized planets" },
      { label: "Distance", value: "40 light years" },
      { label: "In the habitable zone", value: "3 or 4 of the seven planets" },
      { label: "The star", value: "A red dwarf barely bigger than Jupiter" }
    ],
    description: "TRAPPIST-1 amazed the world in 2017: seven Earth-sized planets, all orbiting one tiny red star, with three or four sitting in the zone where oceans could exist. The planets huddle so close together that from one, the others would hang huge in the sky — bigger than our Moon looks to us.",
    facts: [
      "Seven rocky, roughly Earth-sized planets around a single star — the record for any system we've found.",
      "Standing on one planet, you could watch the neighbouring planets go through phases like our Moon, and even see their clouds.",
      "The whole system is so compact it would fit inside Mercury's orbit around our Sun.",
      "A 'year' on the innermost planet lasts just 1.5 Earth days.",
      "The James Webb Space Telescope is checking these planets for atmospheres right now — results are coming in year by year."
    ],
    life: { status: "maybe", title: "Could animals live there?", text: "This is one of the most exciting 'maybe's in all of astronomy. Three or four of these worlds could have liquid water. If even one has air and oceans, it could potentially host life — and the James Webb telescope is examining them as you read this. Watch this space!" }
  }
];
