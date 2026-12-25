export const CSMATH_SCENARIOS = [
  {
    id: "euler1736",
    domain: "math",
    year: 1736,
    inventor: { sl: "Leonhard Euler", en: "Leonhard Euler" },
    title: { sl: "Sedem mostov čez Pregolo", en: "Seven Bridges over the Pregel" },
    subtitle: { sl: "Ali lahko prehodiš vsak most natanko enkrat? In zakaj je pomembno, da odgovor ne zahteva preizkušanja vseh poti?", en: "Can you cross every bridge exactly once? And why does it matter that the answer needs no trial of every route?" },
    place: { sl: "Königsberg (Kaliningrad)", en: "Königsberg" },
    microlab: "euler_bridges",
    era_inventory: {
      sl: [
        "Pero, črnilo in papir; vse račune je treba narediti ročno, v latinščini.",
        "Euler živi v Sankt Peterburgu in mesto pozna le iz pisem (npr. od gdanskega župana Carla Ehlerja) in zemljevida.",
        "Leibnizova zamisel o „geometriji lege“ (geometria situs) obstaja le kot nejasna obljuba brez metode.",
        "Ni pojmov ali zapisov za mreže povezav; matematika tistega časa se ukvarja z dolžinami, koti in količinami."
      ],
      en: [
        "Quill, ink and paper; every calculation is done by hand, in Latin.",
        "Euler lives in St Petersburg and knows the city only from letters (e.g. from Danzig mayor Carl Ehler) and a map.",
        "Leibniz’s idea of a “geometry of position” (geometria situs) exists only as a vague promise without a method.",
        "There are no concepts or notation for networks of connections; mathematics of the time deals with lengths, angles and quantities."
      ]
    },
    contrasting_cases: {
      sl: [
        "Primer A (deluje / preprost): Reka z enim otokom in tremi mostovi – dva mostova do severnega brega, eden do južnega. Sprehod, ki prečka vsak most enkrat, obstaja, a le če začneš na pravem kraju.",
        "Primer B (odpove / kontrast): Königsberg s štirimi kopnimi deli in sedmimi mostovi. Meščani so ga leta preizkušali na nedeljskih sprehodih – nikomur ni uspelo, nihče pa ni znal povedati, zakaj."
      ],
      en: [
        "Case A (works / simple): A river with one island and three bridges – two to the north bank, one to the south bank. A walk crossing each bridge once exists, but only if you start in the right place.",
        "Case B (fails / contrast): Königsberg with four land areas and seven bridges. Townspeople tried it for years on Sunday walks – nobody succeeded, and nobody could say why."
      ]
    },
    levels: {
      os: {
        scene: { sl: "Je pomlad 1736. Reka Pregola teče skozi Königsberg in obdaja dva otoka. Sedem mostov povezuje otoka in oba bregova. Meščani stavijo: kdo zna narediti sprehod, ki gre čez vsak most natanko enkrat? Vsi poskusi so se končali z enim mostom preveč ali enim premalo.", en: "It is spring 1736. The Pregel river flows through Königsberg and wraps around two islands. Seven bridges connect the islands and both banks. The townspeople make bets: who can take a walk that crosses every bridge exactly once? Every attempt has ended with one bridge too many or one too few." },
        question: { sl: "Ali tak sprehod obstaja? Ne išči ga s poskušanjem – poišči razlog, zakaj bi bil mogoč ali nemogoč, in ga povej tako, da prepriča sošolca.", en: "Does such a walk exist? Don’t search by trial and error – find a reason why it would be possible or impossible, and explain it so that it convinces a classmate." },
        math_note: { sl: "Namig za učitelja: dolžine mostov, oblika otokov in širina reke niso pomembne. Pomembno je samo, kateri kos kopnega je s katerim povezan in koliko mostov se dotika vsakega kosa.", en: "Teacher’s note: bridge lengths, island shapes and river width do not matter. What matters is only which piece of land is connected to which, and how many bridges touch each piece." }
      },
      ss: {
        scene: { sl: "Euler je dobil pismo iz Gdanska: ali je problem mostov sploh matematika? Opaža, da bi pregled vseh zaporedij sedmih mostov pomenil na tisoče možnosti in da tak pregled ne bi deloval za mesto z 20 ali 50 mostovi. Potrebuje pravilo, ki odgovori takoj.", en: "Euler has received a letter from Danzig: is the bridge problem even mathematics? He notes that checking every ordering of seven bridges would mean thousands of possibilities, and that such a check would not work for a city with 20 or 50 bridges. He needs a rule that answers immediately." },
        question: { sl: "Poišči splošen pogoj, ki za katerokoli razporeditev kopnih delov in mostov pove, ali sprehod čez vsak most natanko enkrat obstaja. Koliko kopnih delov sme imeti „nenavadno“ lastnost in zakaj? Preveri pogoj na Königsbergu (kopna imajo 5, 3, 3 in 3 mostove).", en: "Find a general condition that tells, for any arrangement of land areas and bridges, whether a walk crossing every bridge exactly once exists. How many land areas may have an “unusual” property, and why? Test your condition on Königsberg (the land areas have 5, 3, 3 and 3 bridges)." },
        math_note: { sl: "Količinski odnos: vsak most se dotika natanko dveh kopnih, zato je vsota mostov pri vseh kopnih dvakratnik števila mostov (pri Königsbergu 5+3+3+3 = 14 = 2·7). Grobo štetje zaporedij: 7! = 5040 vrstnih redov mostov, še preden upoštevaš smeri.", en: "Quantitative relation: each bridge touches exactly two land areas, so the sum of bridge counts over all land areas is twice the number of bridges (for Königsberg 5+3+3+3 = 14 = 2·7). Brute-force count: 7! = 5040 bridge orderings, before even considering directions." }
      },
      uni: {
        scene: { sl: "Euler v razpravi za peterburško akademijo kopna označi s črkami A–D in mostove z a–g. Sprehod zapiše kot niz črk kopnih. Sprašuje se, koliko črk mora imeti tak niz in kolikokrat se mora pojaviti vsaka črka.", en: "In his paper for the St Petersburg Academy, Euler labels the land areas A–D and the bridges a–g. He records a walk as a string of land letters. He asks how long such a string must be and how many times each letter must appear." },
        question: { sl: "Formuliraj in dokaži nujni pogoj za obstoj sprehoda čez vse mostove natanko enkrat (odprtega in zaprtega). Ali je pogoj tudi zadosten? Kaj potrebuješ dodatno (namig: povezanost) in kako bi dokazal zadostnost konstruktivno? Kako se rezultat spremeni, če so mostovi enosmerni?", en: "Formulate and prove a necessary condition for the existence of a walk crossing all bridges exactly once (open and closed). Is the condition also sufficient? What else do you need (hint: connectedness), and how would you prove sufficiency constructively? How does the result change if bridges are one-way?" },
        math_note: { sl: "Zgodovinska natančnost: Euler je dokazal le nujnost; zadostnost je strogo dokazal Carl Hierholzer (objavljeno 1873). Odprte razširitve: problem kitajskega poštarja (najkrajši obhod, ki ponovi nekatere mostove), štetje vseh takih sprehodov (#P-težko v splošnem).", en: "Historical accuracy: Euler proved only necessity; sufficiency was rigorously proven by Carl Hierholzer (published 1873). Open extensions: the Chinese postman problem (shortest tour repeating some bridges), counting all such walks (#P-hard in general)." }
      }
    },
    milestones: [
      { id: "m1", label: { sl: "Abstrakcija: pomembni so le kopni deli in povezave med njimi, ne razdalje ali oblike.", en: "Abstraction: only land areas and their connections matter, not distances or shapes." }, keywords: ["kopn", "otok", "poveza", "oblik", "razdalj", "abstrah", "land", "island", "connect", "shape", "distance", "abstract"] },
      { id: "m2", label: { sl: "Štetje mostov ob vsakem kopnem delu; vsak prihod zahteva odhod.", en: "Counting bridges at each land area; every arrival requires a departure." }, keywords: ["preštej", "štej", "število most", "prihod", "odhod", "vstop", "izstop", "count", "number of bridges", "arriv", "leav", "enter", "exit"] },
      { id: "m3", label: { sl: "Kopno, ki ni začetek ali konec, mora imeti sodo število mostov; liho jih imata lahko največ dva kraja.", en: "A land area that is neither start nor end must have an even number of bridges; at most two places may have an odd number." }, keywords: ["sod", "lih", "pari", "v parih", "največ dv", "začet", "konec", "even", "odd", "pair", "at most two", "start", "end"] },
      { id: "m4", label: { sl: "Sklep: Königsberg ima štiri kopna z lihim številom mostov, zato je sprehod nemogoč.", en: "Conclusion: Königsberg has four land areas with an odd number of bridges, so the walk is impossible." }, keywords: ["nemogoč", "ne obstaja", "štiri lih", "nikoli", "impossib", "does not exist", "four odd", "never", "cannot"] }
    ],
    hints: [
      { tier: 1, type: { sl: "Usmeritveno vprašanje", en: "Guiding question" }, text: { sl: "Če bi zemljevid narisal na gumijasto ploščo in jo raztegnil, bi se odgovor spremenil? Kaj na zemljevidu je za ta problem res pomembno?", en: "If you drew the map on a rubber sheet and stretched it, would the answer change? What on the map actually matters for this problem?" }, covers: ["m1"] },
      { tier: 2, type: { sl: "Analogni namig", en: "Analogical hint" }, text: { sl: "Pomisli na sobo z več vrati, skozi katera smeš iti vsaka le enkrat. Vsakič ko vstopiš, moraš tudi izstopiti – razen morda na začetku ali na koncu. Kaj to pove o številu vrat?", en: "Think of a room with several doors, each of which you may pass through only once. Every time you enter, you must also leave – except perhaps at the start or the end. What does that say about the number of doors?" }, covers: ["m1", "m2"] },
      { tier: 3, type: { sl: "Strukturni okvir (brez rešitve)", en: "Structural frame (no solution)" }, text: { sl: "1) Nariši vsak kopni del kot piko in vsak most kot črto. 2) Ob vsaki piki zapiši, koliko črt se je dotika. 3) Za piko, ki ni začetek ne konec: kako se morajo prihodi in odhodi ujemati? 4) Koliko pik sme ta pogoj kršiti? Preveri na Königsbergu.", en: "1) Draw each land area as a dot and each bridge as a line. 2) Next to each dot, write how many lines touch it. 3) For a dot that is neither start nor end: how must arrivals and departures match up? 4) How many dots may break this condition? Check Königsberg." }, covers: ["m1", "m2", "m3"] }
    ],
    spoiler_roots: ["graf", "graph", "vozlišč", "vozlisc", "vertex", "vertic", "stopnj", "degree", "eulerjev", "eulerian", "rokovanj", "handshak"],
    anachronisms: {
      sl: ["Računalniško preizkušanje vseh poti (računalniki ne obstajajo še 200 let).", "Beseda „graf“ za mrežo povezav (Sylvester jo uvede šele 1878).", "Sklicevanje na Hierholzerjev postopek (objavljen 1873)."],
      en: ["Computer search of all routes (computers won’t exist for 200 years).", "The word “graph” for a network of connections (introduced by Sylvester only in 1878).", "Citing Hierholzer’s algorithm (published 1873)."]
    },
    alternatives_ok: [
      {
        id: "alt1",
        title: { sl: "Sistematično preizkušanje vseh zaporedij", en: "Systematic enumeration of all sequences" },
        keywords: ["preizkus", "vse možnost", "vsa zaporedj", "seznam", "drevo poti", "try all", "every possib", "all sequenc", "enumerat", "brute"],
        evaluation: { sl: "Pravilno, a nepraktično: za sedem mostov je to izvedljivo z veliko potrpežljivosti, in Euler je to pot v razpravi sam omenil ter zavrnil kot preveč zamudno in nespološno. Ne pove, zakaj odgovor je tak, in ne deluje za večja mesta.", en: "Correct but impractical: for seven bridges it is feasible with great patience, and Euler himself mentioned and rejected this approach in his paper as too laborious and not general. It doesn’t explain why the answer is what it is, and it doesn’t scale to larger cities." },
        seed_prompt: { sl: "Ko preizkušaš zaporedja, ali opaziš, kje se vsak neuspešen poskus „zatakne“? Ali se vedno zatakne pri istem tipu kopnega?", en: "As you try sequences, do you notice where each failed attempt “gets stuck”? Does it always get stuck at the same kind of land area?" }
      },
      {
        id: "alt2",
        title: { sl: "Spremeni mesto: dodaj ali odstrani most", en: "Change the city: add or remove a bridge" },
        keywords: ["dodaj most", "nov most", "odstran", "poruš", "add a bridge", "new bridge", "remov", "demolish"],
        evaluation: { sl: "Odlično inženirsko vprašanje. En dodaten most med dvema kopnima z lihim številom mostov naredi sprehod mogoč. Zgodovinsko so mostove res dodajali in rušili (zlasti v 2. svetovni vojni), zato se je odgovor v današnjem Kaliningradu spremenil.", en: "An excellent engineering question. One extra bridge between two land areas with an odd number of bridges makes the walk possible. Historically, bridges really were added and destroyed (especially in WWII), so the answer changed for today’s Kaliningrad." },
        seed_prompt: { sl: "Koliko mostov najmanj moraš dodati, da sprehod postane mogoč – in koliko, da se konča tam, kjer se je začel? Ali obstaja splošno pravilo?", en: "What is the minimum number of bridges you must add to make the walk possible – and how many for it to end where it started? Is there a general rule?" }
      }
    ],
    reveal: {
      title: { sl: "Euler in rojstvo teorije grafov", en: "Euler and the birth of graph theory" },
      summary: { sl: "Euler je leta 1735/36 pokazal, da je pomembna le struktura povezav. Kopna so vozlišča, mostovi povezave, število mostov ob kopnem pa stopnja vozlišča. Ker vsak vmesni obisk porabi en most za prihod in enega za odhod, ima lihe stopnje lahko le začetek in konec. Königsberg ima štiri vozlišča lihe stopnje (5, 3, 3, 3), zato sprehoda ni. Razprava „Solutio problematis ad geometriam situs pertinentis“ je izšla 1741.", en: "In 1735/36 Euler showed that only the structure of connections matters. Land areas are vertices, bridges are edges, and the number of bridges at a land area is the degree of the vertex. Since each intermediate visit uses one bridge to arrive and one to leave, only the start and end may have odd degree. Königsberg has four vertices of odd degree (5, 3, 3, 3), so no walk exists. The paper “Solutio problematis ad geometriam situs pertinentis” appeared in 1741." },
      why_it_worked: { sl: "Euler je zavrgel vse, kar ni vplivalo na odgovor (dolžine, oblike), in namesto iskanja poti preštel lokalno lastnost, ki jo mora imeti vsaka rešitev. Lokalna invarianta je nadomestila eksponentno iskanje.", en: "Euler discarded everything that did not affect the answer (lengths, shapes) and, instead of searching for routes, counted a local property every solution must have. A local invariant replaced exponential search." },
      sources: [
        { label: "Euler Archive – E53: Solutio problematis ad geometriam situs pertinentis", url: "https://scholarlycommons.pacific.edu/euler-works/53/" },
        { label: "MAA Convergence – Leonard Euler’s Solution to the Königsberg Bridge Problem", url: "https://www.maa.org/press/periodicals/convergence/leonard-eulers-solution-to-the-konigsberg-bridge-problem" }
      ]
    },
    transfer_check: {
      question: { sl: "Muzej ima štiri dvorane. Dvorana 1 ima 3 vrata, dvorana 2 ima 3 vrata, dvorani 3 in 4 imata po 2 vrata; vsaka vrata povezujejo dve dvorani in vse dvorane so dosegljive. Ali lahko čuvaj gre skozi vsaka vrata natanko enkrat?", en: "A museum has four halls. Hall 1 has 3 doors, hall 2 has 3 doors, halls 3 and 4 have 2 doors each; every door connects two halls and all halls are reachable. Can the guard pass through every door exactly once?" },
      options: [
        { id: "a", text: { sl: "Ne, ker imata dve dvorani liho število vrat.", en: "No, because two halls have an odd number of doors." }, correct: false, explain: { sl: "Dve dvorani z lihim številom vrat sta dovoljeni: to sta lahko začetek in konec obhoda.", en: "Two halls with an odd number of doors are allowed: they can be the start and the end of the walk." } },
        { id: "b", text: { sl: "Da, če začne v dvorani 1 ali 2 in konča v drugi od teh dveh.", en: "Yes, if he starts in hall 1 or 2 and ends in the other one of these two." }, correct: true, explain: { sl: "Pri dvoranah 3 in 4 se vsak vstop ujema z izstopom (sodo število vrat). Lihi dvorani 1 in 2 morata biti začetek in konec.", en: "At halls 3 and 4 every entry pairs with an exit (even number of doors). The odd halls 1 and 2 must be the start and the end." } },
        { id: "c", text: { sl: "Da, ne glede na to, kje začne.", en: "Yes, no matter where he starts." }, correct: false, explain: { sl: "Če začne v dvorani 3 ali 4, se bo zataknil: lihi dvorani bi morali biti obe „vmesni“, kar je nemogoče.", en: "If he starts in hall 3 or 4 he will get stuck: both odd halls would have to be “intermediate”, which is impossible." } }
      ]
    },
    r4_baseline: { sl: "Brez AI igralec običajno riše poti na papir, po nekaj neuspehih zaključi „ne gre“, a razloga ne zna posplošiti na drugo mesto.", en: "Without AI, a player typically sketches routes on paper, concludes “it doesn’t work” after a few failures, but cannot generalise the reason to another city." }
  },
  {
    id: "turing1936",
    domain: "computers",
    year: 1936,
    inventor: { sl: "Alan Turing", en: "Alan Turing" },
    title: { sl: "Stroj, ki prebere drug stroj", en: "The Machine That Reads Another Machine" },
    subtitle: { sl: "Ali lahko en sam stroj s trakom opravi delo vsakega drugega računskega stroja – in kaj to pove o mejah računanja?", en: "Can a single tape machine do the work of every other computing machine – and what does that say about the limits of computation?" },
    place: { sl: "Cambridge, Anglija", en: "Cambridge, England" },
    microlab: "turing_tape",
    era_inventory: {
      sl: [
        "„Računalnik“ je človek s svinčnikom, papirjem in navodili; elektronskih računalnikov še ni.",
        "Hilbertov Entscheidungsproblem (1928): ali obstaja mehanski postopek, ki za vsako logično trditev odloči, ali je dokazljiva?",
        "Gödlova izreka o nepopolnosti (1931) in Newmanova predavanja o osnovah matematike v Cambridgeu (1935).",
        "Mehanske naprave obstajajo (pisalni stroji, tabulatorji z luknjanimi karticami), vsaka pa opravlja le eno vrsto dela."
      ],
      en: [
        "A “computer” is a person with pencil, paper and instructions; electronic computers do not yet exist.",
        "Hilbert’s Entscheidungsproblem (1928): is there a mechanical procedure that decides, for every logical statement, whether it is provable?",
        "Gödel’s incompleteness theorems (1931) and Newman’s lectures on the foundations of mathematics in Cambridge (1935).",
        "Mechanical devices exist (typewriters, punched-card tabulators), but each performs only one kind of job."
      ]
    },
    contrasting_cases: {
      sl: [
        "Primer A (deluje / preprost): Majhen stroj z dvema stanjema, ki na trak izmenično piše 0 in 1. Njegova navodila so kratka tabela: v tem stanju, ko vidiš to, napiši to, premakni se, preidi v tisto stanje.",
        "Primer B (odpove / kontrast): Za vsako novo nalogo izdelati nov stroj z novo tabelo. Tako nikoli ne moreš govoriti o „vseh postopkih hkrati“ – kar pa Hilbertovo vprašanje zahteva."
      ],
      en: [
        "Case A (works / simple): A small two-state machine that alternately writes 0 and 1 on the tape. Its instructions are a short table: in this state, when you see this, write that, move, go to that state.",
        "Case B (fails / contrast): Building a new machine with a new table for every new task. That way you can never reason about “all procedures at once” – which is exactly what Hilbert’s question requires."
      ]
    },
    levels: {
      os: {
        scene: { sl: "Cambridge, 1936. Mladi matematik Alan Turing teče po travnikih in razmišlja: kaj točno počne človek, ko računa? Gleda en znak na papirju, si zapomni, kje je ostal, nekaj napiše in se premakne. Predstavlja si zelo dolg trak, razdeljen na kvadratke, in preprost stroj, ki bere en kvadratek naenkrat.", en: "Cambridge, 1936. Young mathematician Alan Turing runs across the meadows, thinking: what exactly does a person do when they calculate? They look at one symbol on the paper, remember where they are, write something and move on. He imagines a very long tape divided into squares and a simple machine that reads one square at a time." },
        question: { sl: "Imaš veliko takih strojev: eden sešteva, drugi množi, tretji prepisuje. Ali lahko izdelaš EN stroj, ki zna opraviti delo kateregakoli izmed njih – ne da bi ga znova sestavljal? Kaj bi mu moral dati?", en: "You have many such machines: one adds, another multiplies, a third copies. Can you build ONE machine that can do the job of any of them – without rebuilding it? What would you have to give it?" },
        math_note: { sl: "Namig za učitelja: navodila vsakega stroja so končna tabela vrstic. Tabelo lahko zapišemo s črkami – in črke lahko napišemo na trak.", en: "Teacher’s note: each machine’s instructions are a finite table of rows. A table can be written with letters – and letters can be written on a tape." }
      },
      ss: {
        scene: { sl: "Turing je pokazal, da vsak postopek, ki ga človek opravi „mehansko“, lahko razbije na korake: preberi znak, zapiši znak, premakni se levo ali desno, spremeni notranje stanje. Stroj z n stanji in k znaki ima tabelo z največ n·k vrsticami. Zdaj se sprašuje, ali lahko tabelo samo spremeni v podatke.", en: "Turing has shown that any procedure a person carries out “mechanically” can be broken into steps: read a symbol, write a symbol, move left or right, change internal state. A machine with n states and k symbols has a table with at most n·k rows. Now he wonders whether the table itself can be turned into data." },
        question: { sl: "Načrtuj, kako bi tabelo poljubnega stroja zapisal kot niz znakov iz majhne stalne abecede. Nato opiši, kaj mora en stalen stroj početi, da ob takem zapisu na traku korak za korakom posnema opisani stroj. Kje na traku hrani trenutno stanje in znak, ki ga „gleda“ posnemani stroj?", en: "Design how you would write the table of an arbitrary machine as a string over a small fixed alphabet. Then describe what one fixed machine must do so that, given such a description on its tape, it imitates the described machine step by step. Where on the tape does it keep the current state and the symbol the imitated machine is “looking at”?" },
        math_note: { sl: "Količinski odnos: če vsako vrstico zapišeš s stalnim številom znakov za stanje in simbol (npr. stanje q_i kot D, ki mu sledi i-krat A), je dolžina opisa sorazmerna z n·k·log(n). Ker je vsak opis končen niz, je strojev števno mnogo – realnih števil pa neštevno, zato nekatera realna števila ni mogoče izračunati.", en: "Quantitative relation: if each row is written with a fixed number of symbols per state and symbol (e.g. state q_i as D followed by i A’s), the description length grows with n·k·log(n). Since every description is a finite string, there are countably many machines – but uncountably many real numbers, so some reals cannot be computed." }
      },
      uni: {
        scene: { sl: "Turing zapiše vsak stroj kot „standardni opis“ in ga pretvori v naravno število. Ima stroj, ki ob opisu kateregakoli stroja na traku izpiše isto zaporedje kot ta stroj. Zdaj se vrne k Hilbertu: ali lahko kak stroj za vsak opis odloči, ali opisani stroj kdaj neha izpisovati števke?", en: "Turing writes each machine as a “standard description” and converts it to a natural number. He has a machine that, given the description of any machine on its tape, prints the same sequence as that machine. Now he returns to Hilbert: can any machine decide, for every description, whether the described machine ever stops printing digits?" },
        question: { sl: "Dokaži, da tak odločevalni stroj ne more obstajati (diagonalni argument nad opisi). Nato pokaži, kako iz tega sledi negativen odgovor na Entscheidungsproblem: zapiši vprašanje o obnašanju stroja kot formulo logike prvega reda. Kakšna je minimalna režija posnemanja (čas, prostor)?", en: "Prove that such a deciding machine cannot exist (a diagonal argument over descriptions). Then show how a negative answer to the Entscheidungsproblem follows: express a question about a machine’s behaviour as a first-order logic formula. What is the minimal overhead of imitation (time, space)?" },
        math_note: { sl: "Zgodovinska natančnost: Turing je uporabljal „krožno-proste“ stroje, ne današnjega problema ustavitve (izraz se pojavi šele v 1950-ih, pri Davisu). Church je neodvisno prišel do istega negativnega odgovora z λ-računom (1936). Odprte razširitve: najmanjši stroji te vrste (pari stanje–simbol), invariančni izrek Kolmogorovske kompleksnosti, Busy Beaver (BB(5) formalno dokazan 2024).", en: "Historical accuracy: Turing used “circle-free” machines, not today’s halting problem (the term appears only in the 1950s, with Davis). Church independently reached the same negative answer with the λ-calculus (1936). Open extensions: the smallest machines of this kind (state–symbol pairs), the invariance theorem of Kolmogorov complexity, Busy Beaver (BB(5) formally proven in 2024)." }
      }
    },
    milestones: [
      { id: "m1", label: { sl: "Vsak mehanski postopek razbijemo na elementarne korake s končno tabelo navodil.", en: "Any mechanical procedure breaks down into elementary steps with a finite table of instructions." }, keywords: ["korak", "tabel", "stanj", "preber", "zapiš", "premak", "step", "table", "state", "read", "write", "move"] },
      { id: "m2", label: { sl: "Tabelo stroja lahko zapišemo kot niz znakov – navodila postanejo podatki na traku.", en: "A machine’s table can be written as a string of symbols – instructions become data on the tape." }, keywords: ["zapis", "kodir", "opis", "niz", "navodila na trak", "podatk", "encod", "descri", "string", "instructions on the tape", "data", "number"] },
      { id: "m3", label: { sl: "En stalen stroj bere opis in korak za korakom posnema opisani stroj, pri čemer si označuje trenutno stanje in položaj.", en: "One fixed machine reads the description and imitates the described machine step by step, marking current state and position." }, keywords: ["posnem", "en stroj", "isti stroj", "označ", "sledi", "korak za korak", "imitat", "one machine", "same machine", "mark", "step by step", "simulat"] },
      { id: "m4", label: { sl: "Diagonalni argument: noben stroj ne more o vseh opisih odločiti, ali se obnašajo „lepo“ – zato je Entscheidungsproblem nerešljiv.", en: "Diagonal argument: no machine can decide for all descriptions whether they behave “well” – so the Entscheidungsproblem is unsolvable." }, keywords: ["diagonal", "protisloven", "samega sebe", "nerešljiv", "odloč", "contradict", "itself", "unsolvab", "undecid", "decide", "entscheidung"] }
    ],
    hints: [
      { tier: 1, type: { sl: "Usmeritveno vprašanje", en: "Guiding question" }, text: { sl: "Kaj točno razlikuje stroj, ki sešteva, od stroja, ki množi? Kovina in kolesca – ali nekaj, kar bi lahko zapisal na list papirja?", en: "What exactly distinguishes a machine that adds from one that multiplies? Metal and gears – or something you could write on a sheet of paper?" }, covers: ["m1"] },
      { tier: 2, type: { sl: "Analogni namig", en: "Analogical hint" }, text: { sl: "Kuhar ne potrebuje nove kuhinje za vsako jed; potrebuje recept. Recept je napisan z istimi črkami kot vse drugo. Kaj, če bi bil „recept“ za stroj napisan na istem traku, s katerim stroj dela?", en: "A cook doesn’t need a new kitchen for every dish; they need a recipe. A recipe is written with the same letters as everything else. What if the “recipe” for a machine were written on the very tape the machine works on?" }, covers: ["m1", "m2"] },
      { tier: 3, type: { sl: "Strukturni okvir (brez rešitve)", en: "Structural frame (no solution)" }, text: { sl: "Razdeli trak na dva dela: (1) zapis tabele posnemanega stroja, (2) njegov delovni trak. Za vsak posnemani korak premisli: kako stalni stroj najde trenutno stanje, kako poišče ustrezno vrstico tabele, kako izvede zapis in premik ter kako si zapomni novo stanje – z le končno mnogo lastnimi stanji.", en: "Split the tape into two parts: (1) the written table of the imitated machine, (2) its working tape. For each imitated step, think through: how the fixed machine finds the current state, how it locates the matching table row, how it performs the write and move, and how it records the new state – with only finitely many states of its own." }, covers: ["m1", "m2", "m3"] }
    ],
    spoiler_roots: ["univerzal", "universal", "turingov stroj", "turing machine", "interpret", "emulat", "emulir", "shranjenim program", "stored-program", "stored program", "halting"],
    anachronisms: {
      sl: ["Elektronski računalnik s shranjenim programom (prvi delujejo šele 1948–49).", "Programski jeziki ali prevajalniki (1950-a leta).", "Izraz „problem ustavitve“ (uveljavi se v 1950-ih)."],
      en: ["An electronic stored-program computer (the first ones run only in 1948–49).", "Programming languages or compilers (1950s).", "The term “halting problem” (established in the 1950s)."]
    },
    alternatives_ok: [
      {
        id: "alt1",
        title: { sl: "Funkcije, definirane s substitucijo (λ-račun)", en: "Functions defined by substitution (λ-calculus)" },
        keywords: ["lambda", "λ", "funkcij", "substitu", "church", "function"],
        evaluation: { sl: "Popolnoma veljavna pot: Alonzo Church je istega leta z λ-računom dokazal nerešljivost Entscheidungsproblema. Pozneje je bilo dokazano, da sta oba modela enako močna. Gödel pa je bil šele s Turingovo „mehansko“ analizo prepričan, da model zajame vse, kar je izračunljivo.", en: "A fully valid path: Alonzo Church proved the unsolvability of the Entscheidungsproblem the same year using the λ-calculus. Both models were later shown to be equally powerful. Gödel, however, became convinced that the model captured everything computable only through Turing’s “mechanical” analysis." },
        seed_prompt: { sl: "Kako bi prepričal skeptika, da tvoja definicija zajame VSE, kar lahko človek izračuna s svinčnikom – ne le tiste funkcije, ki si jih znaš zapisati?", en: "How would you convince a sceptic that your definition captures EVERYTHING a person can compute with a pencil – not just the functions you know how to write down?" }
      },
      {
        id: "alt2",
        title: { sl: "Oštevilčenje formul in postopkov (aritmetizacija)", en: "Numbering formulas and procedures (arithmetisation)" },
        keywords: ["oštevil", "številk", "gödel", "kodiranje s števil", "rekurziv", "numbering", "godel", "gödel", "recursive", "arithmet"],
        evaluation: { sl: "Močna in zgodovinsko utemeljena ideja (Gödel, 1931): vsako formulo zapišemo kot število. Je ključni gradnik, a sama po sebi še ne pove, kaj je „mehanski postopek“; potrebuje model izračuna, ki ga oštevilčiš.", en: "A powerful, historically grounded idea (Gödel, 1931): write every formula as a number. It is a key building block, but on its own it does not say what a “mechanical procedure” is; it needs a model of computation to number." },
        seed_prompt: { sl: "Če lahko vsak postopek zapišeš kot število, ali lahko postopek kot vhod dobi lastno število? Kaj se zgodi, če ga vprašaš o samem sebi?", en: "If every procedure can be written as a number, can a procedure receive its own number as input? What happens if you ask it about itself?" }
      }
    ],
    reveal: {
      title: { sl: "Univerzalni Turingov stroj", en: "The Universal Turing Machine" },
      summary: { sl: "V članku „On Computable Numbers, with an Application to the Entscheidungsproblem“ (prejet maja 1936) je Turing opisal univerzalni stroj U: ob standardnem opisu poljubnega stroja M na traku U izračuna isto kot M. Z diagonalnim argumentom je pokazal, da noben stroj ne more za vse opise odločiti, ali so krožno-prosti, in iz tega izpeljal, da Hilbertov Entscheidungsproblem nima rešitve.", en: "In “On Computable Numbers, with an Application to the Entscheidungsproblem” (received May 1936), Turing described the universal machine U: given the standard description of any machine M on its tape, U computes the same as M. With a diagonal argument he showed that no machine can decide for all descriptions whether they are circle-free, and from this derived that Hilbert’s Entscheidungsproblem has no solution." },
      why_it_worked: { sl: "Turing je analiziral človeka, ki računa, namesto da bi izhajal iz obstoječih naprav, in navodila obravnaval kot podatke. Ta premik – program je le zapis na traku – je kasneje postal temelj računalnikov s shranjenim programom.", en: "Turing analysed a human computing rather than existing devices, and treated instructions as data. That shift – a program is just a record on the tape – later became the foundation of stored-program computers." },
      sources: [
        { label: "Turing (1936), On Computable Numbers, Proc. London Math. Soc.", url: "https://doi.org/10.1112/plms/s2-42.1.230" },
        { label: "Stanford Encyclopedia of Philosophy – Turing Machines", url: "https://plato.stanford.edu/entries/turing-machine/" }
      ]
    },
    transfer_check: {
      question: { sl: "Tovarna ima kuhinjskega robota, ki zna le štiri osnovne gibe. Inženirji želijo, da bi pripravil katerokoli jed, tudi recepte, ki jih še nihče ni izumil. Katera zasnova je prava?", en: "A factory has a kitchen robot that knows only four basic moves. The engineers want it to prepare any dish, including recipes nobody has invented yet. Which design is right?" },
      options: [
        { id: "a", text: { sl: "Za vsak recept izdelaj novega robota s prilagojenimi gibi.", en: "Build a new robot with adapted moves for every recipe." }, correct: false, explain: { sl: "To deluje za znane recepte, ne pa za prihodnje; vsaka nova jed zahteva novo napravo.", en: "This works for known recipes but not future ones; every new dish needs a new device." } },
        { id: "b", text: { sl: "Vsak recept zapiši kot zaporedje kod iz iste abecede na kartico; en robot kartico bere in korak za korakom izvaja, pri tem pa si označuje, kje je.", en: "Write each recipe as a sequence of codes from the same alphabet on a card; one robot reads the card and executes it step by step, marking where it is." }, correct: true, explain: { sl: "Navodila postanejo podatki. En stalen stroj, ki bere opis, zmore vse, kar je mogoče opisati s temi gibi.", en: "Instructions become data. One fixed machine that reads descriptions can do anything expressible with those moves." } },
        { id: "c", text: { sl: "Robotu vgradi pomnilnik z vsemi recepti, ki bodo kdaj obstajali.", en: "Give the robot built-in memory of every recipe that will ever exist." }, correct: false, explain: { sl: "Receptov je neomejeno mnogo; noben končen vgrajen seznam jih ne zajame vseh.", en: "There are unboundedly many recipes; no finite built-in list can contain them all." } }
      ]
    },
    r4_baseline: { sl: "Brez AI igralec običajno predlaga „pametnejši stroj“ ali več strojev, redko pa pride do zamisli, da navodila zapiše kot podatke za en stalen stroj.", en: "Without AI, a player typically proposes a “smarter machine” or more machines, but rarely reaches the idea of writing instructions as data for one fixed machine." }
  },
  {
    id: "huffman1951",
    domain: "algorithms",
    year: 1951,
    inventor: { sl: "David A. Huffman", en: "David A. Huffman" },
    title: { sl: "Najkrajša koda, ki je ni mogoče napačno prebrati", en: "The Shortest Code That Cannot Be Misread" },
    subtitle: { sl: "Kako zgraditi dokazano najboljšo dvojiško kodo, če poznaš pogostost znakov?", en: "How do you build a provably best binary code when you know how often each symbol occurs?" },
    place: { sl: "MIT, Cambridge, ZDA", en: "MIT, Cambridge, USA" },
    microlab: "huffman_tree",
    era_inventory: {
      sl: [
        "Shannonova teorija informacij (1948): entropija postavlja spodnjo mejo povprečne dolžine kode.",
        "Shannon–Fanova metoda: abecedo deli od zgoraj navzdol na dve skoraj enako verjetni polovici – dobra, a ne vedno najboljša.",
        "Morsejeva abeceda: pogoste črke so kratke, a potrebuje premore med znaki, da jih lahko ločiš.",
        "Računanje s svinčnikom, logaritemskim računalom in tabelami logaritmov; računalnik Whirlwind na MIT je redek in drag."
      ],
      en: [
        "Shannon’s information theory (1948): entropy sets a lower bound on the average code length.",
        "The Shannon–Fano method: splits the alphabet top-down into two nearly equally probable halves – good, but not always optimal.",
        "Morse code: frequent letters are short, but it needs pauses between symbols so they can be separated.",
        "Calculation with pencil, slide rule and log tables; MIT’s Whirlwind computer is rare and expensive."
      ]
    },
    contrasting_cases: {
      sl: [
        "Primer A (deluje / preprost): Pet znakov, vsak dobi 3 bite (000, 001, 010, 011, 100). Zapis je vedno nedvoumen, a pogosti znaki zapravljajo prostor.",
        "Primer B (odpove / kontrast): Najpogostejši znak dobi kodo 0, drug znak 01, tretji 1. Niz 01 lahko pomeni „0 in nato 1“ ali „01“ – sporočila ne moreš razbrati."
      ],
      en: [
        "Case A (works / simple): Five symbols, each gets 3 bits (000, 001, 010, 011, 100). Decoding is always unambiguous, but frequent symbols waste space.",
        "Case B (fails / contrast): The most frequent symbol gets code 0, another 01, a third 1. The string 01 could mean “0 then 1” or “01” – the message cannot be decoded."
      ]
    },
    levels: {
      os: {
        scene: { sl: "MIT, 1951. Študent David Huffman obiskuje predavanja profesorja Roberta Fana. Profesor ponudi izbiro: pisni izpit ali seminarska naloga – najdi najučinkovitejši način zapisa sporočil z ničlami in enicami. Huffman izbere nalogo in tedne ne najde rešitve.", en: "MIT, 1951. Student David Huffman attends Professor Robert Fano’s lectures. The professor offers a choice: a written exam or a term paper – find the most efficient way to write messages with zeros and ones. Huffman picks the paper and goes weeks without finding a solution." },
        question: { sl: "Sporočila imajo pet črk: A se pojavi zelo pogosto, E zelo redko. Kako bi dodelil kode iz ničel in enic, da bo sporočilo čim krajše, a ga bo prejemnik vedno pravilno prebral, tudi brez presledkov?", en: "Messages use five letters: A appears very often, E very rarely. How would you assign codes of zeros and ones so the message is as short as possible, yet the receiver always reads it correctly, even without spaces?" },
        math_note: { sl: "Namig za učitelja: pravilo „nobena koda ni začetek druge kode“ zagotavlja branje brez presledkov. Kode lahko narišemo kot poti v drevesu, kjer levo pomeni 0 in desno 1.", en: "Teacher’s note: the rule “no code is the beginning of another code” guarantees reading without spaces. Codes can be drawn as paths in a tree where left means 0 and right means 1." }
      },
      ss: {
        scene: { sl: "Huffman preizkusi Fanovo metodo deljenja na polovice na verjetnostih 0,35; 0,17; 0,17; 0,16; 0,15. Delitev {0,35; 0,17} proti {0,17; 0,16; 0,15} da kode dolžin 2, 2, 2, 3, 3 in povprečje 2,31 bita na znak. Sumi, da obstaja boljše.", en: "Huffman tests Fano’s halving method on probabilities 0.35, 0.17, 0.17, 0.16, 0.15. Splitting {0.35, 0.17} versus {0.17, 0.16, 0.15} gives code lengths 2, 2, 2, 3, 3 and an average of 2.31 bits per symbol. He suspects something better exists." },
        question: { sl: "Najdi kodo brez predpon z manjšim povprečjem od 2,31 bita. Nato poišči postopek, ki za POLJUBNE verjetnosti vedno najde najkrajše povprečje. Kateri dve kodi morata biti v najboljši kodi najdaljši in kako sta povezani?", en: "Find a prefix-free code with an average below 2.31 bits. Then find a procedure that, for ANY probabilities, always yields the smallest average. Which two codewords must be longest in a best code, and how are they related?" },
        math_note: { sl: "Količinski odnos: povprečna dolžina L = Σ p_i · l_i. Entropija H = −Σ p_i log₂ p_i je tu približno 2,23 bita in je spodnja meja: H ≤ L. Za kode brez predpon mora veljati Kraftova neenakost Σ 2^(−l_i) ≤ 1.", en: "Quantitative relation: the average length L = Σ p_i · l_i. The entropy H = −Σ p_i log₂ p_i is about 2.23 bits here and is a lower bound: H ≤ L. Prefix-free codes must satisfy the Kraft inequality Σ 2^(−l_i) ≤ 1." }
      },
      uni: {
        scene: { sl: "Shannon in Fano sta pokazala, da lahko pridemo do 1 bita od entropije, nihče pa ni našel postopka, ki zanesljivo vrne optimalno kodo. Huffman razmišlja o drevesih kod brez predpon in o tem, kaj morajo vsa optimalna drevesa imeti skupnega.", en: "Shannon and Fano showed one can get within 1 bit of the entropy, but nobody has found a procedure that reliably returns an optimal code. Huffman thinks about prefix-free code trees and what all optimal trees must have in common." },
        question: { sl: "Dokaži: (1) v optimalnem drevesu je vsako notranje vozlišče polno; (2) obstaja optimalno drevo, kjer sta dva najmanj verjetna znaka brata na največji globini; (3) z indukcijo izpelji optimalnost postopka, ki to lastnost uporablja rekurzivno. Kakšna je časovna zahtevnost za n znakov? Kdaj je razlika med L in H blizu 1 bita in kako jo zmanjšaš?", en: "Prove: (1) in an optimal tree every internal node is full; (2) there is an optimal tree in which the two least probable symbols are siblings at maximum depth; (3) by induction, derive the optimality of a procedure that applies this property recursively. What is the time complexity for n symbols? When is the gap between L and H close to 1 bit, and how do you reduce it?" },
        math_note: { sl: "Odprte razširitve: kode z omejeno dolžino (algoritem package-merge), abecedno urejene kode (Hu–Tucker), prilagodljive kode (Faller–Gallager–Knuth), aritmetično kodiranje za zelo neenake verjetnosti, neenake cene simbolov (npr. pika in črta pri telegrafu).", en: "Open extensions: length-limited codes (package-merge), alphabetic codes (Hu–Tucker), adaptive codes (Faller–Gallager–Knuth), arithmetic coding for highly skewed probabilities, unequal symbol costs (e.g. dot and dash in telegraphy)." }
      }
    },
    milestones: [
      { id: "m1", label: { sl: "Pogosti znaki dobijo krajše kode, redki daljše (spremenljiva dolžina).", en: "Frequent symbols get shorter codes, rare ones longer (variable length)." }, keywords: ["pogost", "krajš", "redk", "daljš", "spremenljiv", "verjetn", "frequen", "shorter", "rare", "longer", "variable", "probab"] },
      { id: "m2", label: { sl: "Nobena koda ne sme biti začetek druge; kode so listi drevesa.", en: "No code may be the beginning of another; codes are leaves of a tree." }, keywords: ["predpon", "začetek drug", "nedvoum", "drevo", "list", "prefix", "beginning of another", "unambig", "tree", "leaf", "leaves"] },
      { id: "m3", label: { sl: "Dva najmanj verjetna znaka sta lahko brata na najglobljem mestu in se razlikujeta le v zadnjem bitu.", en: "The two least probable symbols can be siblings at the deepest level, differing only in the last bit." }, keywords: ["najmanj verjet", "najredkej", "brat", "najgloblj", "zadnji bit", "least probab", "rarest", "sibling", "deepest", "last bit"] },
      { id: "m4", label: { sl: "Ta dva znaka združi v en sestavljen znak z vsoto verjetnosti in postopek ponovi.", en: "Merge those two into one composite symbol with the summed probability and repeat." }, keywords: ["združ", "seštej", "ponovi", "sestavljen", "od spodaj", "rekurz", "merge", "combine", "sum", "repeat", "bottom", "recurs"] }
    ],
    hints: [
      { tier: 1, type: { sl: "Usmeritveno vprašanje", en: "Guiding question" }, text: { sl: "Zakaj Morsejeva abeceda potrebuje premore med znaki? Kaj bi moralo veljati za kode, da premorov ne bi potrebovali?", en: "Why does Morse code need pauses between symbols? What would have to be true of the codes so that no pauses were needed?" }, covers: ["m1", "m2"] },
      { tier: 2, type: { sl: "Analogni namig", en: "Analogical hint" }, text: { sl: "Fano je začenjal pri vrhu in delil. Pomisli na turnir: namesto da bi najprej določil finalista, začneš pri najšibkejših ekipah. Kaj vemo zagotovo o mestu najredkejših znakov v vsakem dobrem drevesu?", en: "Fano started at the top and split. Think of a tournament: instead of picking the finalists first, you start with the weakest teams. What do we know for certain about where the rarest symbols sit in any good tree?" }, covers: ["m2", "m3"] },
      { tier: 3, type: { sl: "Strukturni okvir (brez rešitve)", en: "Structural frame (no solution)" }, text: { sl: "1) Nariši drevo, kjer so kode listi. 2) Premisli, kaj se zgodi s povprečjem, če zamenjaš pogost znak na veliki globini z redkim na majhni. 3) Ko veš, kje stojita dva znaka, ju lahko obravnavaš kot enega? Kako se nova naloga s n−1 znaki poveže s staro?", en: "1) Draw a tree where codes are leaves. 2) Consider what happens to the average if you swap a frequent symbol at great depth with a rare one at shallow depth. 3) Once you know where two symbols stand, can you treat them as one? How does the new problem with n−1 symbols relate to the old one?" }, covers: ["m1", "m2", "m3"] }
    ],
    spoiler_roots: ["huffmanov", "huffman coding", "huffman tree", "dve najmanjš", "dva najmanjš", "two smallest", "two least", "od spodaj navzgor", "bottom-up", "prioritetna vrsta", "priority queue", "kopica", "min-heap"],
    anachronisms: {
      sl: ["Stiskanje datotek ZIP, JPEG ali MP3 (desetletja kasneje, čeprav uporabljajo to idejo).", "Računalniški program, ki preizkusi vse kode (na Whirlwindu bi bil nepraktičen in ni bil na voljo študentom).", "Aritmetično kodiranje (1970-a leta)."],
      en: ["ZIP, JPEG or MP3 compression (decades later, although they use this idea).", "A computer program that tries every code (impractical on Whirlwind and not available to students).", "Arithmetic coding (1970s)."]
    },
    alternatives_ok: [
      {
        id: "alt1",
        title: { sl: "Deljenje od zgoraj navzdol na enako verjetne polovice", en: "Top-down splitting into equally probable halves" },
        keywords: ["polovic", "razdeli", "od zgoraj", "fano", "shannon", "halves", "split", "top-down", "divide"],
        evaluation: { sl: "To je Shannon–Fanova metoda: hitra in pogosto zelo dobra, a ne vedno optimalna. Pri verjetnostih 0,35; 0,17; 0,17; 0,16; 0,15 da 2,31 bita, obstaja pa koda z 2,30 bita. Napaka je v tem, da odločitev na vrhu ne upošteva, kako se bodo izšle spodnje ravni.", en: "This is the Shannon–Fano method: fast and often very good, but not always optimal. For probabilities 0.35, 0.17, 0.17, 0.16, 0.15 it gives 2.31 bits, while a code with 2.30 bits exists. The flaw is that the decision at the top ignores how the lower levels will turn out." },
        seed_prompt: { sl: "Poišči primer, kjer deljenje na polovice odpove. Kaj je skupno znakom, ki so „na napačni strani“ prve delitve?", en: "Find a case where halving fails. What do the symbols that end up “on the wrong side” of the first split have in common?" }
      },
      {
        id: "alt2",
        title: { sl: "Dolžina kode iz logaritma verjetnosti", en: "Code length from the logarithm of probability" },
        keywords: ["logaritem", "log", "zaokrož", "entropij", "logarithm", "ceil", "round", "entropy"],
        evaluation: { sl: "Dolžine l_i = ⌈−log₂ p_i⌉ (Shannonova koda) vedno izpolnjujejo Kraftovo neenakost in dajo L < H + 1. To je odlična meja, a ne optimum: pri neenakomernih verjetnostih je lahko precej slabša od najboljše kode.", en: "Lengths l_i = ⌈−log₂ p_i⌉ (Shannon code) always satisfy the Kraft inequality and give L < H + 1. That is an excellent bound but not the optimum: for uneven probabilities it can be noticeably worse than the best code." },
        seed_prompt: { sl: "Najdi verjetnosti, kjer koda z dolžinami iz logaritmov zapravi skoraj cel bit. Ali lahko katero dolžino skrajšaš, ne da bi kršil pogoj brez predpon?", en: "Find probabilities where the logarithm-based code wastes almost a full bit. Can you shorten some length without breaking the prefix-free condition?" }
      }
    ],
    reveal: {
      title: { sl: "Huffmanovo kodiranje", en: "Huffman coding" },
      summary: { sl: "Huffman je ugotovil, da imata v optimalni kodi dva najmanj verjetna znaka najdaljši kodi, ki se razlikujeta le v zadnjem bitu. Zato ju združi v en znak z vsoto verjetnosti in postopek ponavlja, dokler ne ostane en sam – drevo raste od spodaj navzgor. Pri primeru 0,35/0,17/0,17/0,16/0,15 da 2,30 bita. Članek „A Method for the Construction of Minimum-Redundancy Codes“ je izšel septembra 1952.", en: "Huffman realised that in an optimal code the two least probable symbols have the longest codewords, differing only in the last bit. So he merges them into one symbol with the summed probability and repeats until only one remains – the tree grows bottom-up. For the 0.35/0.17/0.17/0.16/0.15 example it gives 2.30 bits. The paper “A Method for the Construction of Minimum-Redundancy Codes” appeared in September 1952." },
      why_it_worked: { sl: "Namesto težke odločitve na vrhu je Huffman našel odločitev, ki je zanesljivo pravilna na dnu, in z njo zmanjšal nalogo za en znak. Lokalna, dokazljivo varna izbira + rekurzija = globalni optimum. Po lastnih besedah je bil tik pred tem, da zapiske vrže proč.", en: "Instead of a hard decision at the top, Huffman found a decision that is certainly right at the bottom and used it to shrink the problem by one symbol. A local, provably safe choice + recursion = global optimum. By his own account, he was on the verge of throwing his notes away." },
      sources: [
        { label: "Huffman (1952), A Method for the Construction of Minimum-Redundancy Codes, Proc. IRE 40(9)", url: "https://doi.org/10.1109/JRPROC.1952.273898" },
        { label: "Wikipedia – Huffman coding (history and examples)", url: "https://en.wikipedia.org/wiki/Huffman_coding" }
      ]
    },
    transfer_check: {
      question: { sl: "Na mizi so kupi listov z 2, 3, 4 in 8 listi. Hkrati lahko spojiš le dva kupa, cena spajanja pa je skupno število listov v obeh. Kako dobiš en kup z najmanjšo skupno ceno?", en: "On a table are stacks of 2, 3, 4 and 8 sheets. You can merge only two stacks at a time, and the cost of a merge is the total number of sheets in both. How do you get a single stack at the lowest total cost?" },
      options: [
        { id: "a", text: { sl: "Vedno najprej spoji dva največja kupa.", en: "Always merge the two largest stacks first." }, correct: false, explain: { sl: "Veliki kupi bi se tako šteli v ceno večkrat; to je najdražja strategija.", en: "Large stacks would then be counted in the cost repeatedly; this is the most expensive strategy." } },
        { id: "b", text: { sl: "Vedno spoji dva trenutno najmanjša kupa (tudi že spojene).", en: "Always merge the two currently smallest stacks (including already merged ones)." }, correct: true, explain: { sl: "2+3=5, 4+5=9, 8+9=17; skupaj 31. Vsak list se šteje tolikokrat, kolikor globoko je v drevesu spajanj – isti problem kot dolžina kode.", en: "2+3=5, 4+5=9, 8+9=17; total 31. Each sheet is counted as many times as its depth in the merge tree – the same problem as code length." } },
        { id: "c", text: { sl: "Spajaj v danem vrstnem redu od leve proti desni.", en: "Merge in the given order from left to right." }, correct: false, explain: { sl: "Tu slučajno da isti rezultat, a v splošnem ne: vrstni red mora slediti velikostim, ne položaju.", en: "Here it happens to give the same result, but not in general: the order must follow sizes, not positions." } }
      ]
    },
    r4_baseline: { sl: "Brez AI igralec običajno pogostim znakom da krajše kode, a pogosto spregleda pogoj brez predpon in ne najde postopka, ki zagotovi optimum.", en: "Without AI, a player typically gives frequent symbols shorter codes but often overlooks the prefix-free condition and does not find a procedure that guarantees the optimum." }
  },
  {
    id: "fortran1954",
    domain: "languages",
    year: 1954,
    inventor: { sl: "John Backus in ekipa IBM (Grace Hopper kot predhodnica)", en: "John Backus and the IBM team (with Grace Hopper as a forerunner)" },
    title: { sl: "Formula, ki jo stroj razume", en: "A Formula the Machine Understands" },
    subtitle: { sl: "Kako prevesti matematično formulo v strojno kodo, ki je skoraj tako hitra kot ročno pisana?", en: "How do you translate a mathematical formula into machine code nearly as fast as hand-written code?" },
    place: { sl: "IBM, New York, ZDA", en: "IBM, New York, USA" },
    microlab: "compiler_ir",
    era_inventory: {
      sl: [
        "IBM 704 (1954): strojna aritmetika s plavajočo vejico, 36-bitne besede, tri indeksni registri, feritni pomnilnik nekaj tisoč besed.",
        "Programi se pišejo v zbirniku ali strojni kodi; razhroščevanje in programiranje stane pogosto več kot strojni čas.",
        "Grace Hopper je pri Remington Randu že 1952 naredila A-0, ki iz knjižnice podprogramov sestavi program; interpretivni sistemi (npr. Backusov Speedcoding) so počasni.",
        "Laning in Zierler (MIT, 1954) že prevajata algebrske izraze, a nastala koda je večkrat počasnejša od ročne."
      ],
      en: [
        "IBM 704 (1954): hardware floating-point arithmetic, 36-bit words, three index registers, core memory of a few thousand words.",
        "Programs are written in assembly or machine code; programming and debugging often cost more than machine time.",
        "Grace Hopper at Remington Rand built A-0 in 1952, assembling a program from a library of subroutines; interpretive systems (e.g. Backus’s Speedcoding) are slow.",
        "Laning and Zierler (MIT, 1954) already translate algebraic expressions, but the resulting code is several times slower than hand code."
      ]
    },
    contrasting_cases: {
      sl: [
        "Primer A (deluje / preprost): X = A + B. Vsak znak lahko neposredno zamenjaš z ukazom: naloži A, prištej B, shrani v X. Rezultat je enak ročnemu.",
        "Primer B (odpove / kontrast): Y = (A+B)*(A+B) + C*(A+B), izračunan znak za znakom z leve proti desni. Ne upošteva prednosti množenja, A+B izračuna trikrat, vmesne rezultate pa vsakič zapiše v pomnilnik. Koda je pravilna le po naključju in dvakrat počasnejša."
      ],
      en: [
        "Case A (works / simple): X = A + B. Each symbol maps directly to an instruction: load A, add B, store to X. The result equals hand code.",
        "Case B (fails / contrast): Y = (A+B)*(A+B) + C*(A+B), translated symbol by symbol left to right. It ignores multiplication precedence, computes A+B three times, and writes every intermediate result to memory. The code is correct only by luck and twice as slow."
      ]
    },
    levels: {
      os: {
        scene: { sl: "New York, 1954. John Backus pri IBM pravi: programerji porabijo tedne, da formulo za fiziko ročno prevedejo v stotine ukazov za računalnik. Kaj če bi računalnik to naredil sam? Izkušeni programerji se smejejo: „Stroj ne bo nikoli pisal tako hitre kode kot človek.“", en: "New York, 1954. John Backus at IBM says: programmers spend weeks translating a physics formula by hand into hundreds of computer instructions. What if the computer did it itself? Experienced programmers laugh: “A machine will never write code as fast as a human.”" },
        question: { sl: "Računalnik zna le preproste ukaze: naloži število, prištej, pomnoži, shrani. Kako bi formulo, kot je Y = (A+B)*(A+B) + C*(A+B), razstavil na take korake v pravem vrstnem redu? In kako bi pri tem prihranil čim več korakov?", en: "The computer knows only simple instructions: load a number, add, multiply, store. How would you break a formula like Y = (A+B)*(A+B) + C*(A+B) into such steps in the right order? And how would you save as many steps as possible?" },
        math_note: { sl: "Namig za učitelja: pravila „najprej oklepaji, nato množenje, nato seštevanje“ določajo zgradbo formule. Če isti delni izraz nastopi večkrat, ga lahko izračunaš enkrat in zapomniš.", en: "Teacher’s note: the rules “brackets first, then multiplication, then addition” determine the formula’s structure. If the same sub-expression appears several times, you can compute it once and remember it." }
      },
      ss: {
        scene: { sl: "Backus ve: če bo samodejno prevedena koda le pol tako hitra kot ročna, je nihče ne bo uporabljal. IBM 704 ima strojno plavajočo vejico, zato interpretiranje formul ni več skrito za počasnimi izračuni – vsak odvečni ukaz je viden v merjenem času.", en: "Backus knows: if automatically translated code is only half as fast as hand code, nobody will use it. The IBM 704 has hardware floating point, so interpreting formulas is no longer hidden behind slow arithmetic – every superfluous instruction shows up in the measured time." },
        question: { sl: "Načrtuj postopek, ki iz formule z oklepaji in prednostmi operatorjev naredi vmesni zapis (zaporedje preprostih korakov z začasnimi spremenljivkami). Preštej ukaze za Y = (A+B)*(A+B) + C*(A+B) pri naivnem prevodu in pri prevodu, ki ponovno uporabi skupne delne izraze. Kako bi prevajal zanko, ki sešteje 1000 elementov polja?", en: "Design a procedure that turns a formula with brackets and operator precedence into an intermediate form (a sequence of simple steps with temporary variables). Count the instructions for Y = (A+B)*(A+B) + C*(A+B) with a naive translation and with one that reuses common sub-expressions. How would you translate a loop that sums 1000 array elements?" },
        math_note: { sl: "Količinski odnos: z eno samo vrednostjo T = A+B se izraz prepiše v Y = T*T + C*T = T*(T+C), torej z 1 seštevanjem, 1 seštevanjem in 1 množenjem namesto 3 seštevanj, 2 množenj in 1 seštevanja. Pri zanki: če se naslov elementa izračuna z aritmetiko v vsakem koraku, je zanka nekajkrat počasnejša, kot če ga hrani indeksni register.", en: "Quantitative relation: with a single value T = A+B the expression becomes Y = T*T + C*T = T*(T+C), i.e. 1 addition, 1 addition and 1 multiplication instead of 3 additions, 2 multiplications and 1 addition. In a loop: if the element address is computed with arithmetic on every iteration, the loop is several times slower than if an index register holds it." }
      },
      uni: {
        scene: { sl: "Novembra 1954 ekipa izda predhodno poročilo o »sistemu za prevajanje matematičnih formul«. Ključno vprašanje ni, ali je prevajanje mogoče – Hopper in Laning-Zierler sta to že pokazala – temveč ali lahko prevajalnik sistematično ustvari kodo, primerljivo z najboljšim programerjem, s samo tremi indeksnimi registri.", en: "In November 1954 the team issues a preliminary report on a “system for translating mathematical formulas”. The key question is not whether translation is possible – Hopper and Laning-Zierler have shown that – but whether a compiler can systematically produce code comparable to the best programmer, with only three index registers." },
        question: { sl: "Formaliziraj (1) razčlenitev izrazov s prednostjo operatorjev brez sklada v strojni opremi, (2) zaznavanje skupnih delnih izrazov in pogoje, kdaj je njihova ponovna uporaba pravilna, (3) dodeljevanje omejenega števila registrov spremenljivkam zank. Ali smeš prerazporediti (A+B)+C v A+(B+C) pri plavajoči vejici? Kako bi dokazal, da prevod ohranja pomen programa?", en: "Formalise (1) parsing expressions with operator precedence without hardware stack support, (2) detecting common sub-expressions and the conditions under which reusing them is correct, (3) assigning a limited number of registers to loop variables. May you reorder (A+B)+C into A+(B+C) in floating point? How would you prove a translation preserves the program’s meaning?" },
        math_note: { sl: "Zgodovinska natančnost: prvi prevajalnik Fortran je bil dostavljen aprila 1957 po približno 18 človek-letih dela; uporabljal je simulacijo pogostosti izvajanja vej (Monte Carlo) za razporejanje indeksnih registrov. Odprte razširitve: dokazano pravilni prevajalniki (CompCert), optimalno dodeljevanje registrov je v splošnem NP-težko, prevajanje za vzporedne arhitekture.", en: "Historical accuracy: the first Fortran compiler was delivered in April 1957 after roughly 18 person-years of work; it used a frequency simulation of branch execution (Monte Carlo) to allocate index registers. Open extensions: provably correct compilers (CompCert), optimal register allocation is NP-hard in general, compiling for parallel architectures." }
      }
    },
    milestones: [
      { id: "m1", label: { sl: "Formulo razčleni po prednostih in oklepajih v strukturo (vrstni red operacij).", en: "Parse the formula by precedence and brackets into a structure (order of operations)." }, keywords: ["prednost", "oklepaj", "vrstni red", "razčlen", "drevo", "struktur", "precedenc", "bracket", "parenthes", "order of operat", "parse", "tree", "structure"] },
      { id: "m2", label: { sl: "Strukturo pretvori v zaporedje preprostih ukazov z začasnimi vrednostmi.", en: "Convert the structure into a sequence of simple instructions with temporary values." }, keywords: ["začasn", "vmesn", "zaporedje ukaz", "korak", "naloži", "shrani", "temporar", "intermediate", "sequence of instr", "step", "load", "store"] },
      { id: "m3", label: { sl: "Optimiziraj: izračunaj ponovljene delne izraze enkrat, vrednosti zadrži v registrih, zanke vodi z indeksnimi registri.", en: "Optimise: compute repeated sub-expressions once, keep values in registers, drive loops with index registers." }, keywords: ["enkrat", "ponovn", "skupn", "regist", "zank", "indeks", "optimiz", "once", "reuse", "common", "register", "loop", "index"] },
      { id: "m4", label: { sl: "Zaupanje: izmeri in pokaži, da je koda primerljiva z ročno, sicer je programerji ne sprejmejo.", en: "Trust: measure and demonstrate that the code is comparable to hand code, otherwise programmers won’t accept it." }, keywords: ["izmer", "primerj", "hitrost", "zaupa", "prepriča", "ročn", "measure", "compar", "speed", "trust", "convinc", "hand-written", "hand code"] }
    ],
    hints: [
      { tier: 1, type: { sl: "Usmeritveno vprašanje", en: "Guiding question" }, text: { sl: "Ko sam računaš (A+B)*(A+B) + C*(A+B) na papirju, ali res trikrat sešteješ A in B? Kaj naredi človek, česar naivni prevod ne?", en: "When you compute (A+B)*(A+B) + C*(A+B) on paper yourself, do you really add A and B three times? What does a human do that a naive translation doesn’t?" }, covers: ["m1", "m3"] },
      { tier: 2, type: { sl: "Analogni namig", en: "Analogical hint" }, text: { sl: "Dober prevajalec knjige najprej razume stavek kot celoto (osebek, povedek, predmet), šele nato izbere besede v drugem jeziku. Kaj je „slovnica“ formule in kako jo zapišeš, preden izbereš ukaze?", en: "A good book translator first understands the sentence as a whole (subject, verb, object), and only then picks words in the other language. What is the “grammar” of a formula, and how do you write it down before choosing instructions?" }, covers: ["m1", "m2"] },
      { tier: 3, type: { sl: "Strukturni okvir (brez rešitve)", en: "Structural frame (no solution)" }, text: { sl: "Razdeli prevajanje na faze: (1) iz besedila formule v zapis, ki pozna vrstni red operacij; (2) iz tega zapisa v zaporedje korakov z začasnimi imeni; (3) pregled korakov: kateri se ponavljajo, katere vrednosti so ves čas potrebne; (4) šele nato izbira ukazov IBM 704. Za vsako fazo premisli, kako bi preveril, da je pomen ostal enak.", en: "Split translation into phases: (1) from formula text to a form that knows the order of operations; (2) from that form to a sequence of steps with temporary names; (3) review the steps: which repeat, which values are needed throughout; (4) only then choose IBM 704 instructions. For each phase, think about how you would check that the meaning stayed the same." }, covers: ["m1", "m2", "m3"] }
    ],
    spoiler_roots: ["fortran", "formula translat", "sintaktičn", "syntax tree", "vmesna predstavit", "intermediate representation", "skupnih podizraz", "common subexpression", "dodeljevanje regist", "register allocation"],
    anachronisms: {
      sl: ["Zapis slovnice v obliki BNF (Backus jo uvede šele 1959 za ALGOL).", "Generatorji razčlenjevalnikov, kot je yacc (1970-a leta).", "Vmesni zapis SSA in sodobni prevajalniki, kot je LLVM (1980-a in 2000-a leta)."],
      en: ["Grammar notation in BNF (Backus introduces it only in 1959 for ALGOL).", "Parser generators such as yacc (1970s).", "SSA intermediate form and modern compilers such as LLVM (1980s and 2000s)."]
    },
    alternatives_ok: [
      {
        id: "alt1",
        title: { sl: "Tolmač, ki formulo izvaja sproti", en: "An interpreter that executes the formula on the fly" },
        keywords: ["tolma", "sproti", "interpret", "on the fly", "speedcod", "runtime"],
        evaluation: { sl: "Pravilno in preprostejše za izdelavo – tako je delal Backusov Speedcoding za IBM 701. A na IBM 704 s strojno plavajočo vejico je režija tolmačenja prevladujoča: programi so bili večkrat počasnejši, kar je bil glavni razlog za skepso programerjev.", en: "Correct and simpler to build – that is how Backus’s Speedcoding for the IBM 701 worked. But on the IBM 704 with hardware floating point, interpretation overhead dominates: programs were several times slower, the main reason for programmers’ scepticism." },
        seed_prompt: { sl: "Ali lahko obdržiš preprostost tolmača in hitrost prevajalnika? Kateri del dela tolmač ponavlja pri vsakem izvajanju, čeprav bi ga lahko opravil enkrat vnaprej?", en: "Can you keep the simplicity of an interpreter and the speed of a compiler? Which part of the work does the interpreter repeat at every run, even though it could be done once in advance?" }
      },
      {
        id: "alt2",
        title: { sl: "Sestavljanje programa iz knjižnice podprogramov", en: "Assembling a program from a subroutine library" },
        keywords: ["knjižnic", "podprogram", "sestav", "hopper", "a-0", "library", "subroutine", "assembl"],
        evaluation: { sl: "To je pot Grace Hopper (A-0, 1952): ponovna uporaba preverjenih podprogramov močno zmanjša napake. A klici podprogramov in prenašanje argumentov dodajo režijo, formul pa ne optimizira kot celote.", en: "This is Grace Hopper’s route (A-0, 1952): reusing tested subroutines greatly reduces errors. But subroutine calls and argument passing add overhead, and it doesn’t optimise formulas as a whole." },
        seed_prompt: { sl: "Kdaj se splača podprogram „vstaviti“ neposredno v kodo namesto klica? Kako bi prevajalnik to odločil sam?", en: "When is it worth “inlining” a subroutine directly into the code instead of calling it? How would a compiler decide that itself?" }
      }
    ],
    reveal: {
      title: { sl: "FORTRAN – prvi optimizirajoči prevajalnik", en: "FORTRAN – the first optimising compiler" },
      summary: { sl: "Backusova ekipa je med 1954 in 1957 zgradila FORTRAN (FORmula TRANslation) za IBM 704. Prevajalnik je izraze razčlenil po prednostih operatorjev, jih pretvoril v vmesni zapis, odstranil ponovljene izračune, analiziral zanke in pametno razporedil indeksne registre. Nastala koda je bila pogosto blizu ročni, zato so ga programerji hitro sprejeli; do leta 1958 je že večina programov na 704 nastajala v Fortranu.", en: "Between 1954 and 1957 Backus’s team built FORTRAN (FORmula TRANslation) for the IBM 704. The compiler parsed expressions by operator precedence, converted them to an intermediate form, eliminated repeated computations, analysed loops and allocated index registers intelligently. The resulting code was often close to hand code, so programmers adopted it quickly; by 1958 much of the 704 programming was done in Fortran." },
      why_it_worked: { sl: "Ekipa je razumela, da je glavni problem družben, ne tehničen: brez hitrosti ni zaupanja. Zato je optimizaciji namenila večino truda in jezik namerno ohranila preprost, da ga je bilo mogoče dobro prevesti.", en: "The team understood the main problem was social, not technical: without speed there is no trust. So they devoted most of their effort to optimisation and deliberately kept the language simple enough to translate well." },
      sources: [
        { label: "Backus (1978), The History of Fortran I, II, and III, ACM HOPL", url: "https://doi.org/10.1145/800025.1198345" },
        { label: "Software Preservation Group – FORTRAN (incl. 1954 Preliminary Report)", url: "https://www.softwarepreservation.org/projects/FORTRAN/" }
      ]
    },
    transfer_check: {
      question: { sl: "Kalkulator ima en sam pomnilnik in zna le dve operaciji hkrati. Izračunati moraš Z = (P−Q)*(P−Q) + R*(P−Q). Kateri pristop da najmanj tipk in pravilen rezultat?", en: "A calculator has a single memory and can do only two operands at a time. You must compute Z = (P−Q)*(P−Q) + R*(P−Q). Which approach gives the fewest keystrokes and a correct result?" },
      options: [
        { id: "a", text: { sl: "Tipkaj formulo od leve proti desni, kot je zapisana.", en: "Type the formula left to right exactly as written." }, correct: false, explain: { sl: "Brez upoštevanja prednosti dobiš napačen rezultat, P−Q pa izračunaš trikrat.", en: "Ignoring precedence gives a wrong result, and P−Q is computed three times." } },
        { id: "b", text: { sl: "Najprej izračunaj P−Q, ga shrani v pomnilnik, nato izračunaj T*(T+R).", en: "First compute P−Q, store it in memory, then compute T*(T+R)." }, correct: true, explain: { sl: "Najprej struktura, nato ponovna uporaba skupnega delnega izraza – ista ideja kot pri optimizirajočem prevajalniku.", en: "Structure first, then reuse of the common sub-expression – the same idea as an optimising compiler." } },
        { id: "c", text: { sl: "Vsak operator posebej pretvori v tipko, ne glede na okolico.", en: "Translate each operator into a keystroke independently of its context." }, correct: false, explain: { sl: "Prevod znak za znakom ne vidi oklepajev in ponovitev; deluje le za najpreprostejše izraze.", en: "Symbol-by-symbol translation doesn’t see brackets or repetitions; it only works for the simplest expressions." } }
      ]
    },
    r4_baseline: { sl: "Brez AI igralec običajno pravilno upošteva vrstni red operacij, redko pa pomisli na ponovno uporabo delnih izrazov ali na to, da je hitrost pogoj za sprejem.", en: "Without AI, a player typically respects the order of operations but rarely thinks of reusing sub-expressions or of speed being the condition for acceptance." }
  },
  {
    id: "dijkstra1956",
    domain: "algorithms",
    year: 1956,
    inventor: { sl: "Edsger W. Dijkstra", en: "Edsger W. Dijkstra" },
    title: { sl: "Najkrajša pot čez Nizozemsko", en: "The Shortest Route Across the Netherlands" },
    subtitle: { sl: "Kako najti zanesljivo najkrajšo pot med 64 mesti, ne da bi preizkusil vse poti?", en: "How do you find the guaranteed shortest route between 64 cities without trying every route?" },
    place: { sl: "Amsterdam, Nizozemska", en: "Amsterdam, Netherlands" },
    microlab: "dijkstra_graph",
    era_inventory: {
      sl: [
        "Računalnik ARMAC Matematičnega centra v Amsterdamu: bobnasti pomnilnik, vnos z luknjanim trakom, programiranje v strojni kodi.",
        "Poenostavljen zemljevid cest s 64 mesti – številko mesta je mogoče zapisati s 6 biti.",
        "Predstavitev je namenjena laikom: naloga mora biti razumljiva brez matematičnega znanja.",
        "Ni višjih programskih jezikov (ALGOL pride šele 1958–60); vsak korak mora biti preprost in varčen s pomnilnikom."
      ],
      en: [
        "The Mathematical Centre’s ARMAC computer in Amsterdam: drum memory, punched-tape input, programming in machine code.",
        "A simplified road map with 64 cities – a city number fits in 6 bits.",
        "The demonstration is for a lay audience: the task must be understandable without mathematical knowledge.",
        "No high-level languages (ALGOL arrives only in 1958–60); every step must be simple and memory-thrifty."
      ]
    },
    contrasting_cases: {
      sl: [
        "Primer A (deluje / preprost): Mesta ležijo v vrsti ob eni cesti. Vedno vzameš naslednji odsek in prideš po edini – torej najkrajši – poti.",
        "Primer B (odpove / kontrast): Iz A vodi cesta do B (1 km) in do C (4 km); iz B do D (10 km), iz C do D (2 km). Če vedno izbereš najkrajšo naslednjo cesto, greš A–B–D = 11 km, najkrajša pot A–C–D pa meri 6 km."
      ],
      en: [
        "Case A (works / simple): Cities lie in a row along one road. You always take the next segment and arrive by the only – hence shortest – route.",
        "Case B (fails / contrast): From A a road leads to B (1 km) and to C (4 km); from B to D (10 km), from C to D (2 km). Always taking the shortest next road gives A–B–D = 11 km, while the shortest route A–C–D is 6 km."
      ]
    },
    levels: {
      os: {
        scene: { sl: "Amsterdam, 1956. Mladi programer Edsger Dijkstra mora pokazati, kaj zmore nov računalnik ARMAC. Želi nalogo, ki jo razume vsak obiskovalec: najkrajša pot med dvema nizozemskima mestoma. Nekega jutra z zaročenko sedi na terasi kavarne – brez svinčnika in papirja.", en: "Amsterdam, 1956. Young programmer Edsger Dijkstra must show what the new ARMAC computer can do. He wants a task every visitor understands: the shortest route between two Dutch cities. One morning he sits with his fiancée on a café terrace – without pencil or paper." },
        question: { sl: "Pravilo „vedno vzemi najkrajšo cesto naprej“ včasih odpove (glej primer B). Kakšno pravilo bi vedno našlo najkrajšo pot? Namig: kaj lahko zagotovo veš o mestu, ki je od začetka najbližje?", en: "The rule “always take the shortest next road” sometimes fails (see case B). What rule would always find the shortest route? Hint: what can you know for certain about the city closest to the start?" },
        math_note: { sl: "Namig za učitelja: ker so dolžine cest pozitivne, pot nikoli ne postane krajša, če ji dodaš še en odsek. Zato je najbližje mesto res najbližje – ni ovinka, ki bi ga skrajšal.", en: "Teacher’s note: since road lengths are positive, a route never gets shorter when you add another segment. So the closest city really is closest – there’s no detour that could shorten it." }
      },
      ss: {
        scene: { sl: "Dijkstra ve, da je med 64 mesti astronomsko veliko možnih poti. Potrebuje postopek, ki vsako mesto obdela enkrat in si pri tem zapisuje le malo podatkov na mesto – ARMAC ima zelo malo hitrega pomnilnika.", en: "Dijkstra knows there are astronomically many possible routes among 64 cities. He needs a procedure that handles each city once and stores only a little data per city – ARMAC has very little fast memory." },
        question: { sl: "Razdeli mesta v tri skupine: tista, katerih razdalja je že zanesljivo znana, tista, do katerih poznaš neko pot (a morda ne najboljše), in tista, ki jih še nisi videl. Katero mesto smeš naslednje premakniti v prvo skupino in zakaj? Kaj moraš potem popraviti pri sosedih? Izračunaj postopek na primeru B in preštej korake za 64 mest.", en: "Split the cities into three groups: those whose distance is certainly known, those for which you know some route (but maybe not the best), and those not yet seen. Which city may you move into the first group next, and why? What must you then update at its neighbours? Run the procedure on case B and count the steps for 64 cities." },
        math_note: { sl: "Količinski odnos: za vsako mesto hraniš eno začasno razdaljo in predhodnika. Če v vsakem koraku pregledaš vse odprte kandidate, je dela reda n² – pri n = 64 to pomeni nekaj tisoč primerjav, kar je za ARMAC izvedljivo, preizkušanje vseh poti pa ne.", en: "Quantitative relation: for each city you store one tentative distance and a predecessor. If each step scans all open candidates, the work is of order n² – for n = 64 that is a few thousand comparisons, feasible for ARMAC, whereas trying all routes is not." }
      },
      uni: {
        scene: { sl: "Dijkstra rešitev zasnuje v dvajsetih minutah in jo objavi šele leta 1959 v treh straneh v reviji Numerische Mathematik – skupaj s postopkom za najkrajšo povezovalno mrežo. Mesta razdeli v množice A, B, C in ceste v množice I, II, III.", en: "Dijkstra designs the solution in twenty minutes and publishes it only in 1959, in three pages of Numerische Mathematik – together with a procedure for the shortest connecting network. He divides cities into sets A, B, C and roads into sets I, II, III." },
        question: { sl: "Formuliraj invarianto, ki zagotavlja, da je razdalja vsakega zaklenjenega mesta končna in pravilna, in jo dokaži z indukcijo. Pokaži protiprimer, ko so dovoljene negativne dolžine. Analiziraj časovno zahtevnost za n mest in m cest z različnimi podatkovnimi strukturami za izbiro naslednjega mesta.", en: "Formulate an invariant guaranteeing that every locked city’s distance is final and correct, and prove it by induction. Give a counterexample when negative lengths are allowed. Analyse the time complexity for n cities and m roads with different data structures for choosing the next city." },
        math_note: { sl: "Odprte razširitve: Bellman–Ford za negativne dolžine (Ford 1956, Bellman 1958), A* s hevristiko (1968), Fibonaccijeva kopica O(m + n log n) (Fredman–Tarjan 1984), linearni čas za neusmerjene celoštevilske uteži (Thorup 1999), dokaz univerzalne optimalnosti (Haeupler idr. 2024) in preboj „meje urejanja“ za usmerjene grafe (Duan idr. 2025).", en: "Open extensions: Bellman–Ford for negative lengths (Ford 1956, Bellman 1958), A* with heuristics (1968), Fibonacci heaps O(m + n log n) (Fredman–Tarjan 1984), linear time for undirected integer weights (Thorup 1999), universal optimality proof (Haeupler et al. 2024) and breaking the “sorting barrier” for directed graphs (Duan et al. 2025)." }
      }
    },
    milestones: [
      { id: "m1", label: { sl: "Lokalno pohlepna izbira naslednje ceste ne zagotavlja najkrajše poti.", en: "Locally greedy choice of the next road does not guarantee the shortest route." }, keywords: ["pohlep", "najkrajša cesta", "lokaln", "odpove", "protiprimer", "greedy", "shortest next", "local", "fails", "counterexample"] },
      { id: "m2", label: { sl: "Za vsa dosežena mesta hrani začasno razdaljo od začetka in izberi najmanjšo med odprtimi.", en: "Keep a tentative distance from the start for all reached cities and pick the smallest among open ones." }, keywords: ["začasn", "razdalja od začet", "najmanjš", "najbližj", "odprt", "seznam", "tentative", "distance from the start", "smallest", "closest", "open", "frontier"] },
      { id: "m3", label: { sl: "Izbrano mesto zakleni: ker so dolžine pozitivne, krajše poti do njega ni.", en: "Lock the chosen city: since lengths are positive, no shorter route to it exists." }, keywords: ["zaklen", "dokončn", "pozitivn", "ne more biti krajš", "lock", "final", "settle", "positive", "cannot be shorter"] },
      { id: "m4", label: { sl: "Prek zaklenjenega mesta posodobi razdalje sosedov, če je nova pot krajša; ponavljaj do cilja.", en: "Via the locked city, update neighbours’ distances if the new route is shorter; repeat until the target." }, keywords: ["posodob", "popravi", "sosed", "krajša pot", "ponav", "relaks", "update", "neighbo", "shorter route", "repeat", "relax"] }
    ],
    hints: [
      { tier: 1, type: { sl: "Usmeritveno vprašanje", en: "Guiding question" }, text: { sl: "V primeru B je pot prek B na začetku videti obetavno. Kdaj točno bi moral opaziti, da je pot prek C boljša – in kaj bi si moral do takrat zapomniti?", en: "In case B the route via B looks promising at first. When exactly should you notice that the route via C is better – and what should you have remembered until then?" }, covers: ["m1", "m2"] },
      { tier: 2, type: { sl: "Analogni namig", en: "Analogical hint" }, text: { sl: "Predstavljaj si, da iz začetnega mesta hkrati izliješ vodo v vse cevi, ki tečejo z enako hitrostjo. V katerem vrstnem redu voda doseže mesta? Kdaj je za neko mesto čas prihoda gotov?", en: "Imagine pouring water from the start city into all pipes at once, flowing at the same speed. In what order does the water reach the cities? When is the arrival time at a city certain?" }, covers: ["m2", "m3"] },
      { tier: 3, type: { sl: "Strukturni okvir (brez rešitve)", en: "Structural frame (no solution)" }, text: { sl: "Vodi dve skupini: zaklenjena mesta (razdalja gotova) in odprta mesta (najboljša doslej znana razdalja). V vsakem koraku odgovori na tri vprašanja: (1) katero odprto mesto lahko varno zakleneš in zakaj je to varno, (2) katere razdalje se lahko zaradi tega izboljšajo, (3) kdaj se ustaviš. Preveri na primeru B.", en: "Keep two groups: locked cities (distance certain) and open cities (best distance known so far). At each step answer three questions: (1) which open city can you safely lock and why is it safe, (2) which distances may improve because of it, (3) when do you stop. Check on case B." }, covers: ["m1", "m2", "m3"] }
    ],
    spoiler_roots: ["dijkstrov", "dijkstra's algorithm", "dijkstra algorithm", "relaks", "relax", "prioritetna vrsta", "priority queue", "kopica", "heap", "bellman", "a-star", "a*"],
    anachronisms: {
      sl: ["Satelitska navigacija in spletni zemljevidi (desetletja kasneje).", "Prioritetna vrsta s kopico ali Fibonaccijeva kopica (1964 oz. 1984).", "Programiranje v višjem jeziku, kot sta ALGOL ali Python."],
      en: ["Satellite navigation and online maps (decades later).", "A heap-based priority queue or Fibonacci heap (1964 and 1984).", "Programming in a high-level language such as ALGOL or Python."]
    },
    alternatives_ok: [
      {
        id: "alt1",
        title: { sl: "Preizkusi vse poti in izberi najkrajšo", en: "Try every route and pick the shortest" },
        keywords: ["vse poti", "vse možnost", "preizkus", "vsako kombinacij", "all routes", "every route", "brute", "try all", "every combinat"],
        evaluation: { sl: "Pravilno, a pri 64 mestih je enostavnih poti lahko astronomsko mnogo – več, kot bi ARMAC pregledal v življenju vesolja. Uporabno le za zelo majhne zemljevide.", en: "Correct, but with 64 cities there can be astronomically many simple routes – more than ARMAC could check in the lifetime of the universe. Useful only for very small maps." },
        seed_prompt: { sl: "Ko preizkušaš poti, ali kdaj računaš isti začetni del poti večkrat? Kako bi si ga zapomnil enkrat za vselej?", en: "When trying routes, do you ever compute the same initial part of a route several times? How would you remember it once and for all?" }
      },
      {
        id: "alt2",
        title: { sl: "Ponavljaj popravke, dokler se nič več ne spremeni", en: "Repeat corrections until nothing changes" },
        keywords: ["ponavljaj", "dokler se", "vse ceste", "krog za krog", "repeat until", "nothing changes", "all roads", "round", "iterat"],
        evaluation: { sl: "Veljavna pot: če v krogih pregleduješ vse ceste in popravljaš razdalje, po največ n−1 krogih dobiš pravilne razdalje – tudi z negativnimi dolžinami (ideja Forda 1956 in Bellmana 1958). Je pa počasnejša: reda n·m namesto n².", en: "A valid path: if you scan all roads in rounds and correct distances, after at most n−1 rounds you get correct distances – even with negative lengths (the idea of Ford 1956 and Bellman 1958). But it is slower: of order n·m instead of n²." },
        seed_prompt: { sl: "Ali lahko izbereš vrstni red pregledovanja tako pametno, da je vsako mesto treba obdelati le enkrat? Kaj moraš predpostaviti o dolžinah cest?", en: "Can you choose the scanning order so cleverly that each city needs to be processed only once? What must you assume about road lengths?" }
      }
    ],
    reveal: {
      title: { sl: "Dijkstrov algoritem", en: "Dijkstra’s algorithm" },
      summary: { sl: "Dijkstra hrani za vsako mesto začasno razdaljo. V vsakem koraku med odprtimi mesti izbere tisto z najmanjšo razdaljo, ga zaklene (ker so dolžine nenegativne, krajše poti ni) in prek njega relaksira razdalje sosedov. Postopek je zasnoval leta 1956 za predstavitev ARMAC na zemljevidu s 64 mesti, objavil pa 1959 v članku „A note on two problems in connexion with graphs“.", en: "Dijkstra keeps a tentative distance for each city. At each step he picks the open city with the smallest distance, locks it (since lengths are non-negative, no shorter route exists) and relaxes its neighbours’ distances through it. He designed it in 1956 for the ARMAC demonstration on a 64-city map and published it in 1959 in “A note on two problems in connexion with graphs”." },
      why_it_worked: { sl: "Namesto pohlepne izbire naslednje ceste je pohlepno izbral naslednje mesto glede na celotno razdaljo od začetka. Ta izbira je dokazljivo varna, zato se nobene odločitve ni treba preklicati. Kasneje je dejal, da mu je pomagalo prav to, da ni imel svinčnika: moral se je izogniti vsem nepotrebnim zapletom.", en: "Instead of greedily choosing the next road, he greedily chose the next city by total distance from the start. That choice is provably safe, so no decision ever has to be undone. He later said that having no pencil helped: he was forced to avoid all avoidable complexity." },
      sources: [
        { label: "Dijkstra (1959), A note on two problems in connexion with graphs, Numerische Mathematik 1", url: "https://doi.org/10.1007/BF01386390" },
        { label: "Misa & Frana (2010), An Interview with Edsger W. Dijkstra, Communications of the ACM 53(8)", url: "https://doi.org/10.1145/1787234.1787249" }
      ]
    },
    transfer_check: {
      question: { sl: "V podzemni železnici vsak odsek med postajama traja nekaj minut (vedno pozitivno). Želiš najzgodnejši prihod na vsako postajo od začetne. Kateri postopek je pravilen?", en: "In a metro network each segment between two stations takes some minutes (always positive). You want the earliest arrival at every station from the start. Which procedure is correct?" },
      options: [
        { id: "a", text: { sl: "Na vsaki postaji vedno vzemi najhitrejši naslednji odsek.", en: "At every station always take the fastest next segment." }, correct: false, explain: { sl: "To je lokalno pohlepna izbira; kratek prvi odsek lahko vodi v dolgo nadaljevanje.", en: "That’s a locally greedy choice; a short first segment can lead to a long continuation." } },
        { id: "b", text: { sl: "Vodi seznam najzgodnejših znanih časov; vedno dokončno potrdi postajo z najmanjšim časom med nepotrjenimi in popravi čase njenih sosed.", en: "Keep a list of earliest known times; always confirm the unconfirmed station with the smallest time and update its neighbours’ times." }, correct: true, explain: { sl: "Ker so časi pozitivni, potrjene postaje ni mogoče doseči hitreje – isti postopek kot na zemljevidu 64 mest.", en: "Since times are positive, a confirmed station cannot be reached faster – the same procedure as on the 64-city map." } },
        { id: "c", text: { sl: "Izberi pot z najmanj postajami.", en: "Choose the route with the fewest stations." }, correct: false, explain: { sl: "Število postaj ne upošteva trajanja odsekov; ena dolga vožnja je lahko počasnejša od treh kratkih.", en: "The number of stations ignores segment durations; one long ride can be slower than three short ones." } }
      ]
    },
    r4_baseline: { sl: "Brez AI igralec običajno predlaga „vedno najkrajšo cesto naprej“ ali ročno primerjanje nekaj poti, redko pa razdelitev na zaklenjena in odprta mesta z utemeljitvijo, zakaj je zaklepanje varno.", en: "Without AI, a player typically proposes “always the shortest next road” or manually comparing a few routes, but rarely the split into locked and open cities with a justification of why locking is safe." }
  }
];
