// Code locks. Same seed = same locks, so both computers get exactly the same code to crack.
const Puzzles = (() => {
  const rng = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const shuffle = (r, list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const pick = (r, a) => a[int(r, 0, a.length - 1)];
  const perms = (items, n) => n === 0 ? [[]] :
    items.flatMap(x => perms(items.filter(y => y !== x), n - 1).map(p => [x, ...p]));
  // Drop every clue that isn't needed, so there's no spare help.
  const prune = (clues, all, ok) => {
    for (const c of [...clues]) {
      const rest = clues.filter(x => x !== c);
      if (all.filter(p => rest.every(k => ok(k, p))).length === 1) clues = rest;
    }
    return clues;
  };
  const icon = n => `<svg class="ic" role="img" aria-label="${n}"><use href="#i-${n}"/></svg>`;

  // Which digits are right, and which are in the right place?
  const score = (g, c) => {
    const place = g.filter((d, i) => d === c[i]).length;
    return [place, g.filter(d => c.includes(d)).length - place];
  };
  function safe(r, hard) {
    const n = hard ? 4 : 3, all = perms([0,1,2,3,4,5,6,7,8,9], n), code = pick(r, all);
    const ok = (c, p) => { const s = score(c.g, p); return s[0] === c.s[0] && s[1] === c.s[1]; };
    let left = all, clues = [];
    while (left.length > 1) {
      const g = pick(r, all), c = { g, s: score(g, code) };
      if (c.s[0] >= n - 1) continue;
      const next = left.filter(p => ok(c, p));
      if (next.length < left.length) { left = next; clues.push(c); }
    }
    clues = prune(clues, all, ok);
    const say = ([a, b]) => !a && !b ? 'Nothing here is right' :
      [a && `${a} right and in the right place`, b && `${b} right but in the wrong place`].filter(Boolean).join(', ');
    return { title: "Santa's safe", kind: 'num', answer: code.join(''),
      how: `Find the ${n} numbers that open the safe. No number is used twice.`,
      body: `<ul class="clues">${clues.map(c => `<li><b>${c.g.map(d => `<i>${d}</i>`).join('')}</b><span>${say(c.s)}</span></li>`).join('')}</ul>`,
      hint: `The first number is ${code[0]}.` };
  }

  function sums(r, hard) {
    const [A, B, C, D] = shuffle(r, ['tree', 'bell', 'star', 'gift']).map(icon);
    const [a, b, c, d] = shuffle(r, hard ? [3,4,5,6,7,8,9,11,12,13] : [2,3,4,5,6,7,8,9]);
    const rows = hard
      ? [[`${A} + ${A} + ${B}`, 2*a+b], [`${A} + ${B} + ${B}`, a+2*b], [`${B} × ${C} − ${A}`, b*c-a], [`${D} + ${C} − ${B}`, d+c-b]]
      : [[`${A} + ${A} + ${A}`, 3*a], [`${A} + ${B} + ${B}`, a+2*b], [`${B} + ${C} + ${A}`, a+b+c]];
    const [q, ans] = hard ? [`${D} + ${A} × ${C}`, d+a*c] : [`${A} + ${B} × ${C}`, a+b*c];
    return { title: 'Christmas sums', kind: 'num', answer: String(ans),
      how: 'Each picture is a secret number. Work out the last line. Remember to do times before plus!',
      body: `<ul class="sums">${rows.map(x => `<li><span>${x[0]}</span><b>= ${x[1]}</b></li>`).join('')}<li class="q"><span>${q}</span><b>= ?</b></li></ul>`,
      hint: `${A} is ${a}.` };
  }

  const ASK = [
    ['TYPE THE PLANT PEOPLE KISS UNDER', 'MISTLETOE'], ['TYPE THE VEGETABLE ON A SNOWMANS FACE', 'CARROT'],
    ['TYPE THE BIRD IN THE PEAR TREE', 'PARTRIDGE'], ['TYPE THE LAST MONTH OF THE YEAR BACKWARDS', 'REBMECED'],
    ['TYPE THE REINDEER WITH THE RED NOSE', 'RUDOLPH'], ['TYPE THE MONTH THAT COMES AFTER CHRISTMAS', 'JANUARY'],
    ['TYPE WHAT SANTA RIDES ACROSS THE SKY', 'SLEIGH'], ['TYPE THE OPPOSITE OF NAUGHTY', 'NICE'],
    ['TYPE THE SPIKY PLANT WITH RED BERRIES', 'HOLLY'], ['TYPE THE COLD MAN WITH COAL FOR EYES', 'SNOWMAN'],
    ['TYPE THE NUMBER OF DAYS IN THE CHRISTMAS SONG', 'TWELVE'], ['TYPE THE GREEN MONSTER WHO STOLE CHRISTMAS', 'GRINCH'],
  ];
  const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const shift = (s, k) => s.replace(/[A-Z]/g, x => AZ[(AZ.indexOf(x) + k + 26) % 26]);
  function letter(r, hard) {
    const [q, answer] = pick(r, ASK), k = int(r, 4, 21);
    const text = hard ? q.split(' ').map(w => [...w].reverse().join('')).join(' ') : q;
    return { title: 'Secret letter', kind: 'abc', answer, wheel: true,
      how: `Turn the wheel to find what each letter really means. Then do what the letter says.${hard ? ' Watch out: every word is also written backwards!' : ''}`,
      body: `<p class="cipher">${shift(text, k).split(' ').map(w => `<span>${w}</span>`).join(' ')}</p>`,
      hint: `On the wheel, code letter ${AZ[k]} really means A.` };
  }

  const MORSE = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..' };
  const marks = s => `<span class="mm">${[...s].map(c => c === '.' ? '<i class="dot"></i>' : '<i class="dash"></i>').join('')}</span>`;
  function lights(r, hard) {
    const w = pick(r, hard ? ['ELVES','HOLLY','SANTA','CAROL','ANGEL','FROST','ROBIN','PARTY','TOAST','MAGIC'] : ['STAR','BELL','SNOW','TREE','GIFT','SLED']);
    return { title: 'Flashing light', kind: 'abc', answer: w, flash: hard ? [...w].map(c => MORSE[c]) : null,
      how: hard ? 'The bulb is flashing a word in Morse code. A quick flash is a dot, a long flash is a dash. It plays again and again.' : 'This word is in Morse code. Use the chart to read it.',
      body: `${hard ? '<div class="bulb"><svg viewBox="0 0 60 80" aria-hidden="true"><rect x="21" y="2" width="18" height="16" rx="3" fill="#2b4a3e"/><path class="glass" d="M30 16C10 30 8 74 30 78 52 74 50 30 30 16Z"/></svg><p id="bulbnow">Get ready…</p></div>' : `<p class="morse">${[...w].map(c => marks(MORSE[c])).join('')}</p>`}
        <ul class="chart">${Object.entries(MORSE).map(([l, m]) => `<li><b>${l}</b>${marks(m)}</li>`).join('')}</ul>`,
      hint: `It starts with ${w[0]} and ends with ${w[w.length - 1]}.` };
  }

  function sequence(r, hard) {
    let s, hint; const t = int(r, 0, 2);
    if (hard && t === 0) { const k = int(r, 2, 7); s = [int(r, 2, 6)]; while (s.length < 6) s.push(s[s.length-1]*2 + k); hint = `Double it, then add ${k}.`; }
    else if (hard && t === 1) { const k = int(r, 1, 5); s = [int(r, 1, 5), int(r, 3, 8)]; while (s.length < 7) s.push(s[s.length-1] + s[s.length-2] + k); hint = `Add the last two numbers, then add ${k} more.`; }
    else if (hard) { const k = int(r, 2, 9), o = int(r, 2, 4); s = []; for (let i = 0; i < 6; i++) s.push((i+o)**2 + k); hint = 'Look at the gaps between the numbers. The gaps go up by 2 each time.'; }
    else if (t === 0) { const k = int(r, 6, 12); s = [int(r, 3, 15)]; while (s.length < 6) s.push(s[s.length-1] + k); hint = `Add ${k} each time.`; }
    else if (t === 1) { s = [int(r, 2, 5)]; while (s.length < 6) s.push(s[s.length-1]*2); hint = 'Double it each time.'; }
    else { const k = int(r, 1, 4); s = [int(r, 2, 9)]; for (let i = 0; i < 5; i++) s.push(s[i] + k + i); hint = 'The gap gets 1 bigger each time.'; }
    return { title: 'Advent numbers', kind: 'num', answer: String(s.pop()),
      how: 'There is a secret rule. Which number goes behind the last door?',
      body: `<ol class="doors">${s.map(n => `<li>${n}</li>`).join('')}<li class="q">?</li></ol>`, hint };
  }

  function magic(r, hard) {
    let g = [2,7,6,9,5,1,4,3,8];
    for (let i = int(r, 0, 3); i--;) g = [6,3,0,7,4,1,8,5,2].map(j => g[j]);
    if (r() < .5) g = [2,1,0,5,4,3,8,7,6].map(j => g[j]);
    const m = hard ? int(r, 2, 4) : 1, k = int(r, 1, 12); g = g.map(n => n*m + k);
    const show = hard ? [0,1,2] : [0,1,2,4], q = pick(r, [6,7,8]);
    return { title: 'Magic window', kind: 'num', answer: String(g[q]),
      how: 'Every row, every column and both diagonals add up to the same total. Which number goes in the gold pane?',
      body: `<ol class="magic">${g.map((n, i) => `<li${i === q ? ' class="q"' : ''}>${show.includes(i) ? n : i === q ? '?' : ''}</li>`).join('')}</ol>`,
      hint: `The number in the middle is ${g[4]}.` };
  }

  const COL = { red:'#d3222f', blue:'#3f9fd0', gold:'#f2b632', white:'#fff', pink:'#ee8fb4' };
  function presents(r, hard) {
    const names = shuffle(r, Object.keys(COL)).slice(0, hard ? 5 : 4), n = names.length;
    const order = shuffle(r, names), all = perms(names, n), digit = {};
    shuffle(r, [1,2,3,4,5,6,7,8,9]).slice(0, n).forEach((d, i) => digit[names[i]] = d);
    const at = (p, x) => p.indexOf(x), pool = [];
    for (const x of names) {
      pool.push({ t: `${x} is not on either end`, f: p => at(p,x) > 0 && at(p,x) < n-1 });
      for (const y of names) if (x !== y) {
        pool.push({ t: `${x} is somewhere to the left of ${y}`, f: p => at(p,x) < at(p,y) });
        if (x < y) {
          pool.push({ t: `${x} is not next to ${y}`, f: p => Math.abs(at(p,x)-at(p,y)) > 1 });
          pool.push({ t: `there is exactly one present between ${x} and ${y}`, f: p => Math.abs(at(p,x)-at(p,y)) === 2 });
          if (!hard) pool.push({ t: `${x} is right next to ${y}`, f: p => Math.abs(at(p,x)-at(p,y)) === 1 });
        }
      }
    }
    let left = all, clues = [];
    for (const c of shuffle(r, pool.filter(c => c.f(order)))) {
      const next = left.filter(c.f);
      if (next.length < left.length) { left = next; clues.push(c); }
      if (left.length === 1) break;
    }
    clues = prune(clues, all, (c, p) => c.f(p));
    const cap = s => s[0].toUpperCase() + s.slice(1);
    return { title: 'Present line-up', kind: 'num', answer: order.map(x => digit[x]).join(''),
      how: 'Put the presents in order from left to right. Then type their numbers in that order.',
      body: `<ul class="boxes">${names.map(x => `<li><svg viewBox="0 0 60 60" aria-hidden="true"><rect x="6" y="22" width="48" height="34" rx="3" fill="${COL[x]}"/><rect x="2" y="16" width="56" height="11" rx="3" fill="${COL[x]}" stroke="#0003"/><path d="M26 16h8v40h-8z" fill="#123d2f"/><path d="M30 16C10 14 14 0 30 14 46 0 50 14 30 16Z" fill="none" stroke="#123d2f" stroke-width="4"/></svg><b>${digit[x]}</b>${x}</li>`).join('')}</ul>
        <ul class="says">${clues.map(c => `<li>${cap(c.t)}.</li>`).join('')}</ul>`,
      hint: `The ${order[0]} present is first.` };
  }

  // Each opened lock gives one piece: a coded letter and how far to move it back.
  // Move them all back, then put the letters in order to break the big code.
  const BIG = { 3: ['ELF','JOY','TOY','ICE'], 4: ['TREE','BELL','GIFT','YULE'], 5: ['HOLLY','MERRY','JOLLY','CANDY','FAIRY','ROBIN','SCARF','SNOWY'] };
  function big(r, n) {
    const answer = pick(r, BIG[n]);
    let mix; do mix = shuffle(r, [...answer]).join(''); while (mix === answer);
    const pieces = [...mix].map(l => { const k = int(r, 3, 9); return { l: shift(l, k), k }; });
    return { title: 'Break the Christmas code', kind: 'abc', answer, big: true, pieces,
      how: 'Here are all the pieces of a secret code. Move each letter back through the alphabet by its number (after A, carry on from Z). Then put the letters in the right order to make a Christmas word.',
      body: `<ul class="pieces">${pieces.map(p => `<li><b>${p.l}</b>back ${p.k}</li>`).join('')}</ul><p class="cipher">${AZ.split('').join(' ')}</p>`,
      hint: `The word starts with ${answer[0]}.` };
  }

  // Team puzzle: only some elves tell the truth. Who ate the mince pies?
  function pies(r, hard) {
    const names = shuffle(r, ['Holly','Carol','Robin','Merry','Jolly','Berry']).slice(0, hard ? 5 : 4), n = names.length;
    for (;;) {
      const who = int(r, 0, n - 1), say = names.map((me, i) => {
        const [x, y] = shuffle(r, names.map((_, j) => j).filter(j => j !== i)), t = int(r, 0, 3);
        return t === 0 ? { t: `It was ${names[x]}.`, f: g => g === x } : t === 1 ? { t: `It was not ${names[x]}.`, f: g => g !== x }
          : t === 2 ? { t: `It was ${names[x]} or ${names[y]}.`, f: g => g === x || g === y } : { t: 'It was not me.', f: g => g !== i };
      });
      const count = g => say.filter(c => c.f(g)).length, k = count(who);
      if (k < 1 || k > n - 2 || names.some((_, g) => g !== who && count(g) === k) || new Set(say.map(c => c.t)).size < n) continue;
      const lies = say.findIndex(c => !c.f(who));
      return { title: 'Who ate the mince pies?', kind: 'abc', answer: names[who].toUpperCase(),
        how: `One elf ate all the mince pies. Exactly ${k} of these ${n} elves ${k === 1 ? 'is' : 'are'} telling the truth. Type the name of the elf who did it.`,
        body: `<ul class="says">${names.map((x, i) => `<li><b>${x}:</b> ${say[i].t}</li>`).join('')}</ul>`,
        hint: `${names[lies]} is not telling the truth.` };
    }
  }

  // English round
  const MUDDLE = ['SNOWFLAKE','REINDEER','CHIMNEY','STOCKING','MISTLETOE','CRACKERS','CHESTNUT','PUDDING','TURKEY','CANDLES','WRAPPING','BLIZZARD'];
  function muddle(r, hard) {
    const answer = pick(r, MUDDLE.filter(w => hard ? w.length > 7 : w.length < 8));
    let mix; do mix = shuffle(r, [...answer]).join(''); while (mix === answer || mix.slice(0, 2) === answer.slice(0, 2));
    return { title: 'Muddled word', kind: 'abc', answer, how: 'Unmuddle these letters to make one Christmas word. Use every letter once.',
      body: `<ul class="pieces">${[...mix].map(l => `<li><b>${l}</b></li>`).join('')}</ul>`, hint: `It starts with ${answer.slice(0, 2)}.` };
  }
  const NOVOWEL = ['SILENT NIGHT','JINGLE BELLS','DECK THE HALLS','MINCE PIES','MULLED WINE','ROAST TURKEY','LITTLE DONKEY','GINGERBREAD','CANDY CANE','CHRISTMAS EVE','BOXING DAY','NORTH POLE'].filter(w => w.replace(/ /g, '').length < 13);
  function vowels(r, hard) {
    const w = pick(r, NOVOWEL), bare = w.replace(/[AEIOU]/g, '');
    let show = bare;
    if (hard) { const l = [...bare.replace(/ /g, '')]; show = ''; while (l.length) show += l.splice(0, l.length < 5 ? l.length : int(r, 2, 3)).join('') + ' '; }
    return { title: 'Missing vowels', kind: 'abc', answer: w.replace(/ /g, ''),
      how: `Something Christmassy has lost all its vowels: A, E, I, O and U.${hard ? ' The gaps are in the wrong places too!' : ''} Type the whole thing with no spaces.`,
      body: `<p class="cipher">${show.trim().split(' ').map(x => `<span>${x}</span>`).join(' ')}</p>`, hint: `It starts with ${w.slice(0, 2)}.` };
  }
  const MEAN = [['FRANKINCENSE','A sweet-smelling gift that one of the wise men brought'],['BENEVOLENT','Kind and generous, like Father Christmas'],['EPIPHANY','The Christian festival on 6 January'],
    ['NOSTALGIA','A warm, slightly sad longing for the past'],['ABUNDANCE','A very large amount of something, like food on Christmas Day'],['HIBERNATE','To sleep through the whole winter'],
    ['PANTOMIME','A funny Christmas play where the crowd shouts "He\'s behind you!"'],['GLUTTONY','The habit of eating and drinking far too much'],['POINSETTIA','A Christmas plant with big red leaves, named after an American'],['CONVIVIAL','Friendly, lively and fun to be with, like a good party']];
  function meaning(r, hard) {
    const [answer, m] = pick(r, MEAN);
    return { title: 'What is the word?', kind: 'abc', answer, how: `Which word means this? You have to spell it right. It starts with ${hard ? answer[0] : answer.slice(0, 3)}.`,
      body: `<p class="mean">${m}</p>`, hint: `It starts with ${answer.slice(0, 3)} and ends with ${answer.slice(-2)}.` };
  }

  const TYPES = { safe, sums, letter, lights, sequence, magic, presents, pies, muddle, vowels, meaning, big: (r, hard) => big(r, hard ? 5 : 4) };
  const ROUNDS = [
    { name: 'Code words', about: 'Secret codes that turn into words', kinds: ['letter', 'lights', 'big'] },
    { name: 'Maths', about: 'Sums, number patterns and a magic window', kinds: ['sums', 'sequence', 'magic'] },
    { name: 'Team puzzles', about: 'Two teams work together on tricky puzzles', kinds: ['presents', 'pies', 'safe'], team: true },
    { name: 'English', about: 'Muddled words, missing vowels and spelling', kinds: ['muddle', 'vowels', 'meaning'] },
  ];
  const make = (seed, round, hard) => { const r = rng(seed); return ROUNDS[round].kinds.map(k => TYPES[k](r, hard)); };
  // Everyone is in one room, so pick a race whose answers haven't been heard yet.
  const freshSeed = (round, hard, usedSeeds, random) => {
    const heard = new Set(usedSeeds.flatMap(s => make(s, round, hard).map(p => p.answer)));
    let best = 0, least = Infinity;
    for (let i = 0; i < 150 && least; i++) {
      const s = random(), same = make(s, round, hard).filter(p => heard.has(p.answer)).length;
      if (same < least) { least = same; best = s; }
    }
    return best;
  };
  return { make, freshSeed, ROUNDS, TYPES, rng, score, shift, AZ };
})();
if (typeof module !== 'undefined') module.exports = Puzzles;
