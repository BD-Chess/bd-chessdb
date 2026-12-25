export const PHYSICS_SCENARIOS = [
  {
    id: "dayton1903",
    domain: "physics",
    year: 1903,
    inventor: { sl: "Wilbur in Orville Wright", en: "Wilbur and Orville Wright" },
    title: { sl: "Krilo, ki ga lahko krmiliš", en: "A Wing You Can Steer" },
    subtitle: {
      sl: "Nadzor nagiba in pogon: kako obdržati ravnotežje v zraku in se potisniti naprej",
      en: "Roll control and propulsion: how to stay balanced in the air and push yourself forward"
    },
    place: { sl: "Dayton, Ohio & Kitty Hawk", en: "Dayton, Ohio & Kitty Hawk" },
    img: "assets/img/dayton1903/glider1901_kite.jpg",
    img_caption: {
      sl: "Jadralno letalo iz leta 1901 v Kitty Hawku, spuščeno kot zmaj. Vzgon je bil le okoli tretjino tega, kar so napovedovale tedanje tabele.",
      en: "The 1901 glider at Kitty Hawk, flown as a kite. Its lift was only about a third of what the published tables predicted."
    },
    img_reveal: "assets/img/dayton1903/firstflight_1903.jpg",
    img_reveal_caption: {
      sl: "17. december 1903: Flyer prvič poleti z lastnim pogonom – 12 sekund, približno 36 metrov. Krmilijo ga zvijanje kril, gibljivo smerno krmilo in sprednje višinsko krmilo.",
      en: "17 December 1903: the Flyer makes its first powered flight – 12 seconds, about 36 metres. It is controlled by wing warping, a movable rudder and a forward elevator."
    },
    microlab: "wright_lift",
    liftbelt_origin: true,
    era_inventory: {
      sl: [
        "kolesarska delavnica: verige, zobniki, kroglični ležaji, napere",
        "smrekov les za nosilce, jesenov les za upognjena rebra",
        "bombažno platno (muslin) za prevleko kril",
        "jeklena žica in Prattova rešetka po Chanutovem dvokrilnem jadralniku",
        "Lilienthalove tabele vzgona in Smeatonov koeficient zračnega upora",
        "zmaji in jadralni preizkusi na peščenih sipinah ob stalnem vetru",
        "ventilator na jermenski pogon in leseni zaboji iz delavnice",
        "tehtnice iz kolesnih naper in žic za merjenje sil",
        "majhen bencinski motor z vodnim hlajenjem in ulitim aluminijastim ohišjem",
        "anemometer, štoparica, metrski trak, beležnice in risarske deske"
      ],
      en: [
        "a bicycle workshop: chains, sprockets, ball bearings, spokes",
        "spruce for spars, ash for bent ribs",
        "cotton muslin for covering the wings",
        "steel wire and a Pratt truss, as in Chanute's biplane glider",
        "Lilienthal's lift tables and Smeaton's air-pressure coefficient",
        "kites and gliding trials on sand dunes with steady winds",
        "a belt-driven workshop fan and wooden crates",
        "balances made from bicycle spokes and wire for measuring forces",
        "a small water-cooled petrol engine with a cast aluminium crankcase",
        "anemometer, stopwatch, tape measure, notebooks and drawing boards"
      ]
    },
    contrasting_cases: [
      {
        id: "cc1",
        a: {
          sl: "Lilienthal krmili svoj jadralnik tako, da premika težo telesa v stran.",
          en: "Lilienthal steers his glider by swinging his body weight sideways."
        },
        b: {
          sl: "Večje in težje krilo se na premik telesa skoraj ne odzove; nenaden sunek vetra ga prevrne.",
          en: "A larger, heavier wing barely responds to body shifts; a sudden gust tips it over."
        },
        question: {
          sl: "Zakaj premikanje teže ne zadostuje za večja letala? Kaj bi moralo namesto tega ustvariti vrtilni moment?",
          en: "Why is weight-shifting not enough for larger aircraft? What should create the rolling moment instead?"
        },
        insight: {
          sl: "Moment mora prihajati iz aerodinamičnih sil na krilu, ki so sorazmerne s površino, ne s pilotovo maso.",
          en: "The moment must come from aerodynamic forces on the wing, which scale with area, not with the pilot's mass."
        }
      },
      {
        id: "cc2",
        a: {
          sl: "Izračun po objavljenih tabelah napove dovolj vzgona za let s pilotom.",
          en: "A calculation from the published tables predicts enough lift to carry a pilot."
        },
        b: {
          sl: "Isto krilo na sipini da le približno tretjino tega vzgona.",
          en: "The same wing on the dune produces only about a third of that lift."
        },
        question: {
          sl: "Ali je napačno krilo ali so napačne tabele? Kako bi to preveril brez tveganja padca?",
          en: "Is the wing wrong or are the tables wrong? How could you test this without risking a crash?"
        },
        insight: {
          sl: "Potrebuješ nadzorovan, ponovljiv preizkus majhnih modelov – vetrovnik s tehtnico.",
          en: "You need a controlled, repeatable test of small models – a wind tunnel with a balance."
        }
      },
      {
        id: "cc3",
        a: {
          sl: "Ladijski vijak v vodi graditelji izdelujejo po izkušnjah: naredijo ga, preizkusijo in popravijo.",
          en: "Shipbuilders design marine propellers by trial and error: build one, test it in water, then reshape it."
        },
        b: {
          sl: "V zraku je motor šibek in vsak kilogram šteje; zračnega potiska ne moreš ugibati na slepo.",
          en: "In air the engine is tiny and every kilogram counts; you cannot guess an air propulsor by trial and error."
        },
        question: {
          sl: "Kaj iz tvoje delavnice in meritev že znaš izračunati za gibanje v zraku — in kako bi to prenesel na pogon naprej?",
          en: "What from your workshop and measurements do you already know how to calculate in air — and how could you apply it to forward thrust?"
        },
        insight: {
          sl: "Vsaka lopatica v zraku deluje po istem fizikalnem zakonu kot površina, ki ustvarja vzgon.",
          en: "Every blade moving through air obeys the same aerodynamic law as a lifting surface."
        }
      },
      {
        id: "cc4",
        a: {
          sl: "Na sipini 1901 jadralnik uspešno nagne eno stran navzgor — a nos letala nepričakovano zavije v nasprotno smer.",
          en: "On the 1901 dune the glider tilts one side upward — yet the nose unexpectedly swings the opposite way."
        },
        b: {
          sl: "Stran, ki ustvari več vzgona, hkrati ustvari tudi večji zračni upor in zaostane.",
          en: "The side producing more lift also produces more air drag and lags behind."
        },
        question: {
          sl: "Zakaj bolj obremenjena stran krila zaostaja in katera tretja os gibanja ostaja brez nadzora?",
          en: "Why does the more heavily loaded wing lag behind, and which third axis of motion remains uncontrolled?"
        },
        insight: {
          sl: "Potrebuješ usklajen nadzor okoli vseh treh osi: nagiba, naklona in zasuka.",
          en: "You need coordinated control about all three axes: roll, pitch and yaw."
        }
      }
    ],
    levels: {
      os: {
        label: { sl: "OŠ (10–14 let)", en: "Primary/Lower secondary (10–14)" },
        scene: {
          sl: "Dayton, Ohio, 1900–1901. V delavnici koles gradita veliko dvokrilno jadralno letalo iz smrekovega lesa, platna in kolesarskih delov. Na sipinah pri Kitty Hawku veter sunkovito nagiba krila, jadralnik pa dvigne le tretjino pričakovane teže.",
          en: "Dayton, Ohio, 1900–1901. In a bicycle workshop you are building a large biplane glider from spruce, muslin and bicycle hardware. On the dunes at Kitty Hawk, wind gusts tip the wings and the glider lifts only a third of the expected weight."
        },
        prompt: {
          sl: "Si izdelovalec koles leta 1900. Zgradil si veliko krilo iz lesa in platna. Kako ga boš v zraku obdržal vodoravno, ko ga veter nagne? In kako ga boš potisnil naprej z majhnim motorjem?",
          en: "You build bicycles in 1900. You have made a big wing of wood and cloth. How will you keep it level in the air when the wind tips it? And how will you push it forward with a small engine?"
        },
        math_note: {
          sl: "Preveri v mikro-laboratoriju spodaj: kako se s kotom napada spreminjata vzgon in upor ter zakaj večji premer pogona potrebuje manj moči.",
          en: "Explore in the micro-lab below: how angle of attack changes lift and drag, and why a larger swept propulsion area requires less power."
        },
        goal: {
          sl: "Ugotovi, da lahko eno stran krila dvigneš tako, da ji spremeniš nagib proti vetru, in da je pogon v zraku mogoče izračunati iz podatkov o krilih.",
          en: "Discover that you can lift one side of the wing by changing its angle to the wind, and that air propulsion can be calculated from wing data."
        },
        success: {
          sl: [
            "opiše, da se en konec krila nagne bolj proti vetru kot drugi",
            "pove, da je treba stvari najprej preizkusiti na majhnih modelih",
            "poveže pogon v zraku z obliko krila"
          ],
          en: [
            "describes tilting one wingtip more into the wind than the other",
            "says that ideas should first be tested on small models",
            "connects air propulsion with the shape of a wing"
          ]
        }
      },
      ss: {
        label: { sl: "SŠ/Gimnazija (15–18 let)", en: "Upper secondary (15–18)" },
        scene: {
          sl: "Zima 1901 v Daytonu. Jadralnik iz leta 1901 je dal le tretjino vzgona, napovedanega po Lilienthalovih tabelah in Smeatonovi konstanti (k ≈ 0,005), med zavijanjem pa je zdrsnil v stran. Za polet z lahkim motorjem (~9 kW) potrebuješ zanesljive meritve, nadzor v treh oseh in učinkovit pogon.",
          en: "Winter 1901 in Dayton. Your 1901 glider delivered only a third of the lift predicted by Lilienthal's tables and Smeaton's constant (k ≈ 0.005), and slipped sideways in turns. To fly with a small ~9 kW engine you need reliable measurements, three-axis control and efficient propulsion."
        },
        prompt: {
          sl: "Vzgon krila je L = ½·ρ·v²·S·C_L. Tvoje jadralno letalo iz leta 1901 daje tretjino napovedanega vzgona. Predlagaj sistem nadzora nagiba, metodo za pridobitev zanesljivih podatkov in zasnovo pogona za motor z okoli 9 kW.",
          en: "Wing lift is L = ½·ρ·v²·S·C_L. Your 1901 glider gives a third of the predicted lift. Propose a roll-control system, a method for obtaining reliable data, and a propulsion design for an engine of about 9 kW."
        },
        math_note: {
          sl: "Količinski odnos: moč pogona P = T^(3/2)/√(2ρA) pada s površino A; razmerje L/D doseže vrh precej pred zlomom vzgona.",
          en: "Quantitative relation: ideal propulsion power P = T^(3/2)/√(2ρA) decreases as swept area A grows; L/D peaks well before stall."
        },
        goal: {
          sl: "Povezati diferencialni vpadni kot z navorom okoli vzdolžne osi, uvesti merilni instrument v zaprtem toku in zasnovati pogon iz aerodinamičnih podatkov.",
          en: "Link a differential angle of attack to a torque about the longitudinal axis, introduce an indoor flow balance, and design propulsion from aerodynamic data."
        },
        success: {
          sl: [
            "izpelje navor nagiba iz razlike vzgona na obeh krilih",
            "prepozna nasprotni zasuk in predlaga nadzor tretje osi",
            "utemelji, zakaj se kot lopatice spreminja s polmerom"
          ],
          en: [
            "derives the roll torque from the lift difference between the two wings",
            "recognises adverse yaw and proposes third-axis control",
            "explains why the blade angle varies with radius"
          ]
        }
      },
      uni: {
        label: { sl: "Fakulteta/Raziskovalec (18+)", en: "University/Researcher (18+)" },
        scene: {
          sl: "Dayton, 1901–1903. Objavljene tabele in Smeatonov koeficient k ≈ 0,005 dajejo 3× previsok vzgon, na sipinah pa nihanje vetra kvari vsako primerjavo. Na voljo imaš kolesarsko delavnico brez moderne aerodinamike (Prandtlova mejna plast še ne obstaja).",
          en: "Dayton, 1901–1903. Published tables and Smeaton's coefficient k ≈ 0.005 overpredict lift by 3×, while gusting dune winds ruin every field comparison. You have a bicycle workshop with no modern aerodynamics (Prandtl's boundary layer does not yet exist)."
        },
        prompt: {
          sl: "Ob vrednostih iz leta 1901 (Smeatonov k ≈ 0,005 v anglosaksonskih enotah) ugotovi izvor sistematične napake, zasnuj laboratorijski poskus z ločenim merjenjem vzgona in upora (ničelna metoda z izravnavo), formuliraj stabilnost in krmiljenje v treh oseh ter optimiziraj pogon z lokalno analizo hitrosti, ne da bi uporabil pojme, ki še ne obstajajo.",
          en: "Given 1901 values (Smeaton's k ≈ 0.005 in imperial units), identify the source of the systematic error, design a laboratory experiment that separates lift and drag (a null-balance method), formulate three-axis stability and control, and optimise propulsion using local-velocity analysis, without using concepts that do not yet exist."
        },
        math_note: {
          sl: "Merilna ideja: če v istem toku uravnovesiš silo na model s silo na referenčno ploščo, se neznana hitrost v² okrajša.",
          en: "Measurement principle: balancing model force against a reference plate in the same airflow cancels the unknown v² term."
        },
        goal: {
          sl: "Rekonstruirati raziskovalno metodo: korekcija k ≈ 0,0033, sistematično merjenje profilov, sklopljeno krmiljenje v treh oseh in visoko učinkovit pogon.",
          en: "Reconstruct the research method: correcting k to ≈ 0.0033, systematically measuring airfoils, coupling three-axis control, and high-efficiency propulsion."
        },
        success: {
          sl: [
            "loči napako v koeficientu od napake v obliki profila",
            "zasnuje tehtnico, ki meri razmerja sil, neodvisno od hitrosti toka",
            "obravnava pogon kot vsoto elementov z lokalno hitrostjo ωr in hitrostjo leta v",
            "pojasni, zakaj nasprotno vrteča pogona izničita reakcijski navor"
          ],
          en: [
            "separates the coefficient error from the airfoil-shape error",
            "designs a balance measuring force ratios independent of flow speed",
            "treats propulsion as a sum of elements with local speed ωr and flight speed v",
            "explains why counter-rotating propulsors cancel reaction torque"
          ]
        }
      }
    },
    milestones: [
      {
        id: "m1",
        label: { sl: "Diferencialni vzgon za nagib", en: "Differential lift for roll" },
        keywords: {
          sl: ["zvijanje", "zvij", "različen kot", "ena stran več vzgona", "krilce", "nagib"],
          en: ["warp", "twist the wing", "different angle", "more lift on one side", "aileron", "roll"]
        }
      },
      {
        id: "m2",
        label: { sl: "Nadzor v treh oseh", en: "Three-axis control" },
        keywords: {
          sl: ["smerno krmilo", "zasuk", "tri osi", "višinsko krmilo", "nasprotni zasuk"],
          en: ["rudder", "yaw", "three axes", "elevator", "adverse yaw"]
        }
      },
      {
        id: "m3",
        label: { sl: "Lastni podatki iz vetrovnika", en: "Own data from a wind tunnel" },
        keywords: {
          sl: ["vetrovnik", "model", "tehtnica", "izmeriti", "tabele so napačne", "koeficient"],
          en: ["wind tunnel", "model", "balance", "measure", "tables are wrong", "coefficient"]
        }
      },
      {
        id: "m4",
        label: { sl: "Propeler kot vrteče se krilo", en: "Propeller as a rotating wing" },
        keywords: {
          sl: ["propeler je krilo", "vrteče krilo", "zvita lopatica", "potisk kot vzgon", "hitrost konice"],
          en: ["propeller is a wing", "rotating wing", "twisted blade", "thrust as lift", "tip speed"]
        }
      }
    ],
    hints: [
      {
        tier: 1,
        label: { sl: "Pogled", en: "Look" },
        text: {
          sl: "Opazuj ptico, ki se nagne v zavoj. Ali premakne celo telo – ali kaj spremeni na konicah kril?",
          en: "Watch a bird banking into a turn. Does it move its whole body – or does it change something at the wingtips?"
        }
      },
      {
        tier: 2,
        label: { sl: "Smer", en: "Direction" },
        text: {
          sl: "Če ima levo krilo malo večji vpadni kot kot desno, kaj se zgodi z vzgonom na vsaki strani? Ne zaupaj tujim tabelam – kako bi to izmeril sam, na mizi?",
          en: "If the left wing has a slightly bigger angle of attack than the right, what happens to the lift on each side? Don't trust others' tables – how could you measure it yourself, on a workbench?"
        }
      },
      {
        tier: 3,
        label: { sl: "Skoraj rešitev", en: "Almost there" },
        text: {
          sl: "Zvij kartonsko škatlo brez dna med prsti: en konec se nagne gor, drugi dol. Enako lahko zviješ celo dvokrilno rešetko. Propeler pa obravnavaj kot krilo, ki se giblje v krogu – njegov vzgon je potisk.",
          en: "Twist an open-ended cardboard box between your fingers: one end tilts up, the other down. You can twist a whole biplane truss the same way. Treat the propeller as a wing moving in a circle – its lift is the thrust."
        }
      }
    ],
    spoiler_roots: {
      sl: ["zvijanje kril", "wing warping", "wright flyer", "vetrovnik wright", "krilca", "aileron", "prekrižana veriga"],
      en: ["wing warping", "wright flyer", "aileron", "wright wind tunnel", "crossed chain"]
    },
    anachronisms: [
      {
        term: { sl: "reaktivni motor", en: "jet engine" },
        why: { sl: "Prvi delujoči reaktivni motorji so iz konca tridesetih let 20. stoletja.", en: "The first working jet engines date from the late 1930s." }
      },
      {
        term: { sl: "ogljikova vlakna, kompoziti", en: "carbon fibre, composites" },
        why: { sl: "Ti materiali so iz druge polovice 20. stoletja.", en: "These materials belong to the second half of the 20th century." }
      },
      {
        term: { sl: "računalniška simulacija toka (CFD)", en: "computer flow simulation (CFD)" },
        why: { sl: "Leta 1903 ni računalnikov; vse je treba izmeriti ali izračunati ročno.", en: "There are no computers in 1903; everything must be measured or calculated by hand." }
      },
      {
        term: { sl: "giroskopski avtopilot", en: "gyroscopic autopilot" },
        why: { sl: "Sperryjev stabilizator je bil predstavljen šele leta 1914.", en: "Sperry's stabiliser was only demonstrated in 1914." }
      },
      {
        term: { sl: "teorija mejne plasti in Reynoldsovo število v aeronavtiki", en: "boundary-layer theory and Reynolds number in aeronautics" },
        why: { sl: "Prandtlova mejna plast je iz leta 1904, sistematična uporaba v letalstvu pride pozneje.", en: "Prandtl's boundary layer dates from 1904; systematic use in aeronautics came later." }
      },
      {
        term: { sl: "električno krmiljenje (fly-by-wire)", en: "fly-by-wire" },
        why: { sl: "Zahteva elektroniko in računalnike, ki ne obstajajo.", en: "It requires electronics and computers that do not exist." }
      }
    ],
    alternatives_ok: [
      {
        id: "alt_ailerons",
        card: "B",
        historical: true,
        title: { sl: "Krilca (aileroni) namesto zvijanja kril", en: "Ailerons instead of wing warping" },
        text: {
          sl: "Ločene gibljive zaklopke na zadnjem robu kril, ki se odklonijo v nasprotnih smereh. Ideja je bila patentirana že leta 1868 (Matthew Boulton v Angliji), torej je v tem času dosegljiva.",
          en: "Separate hinged flaps on the trailing edges that deflect in opposite directions. The idea was patented as early as 1868 (Matthew Boulton in England), so it is available in this era."
        },
        valid_because: {
          sl: "Ustvarja enak diferencialni vzgon kot zvijanje, a omogoča togo, trdnejšo zgradbo krila. Prav tako zahteva usklajeno smerno krmilo zaradi nasprotnega zasuka.",
          en: "It produces the same differential lift as warping while allowing a stiffer wing structure. It likewise needs a coordinated rudder because of adverse yaw."
        }
      },
      {
        id: "alt_liftbelt",
        card: "B",
        historical: false,
        origin: {
          sl: "LIFT-BELT je resnično nastal med igranjem te epizode pri BD × AI Lab.",
          en: "LIFT-BELT was genuinely invented while playing this episode at BD × AI Lab."
        },
        title: { sl: "LIFT-BELT: gosenični trak z vzgonskimi lopaticami", en: "LIFT-BELT: a caterpillar track with lifting slats" },
        text: {
          sl: "Neskončen trak (kot pri gosenici ali kolesarski verigi), ki ga poganja motor in na katerega so pritrjene majhne lopatice s profilom krila. Ko trak teče, lopatice režejo zrak in ustvarjajo vzgon ali potisk – kot vrsta kril, ki se neprestano obnavlja.",
          en: "An endless belt (like a caterpillar track or bicycle chain) driven by the engine and carrying small slats with an airfoil profile. As the belt runs, the slats cut through the air and generate lift or thrust – like a continuously renewed row of wings."
        },
        valid_because: {
          sl: "Gradi na istem ključnem uvidu kot propeler: vsaka lopatica, ki se giblje skozi zrak pod vpadnim kotom, je krilo. Uporablja tehnologijo kolesarske delavnice (verige, zobniki). Odprti izzivi, ki jih mora igralec obravnavati: masa traku, trenje v vodilih in povratni del traku, kjer lopatice ustvarjajo nasprotno silo, če jih ne zasukaš (prestavljanje) ali zaščitiš.",
          en: "It builds on the same key insight as the propeller: every slat moving through air at an angle of attack is a wing. It uses bicycle-workshop technology (chains, sprockets). Open challenges the player must address: belt mass, friction in the guides, and the return run, where slats produce an opposing force unless they are feathered or shielded."
        }
      },
      {
        id: "alt_canard_tail",
        card: "B",
        historical: false,
        title: { sl: "Zadnje namesto sprednjega višinskega krmila", en: "Tail elevator instead of canard" },
        text: {
          sl: "Višinsko krmilo za krilom namesto pred njim, kot pri Cayleyjevih in Penaudovih modelih.",
          en: "An elevator behind the wing instead of in front, as in Cayley's and Pénaud's models."
        },
        valid_because: {
          sl: "Daje naravno stabilnost naklona; Wrighta sta izbrala sprednje krmilo zaradi zaščite pri strmoglavljenju, obe rešitvi pa sta veljavni.",
          en: "It gives natural pitch stability; the Wrights chose a forward elevator partly for crash protection, but both solutions are valid."
        }
      }
    ],
    reveal: {
      sl: "Wrighta sta leta 1899 opazila, da lahko z zvijanjem kartonske škatle nagneta oba konca v nasprotni smeri, in to prenesla na dvokrilno rešetko. Ko je jadralnik iz leta 1901 dal premalo vzgona, sta jeseni 1901 zgradila vetrovnik in z doma narejenimi tehtnicami izmerila okoli 200 profilov ter popravila Smeatonov koeficient s 0,005 na približno 0,0033. Jadralnik iz leta 1902 je dobil gibljivo smerno krmilo, povezano z zvijanjem, kar je rešilo nasprotni zasuk – prvi popoln nadzor v treh oseh. Za Flyer sta propeler obravnavala kot vrteče se krilo in dosegla izkoristek okoli 70–75 %. Dva protivrtljiva propelerja je poganjal motor s 12 KM, ki ga je izdelal mehanik Charlie Taylor. 17. decembra 1903 je Orville letel 12 sekund.",
      en: "In 1899 the Wrights noticed that twisting a cardboard box tilted its two ends in opposite directions, and transferred this to a biplane truss. When the 1901 glider gave too little lift, they built a wind tunnel in autumn 1901, measured about 200 airfoils with home-made balances, and corrected Smeaton's coefficient from 0.005 to about 0.0033. The 1902 glider received a movable rudder linked to the warping, solving adverse yaw – the first complete three-axis control. For the Flyer they treated the propeller as a rotating wing and achieved roughly 70–75 % efficiency. Two counter-rotating propellers were driven by a 12 hp engine built by mechanic Charlie Taylor. On 17 December 1903 Orville flew for 12 seconds."
    },
    transfer_check: {
      id: "z6_dayton1903",
      mode: "isomorphic_mcq",
      ai_required: false,
      stem: {
        sl: "Inženirka oblikuje lopatico vetrne turbine. Opaziš, da je lopatica ob pestu močno nagnjena, na konici pa skoraj ravna. Zakaj?",
        en: "An engineer designs a wind-turbine blade. You notice the blade is steeply angled near the hub but almost flat at the tip. Why?"
      },
      options: [
        {
          id: "a",
          text: { sl: "Da je lopatica na konici lažja in se manj upogiba.", en: "So the blade is lighter at the tip and bends less." },
          correct: false,
          feedback: { sl: "Masa je pomembna, a ne pojasni spreminjanja kota.", en: "Mass matters, but it does not explain the changing angle." }
        },
        {
          id: "b",
          text: {
            sl: "Ker se konica giblje hitreje kot del ob pestu, zato mora biti kot drugačen, da ima vsak del lopatice približno enak ugoden vpadni kot.",
            en: "Because the tip moves faster than the root, so the angle must differ for every part of the blade to keep a similar favourable angle of attack."
          },
          correct: true,
          feedback: {
            sl: "Točno. To je isti uvid kot pri Wrightovem propelerju: vsak del lopatice je krilo z lastno lokalno hitrostjo.",
            en: "Correct. This is the same insight as the Wright propeller: each blade section is a wing with its own local speed."
          }
        },
        {
          id: "c",
          text: { sl: "Zaradi estetike – zvita lopatica je lepša.", en: "For aesthetics – a twisted blade looks nicer." },
          correct: false,
          feedback: { sl: "Oblika ni okrasna; vsak stopinjski odklon spremeni sile.", en: "The shape is not decorative; every degree changes the forces." }
        },
        {
          id: "d",
          text: { sl: "Da veter ne zdrsne s konice.", en: "So the wind does not slip off the tip." },
          correct: false,
          feedback: { sl: "Pomisli na lokalno hitrost v odvisnosti od polmera.", en: "Think about local speed as a function of radius." }
        }
      ],
      mapping: {
        sl: "Propeler Flyerja ↔ lopatica turbine: oba sta vrteči se krili, kjer je relativni tok kombinacija hitrosti ωr in vzdolžnega toka; zvitost ohranja ustrezen vpadni kot vzdolž celega razpona.",
        en: "Flyer propeller ↔ turbine blade: both are rotating wings where the relative flow combines speed ωr and the axial flow; twist keeps a suitable angle of attack along the whole span."
      },
      pass_rule: "single_correct"
    },
    sources: [
      { label: "National Air and Space Museum — 1903 Wright Flyer", url: "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000" },
      { label: "US Patent 821,393 — O. & W. Wright, Flying-Machine (1906)", url: "https://patents.google.com/patent/US821393A/en" },
      { label: "BD × AI Lab — LIFT-BELT Propulsor Research Note (n = 1)", url: "https://www.mdlxdcc.org/crp/Lift_Belt_Propulsor.html" }
    ],
    r4_baseline: {
      label: { sl: "Tipičen prvi odgovor", en: "Typical first answer" },
      answer: {
        sl: "Pilot naj se nagne na drugo stran, letalo pa naj ima večji motor.",
        en: "The pilot should lean to the other side and the aircraft should have a bigger engine."
      },
      gap: {
        sl: "Manjka aerodinamični vir navora, preverjanje podatkov z meritvami in razumevanje propelerja kot krila.",
        en: "Missing an aerodynamic source of torque, verification of data by measurement, and understanding the propeller as a wing."
      }
    }
  },
  {
    id: "faraday1831",
    domain: "physics",
    year: 1831,
    inventor: { sl: "Michael Faraday", en: "Michael Faraday" },
    title: { sl: "Elektrika iz magnetizma", en: "Electricity from Magnetism" },
    subtitle: {
      sl: "Elektromagnetna indukcija: kdaj magnet požene električni tok",
      en: "Electromagnetic induction: when does a magnet drive an electric current"
    },
    place: { sl: "London, Royal Institution", en: "London, Royal Institution" },
    img: "assets/img/faraday1831/06-miza-1831.svg",
    img_caption: {
      sl: "Faradayeva delovna miza leta 1831: železen obroč z dvema tuljavama, Voltov člen in galvanometer. Ørsted je pokazal, da tok ustvari magnetizem – ali velja tudi obratno?",
      en: "Faraday's workbench in 1831: an iron ring with two coils, a voltaic battery and a galvanometer. Ørsted showed that current creates magnetism – does the reverse also hold?"
    },
    img_reveal: "assets/img/faraday1831/10-disk-1831.svg",
    img_reveal_caption: {
      sl: "Bakreni disk, ki se vrti med poloma velikega magneta: prvi generator neprekinjenega toka (oktober 1831).",
      en: "A copper disc spinning between the poles of a large magnet: the first generator of continuous current (October 1831)."
    },
    microlab: "faraday_flux",
    era_inventory: {
      sl: [
        "Voltovi členi in baterije celic",
        "bakrena žica, izolirana z bombažno nitjo in kalikom",
        "obroč iz mehkega železa",
        "trajni paličasti magneti iz jekla in velik sestavljen magnet Kraljeve družbe",
        "galvanometer z magnetno iglo",
        "Ørstedovo odkritje (1820): tok odkloni magnetno iglo",
        "Amperovi poskusi s tokovnimi zankami",
        "Aragov vrteči se bakreni disk (1824), ki vleče magnetno iglo",
        "elektromagneti (Sturgeon, Henry)",
        "laboratorijski dnevnik in natančni ročni zapisi"
      ],
      en: [
        "voltaic piles and batteries of cells",
        "copper wire insulated with cotton thread and calico",
        "a ring of soft iron",
        "permanent steel bar magnets and the Royal Society's large compound magnet",
        "a galvanometer with a magnetic needle",
        "Ørsted's discovery (1820): a current deflects a magnetic needle",
        "Ampère's experiments with current loops",
        "Arago's spinning copper disc (1824) that drags a magnetic needle",
        "electromagnets (Sturgeon, Henry)",
        "a laboratory diary and careful handwritten records"
      ]
    },
    contrasting_cases: [
      {
        id: "cc1",
        a: {
          sl: "Ørsted (1820): ko po žici teče stalen tok iz baterije, se magnetna igla ob žici takoj obrne in ostane obrnjena.",
          en: "Ørsted (1820): while a steady battery current flows through a wire, a nearby compass needle turns and stays deflected."
        },
        b: {
          sl: "Poskus z dvema vzporednima žicama (1825): po prvi teče stalen tok, druga vodi na galvanometer — igla miruje.",
          en: "Parallel wires experiment (1825): steady current flows in the first wire while the second goes to a galvanometer — the needle stays still."
        },
        question: {
          sl: "Zakaj enosmerna pot »tok → magnet« deluje pri stalnem toku, obratna pot pa pri stalnem magnetizmu ne pokaže ničesar?",
          en: "Why does 'current → magnetism' work with a steady current, whereas the reverse produces nothing when magnetism stays steady?"
        },
        insight: {
          sl: "Opazuj, kaj se zgodi v trenutku, ko se stanje ne ohranja več enako.",
          en: "Watch closely what happens at the instant the state is no longer steady."
        }
      },
      {
        id: "cc2",
        a: {
          sl: "Močan jeklen magnet leži v mirujoči bakreni tuljavi, povezani z galvanometrom: igla kaže 0.",
          en: "A strong steel magnet lies at rest inside a copper coil wired to a galvanometer: the needle reads 0."
        },
        b: {
          sl: "Ampère uči, da je vsak magnet poln drobnih tokov — vendar sam močan magnet v bližini žice še ne požene toka.",
          en: "Ampère teaches that every magnet is full of tiny currents — yet placing a stronger magnet next to a wire still gives zero reading."
        },
        question: {
          sl: "Kaj moraš spremeniti v poskusu z magnetom in tuljavo, če močnejši mirujoči magnet ne pomaga?",
          en: "What must you change in the magnet-and-coil experiment if simply using a stronger stationary magnet does nothing?"
        },
        insight: {
          sl: "Odločilna ni jakost mirujočega magnetizma, temveč sprememba skozi čas.",
          en: "What matters is not the strength of steady magnetism, but its change over time."
        }
      },
      {
        id: "cc3",
        a: {
          sl: "Bakreni disk miruje pod obešeno magnetno iglo: baker ni magneten in igla se ne zgane.",
          en: "A copper disc rests under a suspended magnetic needle: copper is non-magnetic and the needle does not move."
        },
        b: {
          sl: "Arago (1824): ko isti bakreni disk vrtiš pod iglo, jo začne vleči za seboj v smeri vrtenja.",
          en: "Arago (1824): when you spin the same copper disc under the needle, it drags the needle along in the direction of rotation."
        },
        question: {
          sl: "Kaj bi se lahko dogajalo v nemagnetnem bakru šele takrat, ko se giblje glede na magnet?",
          en: "What could be happening inside non-magnetic copper only while it moves relative to a magnet?"
        },
        insight: {
          sl: "Relativno gibanje prevodnika glede na magnet sproži pojav, ki ga v mirovanju ni.",
          en: "Relative motion between a conductor and a magnet triggers an effect absent at rest."
        }
      },
      {
        id: "cc4",
        a: {
          sl: "Enkratni premik ali vklop da kvečjemu kratek sunek, ki takoj izgine.",
          en: "A single push or switch-on produces at best a brief kick that immediately dies away."
        },
        b: {
          sl: "Na delovni mizi potrebuješ napravo, ki ostane na mestu, a njeno delovanje se nikoli ne ustavi.",
          en: "On a workbench you need a device that stays in one place yet never runs out of motion."
        },
        question: {
          sl: "Katera vrsta gibanja se lahko ponavlja v nedogled na isti delovni mizi?",
          en: "What kind of motion can continue indefinitely on the same workbench?"
        },
        insight: {
          sl: "Neprekinjeno vrtenje ohranja stalno relativno gibanje brez prekinitev.",
          en: "Continuous rotation maintains uninterrupted relative motion."
        }
      }
    ],
    levels: {
      os: {
        label: { sl: "OŠ (10–14 let)", en: "Primary/Lower secondary (10–14)" },
        scene: {
          sl: "London, Royal Institution, avgust 1831. Že deset let vemo, da električni tok v žici obrne magnetno iglo (Ørsted, 1820). Na delovni mizi imaš baterijo, bakreno žico, železne obroče, jeklene magnete in galvanometer — vsi dotedanji poskusi z mirujočimi magneti pa so dali iglo na 0.",
          en: "London, Royal Institution, August 1831. For ten years everyone has known that electric current turns a compass needle (Ørsted, 1820). On your bench sit a battery, copper wire, soft iron, steel magnets and a galvanometer — yet every test with stationary magnets has left the needle at 0."
        },
        prompt: {
          sl: "Leto je 1831. Vemo, da električni tok v žici naredi magnet. Imaš magnete, žico, baterijo in iglo, ki zaznava tok. Kako bi iz magneta dobil elektriko?",
          en: "It is 1831. We know an electric current in a wire makes a magnet. You have magnets, wire, a battery and a needle that detects current. How would you get electricity from a magnet?"
        },
        math_note: {
          sl: "Preizkusi spodnji balistični galvanometer: primerjaj mirovanje, počasen premik in hiter premik magneta skozi tuljavo.",
          en: "Try the ballistic galvanometer lab below: compare resting, slow motion, and fast motion of the magnet through the coil."
        },
        goal: {
          sl: "Ugotovi, da miren magnet ne da toka, gibanje magneta ali vklop in izklop pa da.",
          en: "Discover that a stationary magnet gives no current, but moving the magnet or switching on and off does."
        },
        success: {
          sl: [
            "opazi, da igla zaniha samo ob premiku ali vklopu",
            "predlaga, da se mora nekaj neprestano gibati ali spreminjati",
            "predlaga vrtenje kot način za stalen tok"
          ],
          en: [
            "notices that the needle swings only when something moves or switches",
            "proposes that something must keep moving or changing",
            "proposes rotation as a way to get a steady current"
          ]
        }
      },
      ss: {
        label: { sl: "SŠ/Gimnazija (15–18 let)", en: "Upper secondary (15–18)" },
        scene: {
          sl: "Royal Institution, 1831. Tvoji poskusi iz let 1824–1828 z mirujočimi magneti in stalnimi tokovi v vzporednih žicah niso dali nobenega odklona. Zdaj imaš močnejšo baterijo, veliko izolirane bakrene žice, mehko železo in občutljiv galvanometer.",
          en: "Royal Institution, 1831. Your 1824–1828 trials with resting magnets and steady currents in parallel wires produced zero deflection. Now you have a stronger battery, spools of insulated copper wire, soft iron and a sensitive galvanometer."
        },
        prompt: {
          sl: "Oblikuj niz poskusov, ki ločijo hipotezo »stalen magnetizem povzroča tok« od hipoteze »sprememba magnetizma povzroča tok«. Nato zasnuj napravo, ki daje neprekinjen tok.",
          en: "Design a series of experiments that distinguish the hypothesis 'steady magnetism causes current' from 'a change in magnetism causes current'. Then design a device that delivers continuous current."
        },
        math_note: {
          sl: "Opazuj v laboratoriju: kako odklon igle zavisi od števila ovojev N, hitrosti premika v in smeri gibanja (noter proti ven).",
          en: "Measure in the lab: how needle deflection depends on coil turns N, speed v, and direction of motion (in vs out)."
        },
        goal: {
          sl: "Uvesti pojem magnetnega pretoka in povezati inducirano napetost s hitrostjo njegove spremembe; zasnovati napravo za stalen tok.",
          en: "Introduce magnetic flux and link induced voltage to its rate of change; design a continuous-current device."
        },
        success: {
          sl: [
            "uporabi kontrolni poskus s stalnim tokom",
            "pove, da je odklon večji pri hitrejšem gibanju",
            "pojasni, da smer toka sledi smeri spremembe",
            "opiše vrteči se prevodnik z drsnima kontaktoma"
          ],
          en: [
            "uses a control experiment with steady current",
            "says the deflection is larger for faster motion",
            "explains that the current's direction follows the direction of change",
            "describes a rotating conductor with sliding contacts"
          ]
        }
      },
      uni: {
        label: { sl: "Fakulteta/Raziskovalec (18+)", en: "University/Researcher (18+)" },
        scene: {
          sl: "London, jesen 1831. Maxwellove enačbe (1865) in elektron (1897) še ne obstajajo; poznaš le eksperimentalne zakone Ørsteda, Ampèra in Aragovo rotacijo (1824). Na mizi imaš galvanometer, bakrene tuljave, mehko železo in trajne magnete.",
          en: "London, autumn 1831. Maxwell's equations (1865) and the electron (1897) do not exist yet; you know only the experimental findings of Ørsted, Ampère, and Arago's rotation (1824). Your bench holds a galvanometer, copper coils, soft iron and permanent magnets."
        },
        prompt: {
          sl: "Brez Maxwellovih enačb (1865) in brez pojma elektrona formuliraj kvantitativni zakon pojava z jezikom silnic, ki ga je mogoče preveriti z galvanometrom. Obravnavaj tudi primer, ko se giblje prevodnik, in pojasni Aragovo rotacijo.",
          en: "Without Maxwell's equations (1865) and without the electron, formulate a quantitative law of the phenomenon in the language of lines of force that can be tested with a galvanometer. Also treat a moving conductor and explain Arago's rotation."
        },
        math_note: {
          sl: "Balistični galvanometer integrira kratek tokovni sunek: skupni naboj Q = ∫I dt = −(N/R)ΔΦ je neodvisen od hitrosti, vršni tok pa raste z |dΦ/dt|.",
          en: "A ballistic galvanometer integrates a brief current pulse: total charge Q = ∫I dt = −(N/R)ΔΦ depends only on ΔΦ, while peak current scales with |dΦ/dt|."
        },
        goal: {
          sl: "Priti do kvantitativne odvisnosti od hitrosti spremembe števila silnic ter pojasniti transformatorsko in gibalno delovanje.",
          en: "Arrive at the quantitative rate-of-change law for lines of force and distinguish static-coil vs moving-conductor setups."
        },
        success: {
          sl: [
            "operacionalizira silnice kot merljivo količino",
            "loči časovno spremembo polja od gibanja prevodnika",
            "izpelje napetost vrtečega se prevodnika",
            "pojasni, da tokovi zavirajo relativno gibanje (energijska bilanca)"
          ],
          en: [
            "operationalises lines of force as a measurable quantity",
            "distinguishes a time-varying field from a moving conductor",
            "derives the EMF of a rotating conductor",
            "explains that currents oppose relative motion (energy balance)"
          ]
        }
      }
    },
    milestones: [
      {
        id: "m1",
        label: { sl: "Stalen magnetizem ne da toka", en: "Steady magnetism gives no current" },
        keywords: {
          sl: ["miruje", "stalen tok ne", "nič se ne zgodi", "samo ob vklopu", "samo ob izklopu"],
          en: ["at rest", "steady current no", "nothing happens", "only when switching on", "only when switching off"]
        }
      },
      {
        id: "m2",
        label: { sl: "Sprememba pretoka", en: "Change of flux" },
        keywords: {
          sl: ["sprememba", "spreminja", "pretok", "silnice", "gibanje magneta", "hitreje"],
          en: ["change", "changing", "flux", "lines of force", "moving magnet", "faster"]
        }
      },
      {
        id: "m3",
        label: { sl: "Smer toka sledi smeri spremembe", en: "Current direction follows direction of change" },
        keywords: {
          sl: ["nasprotna smer", "obrne", "noter in ven", "vklop izklop nasprotno"],
          en: ["opposite direction", "reverses", "in and out", "on off opposite"]
        }
      },
      {
        id: "m4",
        label: { sl: "Neprekinjen tok z vrtenjem", en: "Continuous current by rotation" },
        keywords: {
          sl: ["vrteči disk", "vrtenje", "bakreni disk", "drsni kontakt", "generator", "dinamo"],
          en: ["spinning disc", "rotation", "copper disc", "sliding contact", "generator", "dynamo"]
        }
      }
    ],
    hints: [
      {
        tier: 1,
        label: { sl: "Pogled", en: "Look" },
        text: {
          sl: "Ne glej samo, kam se igla premakne – glej, KDAJ se premakne.",
          en: "Don't just watch where the needle moves – watch WHEN it moves."
        }
      },
      {
        tier: 2,
        label: { sl: "Smer", en: "Direction" },
        text: {
          sl: "Primerjaj trenutek vklopa, čas stalnega toka in trenutek izklopa. Kaj se zgodi z magnetizmom v obroču v vsakem od teh treh obdobij?",
          en: "Compare the moment of switching on, the time of steady current and the moment of switching off. What happens to the magnetism in the ring in each of these three periods?"
        }
      },
      {
        tier: 3,
        label: { sl: "Skoraj rešitev", en: "Almost there" },
        text: {
          sl: "Tok se pojavi, ko se število silnic skozi zanko spreminja – in to lahko dosežeš tudi z gibanjem. Če želiš, da se sprememba nikoli ne konča, uporabi nekaj, kar se vrti, in prevodnik, ki neprestano reže silnice.",
          en: "Current appears when the number of lines of force through the loop is changing – and you can achieve that by motion too. If you want the change never to end, use something that rotates and a conductor that keeps cutting lines of force."
        }
      }
    ],
    spoiler_roots: {
      sl: ["faradayev zakon", "elektromagnetna indukcija", "lenz", "homopolarni", "faradayev disk", "bakreni disk med poloma"],
      en: ["faraday's law", "electromagnetic induction", "lenz", "homopolar", "faraday disk", "faraday disc"]
    },
    anachronisms: [
      {
        term: { sl: "Maxwellove enačbe", en: "Maxwell's equations" },
        why: { sl: "Objavljene šele 1865.", en: "Published only in 1865." }
      },
      {
        term: { sl: "Lenzovo pravilo", en: "Lenz's law" },
        why: { sl: "Lenz ga je objavil leta 1834, tri leta pozneje.", en: "Lenz published it in 1834, three years later." }
      },
      {
        term: { sl: "elektron", en: "electron" },
        why: { sl: "Thomson ga je odkril leta 1897.", en: "Thomson discovered it in 1897." }
      },
      {
        term: { sl: "osciloskop, digitalni multimeter", en: "oscilloscope, digital multimeter" },
        why: { sl: "Na voljo je le galvanometer z magnetno iglo.", en: "Only a needle galvanometer is available." }
      },
      {
        term: { sl: "neodimovi magneti", en: "neodymium magnets" },
        why: { sl: "Razviti v osemdesetih letih 20. stoletja.", en: "Developed in the 1980s." }
      },
      {
        term: { sl: "enota weber, tesla", en: "units weber, tesla" },
        why: { sl: "Enote magnetnega pretoka in gostote so bile določene mnogo pozneje.", en: "Units of magnetic flux and flux density were defined much later." }
      }
    ],
    alternatives_ok: [
      {
        id: "alt_moving_coil",
        card: "B",
        historical: true,
        title: { sl: "Gibljiva tuljava namesto gibljivega magneta", en: "Moving coil instead of moving magnet" },
        text: {
          sl: "Tuljavo premikaš ali vrtiš ob mirujočem magnetu.",
          en: "You move or rotate the coil next to a stationary magnet."
        },
        valid_because: {
          sl: "Pomembno je le relativno gibanje in sprememba pretoka; to je osnova poznejših dinamov.",
          en: "Only the relative motion and change in flux matter; this is the basis of later dynamos."
        }
      },
      {
        id: "alt_variable_current",
        card: "B",
        historical: false,
        title: { sl: "Spreminjanje toka s premičnim kontaktom", en: "Varying the current with a sliding contact" },
        text: {
          sl: "Tok v prvi tuljavi zvezno povečuješ in zmanjšuješ, npr. s premikanjem kontakta vzdolž dolge žice ali z dodajanjem celic.",
          en: "You continuously increase and decrease the current in the first coil, e.g. by sliding a contact along a long wire or adding cells."
        },
        valid_because: {
          sl: "Vsaka sprememba toka spremeni pretok in požene tok v drugi tuljavi – zametek transformatorja.",
          en: "Each change in current changes the flux and drives current in the second coil – the seed of the transformer."
        }
      },
      {
        id: "alt_rotating_wire_loop",
        card: "B",
        historical: false,
        title: { sl: "Vrteča zanka namesto diska", en: "Rotating loop instead of disc" },
        text: {
          sl: "Žična zanka, ki se vrti v polju magneta, z obročema za odvzem toka.",
          en: "A wire loop rotating in a magnet's field, with rings to collect the current."
        },
        valid_because: {
          sl: "Daje izmeničen tok; veljavna pot do generatorja, čeprav drugačna od Faradayevega diska.",
          en: "It produces alternating current; a valid route to a generator, though different from Faraday's disc."
        }
      }
    ],
    reveal: {
      sl: "29. avgusta 1831 je Faraday navil dve tuljavi na železen obroč. Ko je eno priključil na baterijo, je galvanometer na drugi le za trenutek zanihal – ob izklopu pa v nasprotno smer. Stalni tok ni dal ničesar. 17. oktobra je pokazal, da enako stori magnet, ki ga potisneš v tuljavo ali izvlečeš iz nje. 28. oktobra je med pola velikega magneta postavil vrteči se bakreni disk z drsnima kontaktoma in dobil neprekinjen tok – prvi generator. Sklep: tok ne nastane zaradi magnetizma, temveč zaradi njegove spremembe skozi zanko, kar je pozneje Maxwell zapisal kot ε = −dΦ/dt.",
      en: "On 29 August 1831 Faraday wound two coils on an iron ring. When he connected one to a battery, the galvanometer on the other swung only for an instant – and the opposite way on disconnection. A steady current produced nothing. On 17 October he showed that a magnet pushed into or pulled out of a coil does the same. On 28 October he placed a spinning copper disc with sliding contacts between the poles of a large magnet and obtained a continuous current – the first generator. Conclusion: current arises not from magnetism but from its change through the loop, which Maxwell later wrote as ε = −dΦ/dt."
    },
    transfer_check: {
      id: "z6_faraday1831",
      mode: "isomorphic_mcq",
      ai_required: false,
      stem: {
        sl: "Žična zanka leži v velikem, povsem enakomernem magnetnem polju, ki je pravokotno na zanko. V katerem primeru bo galvanometer zaznal tok?",
        en: "A wire loop lies in a large, perfectly uniform magnetic field perpendicular to the loop. In which case will the galvanometer detect a current?"
      },
      options: [
        {
          id: "a",
          text: { sl: "Zanko premikaš naravnost vstran, ves čas znotraj enakomernega polja.", en: "You slide the loop sideways, staying entirely inside the uniform field." },
          correct: false,
          feedback: { sl: "Skozi zanko gre ves čas enako število silnic – ni spremembe.", en: "The same number of lines passes through the loop all the time – no change." }
        },
        {
          id: "b",
          text: { sl: "Zanka miruje, polje pa ostaja stalno močno.", en: "The loop is at rest and the field stays constant." },
          correct: false,
          feedback: { sl: "To je kot stalni tok v Faradayevem obroču.", en: "This is like the steady current in Faraday's ring." }
        },
        {
          id: "c",
          text: { sl: "Zanko zavrtiš okoli osi, ki leži v njeni ravnini.", en: "You rotate the loop about an axis lying in its own plane." },
          correct: true,
          feedback: {
            sl: "Točno. Ko se zanka obrača, se spreminja število silnic skozi njo – to je jedro indukcije in princip generatorja.",
            en: "Correct. As the loop turns, the number of lines through it changes – this is the core of induction and the principle of the generator."
          }
        },
        {
          id: "d",
          text: { sl: "Zanko narediš iz debelejše žice.", en: "You make the loop from thicker wire." },
          correct: false,
          feedback: { sl: "Debelina vpliva na upor, ne na nastanek napetosti.", en: "Thickness affects resistance, not whether a voltage arises." }
        }
      ],
      mapping: {
        sl: "Vklop/izklop v obroču ↔ vrtenje zanke v polju: v obeh primerih se spreminja pretok skozi zanko; premik brez spremembe pretoka (primer a) ustreza stalnemu toku.",
        en: "Switching on/off in the ring ↔ rotating the loop in the field: in both cases the flux through the loop changes; motion without flux change (option a) corresponds to the steady current."
      },
      pass_rule: "single_correct"
    },
    sources: [
      { label: "M. Faraday, Experimental Researches in Electricity, Phil. Trans. R. Soc. 122 (1832)", url: "https://doi.org/10.1098/rstl.1832.0006" },
      { label: "Royal Institution — Michael Faraday's ring-coil apparatus (1831)", url: "https://www.rigb.org/explore-science/explore/collection/michael-faradays-ring-coil-apparatus" },
      { label: "G. Giuliani, Electromagnetic induction: physics & historical breakthroughs (arXiv:2102.11036)", url: "https://arxiv.org/abs/2102.11036" }
    ],
    r4_baseline: {
      label: { sl: "Tipičen prvi odgovor", en: "Typical first answer" },
      answer: {
        sl: "Postavi zelo močan magnet poleg tuljave in počakaj, da steče tok.",
        en: "Place a very strong magnet next to the coil and wait for current to flow."
      },
      gap: {
        sl: "Manjka uvid, da je odločilna sprememba, ne velikost magnetizma, in pot do neprekinjenega toka z vrtenjem.",
        en: "Missing the insight that change, not the strength of magnetism, is decisive, and the route to continuous current by rotation."
      }
    }
  },
  {
    id: "navierstokes1845",
    domain: "physics",
    year: 1845,
    inventor: { sl: "Navier, Saint-Venant in Stokes", en: "Navier, Saint-Venant and Stokes" },
    title: { sl: "Tekočina, ki se lepi", en: "The Fluid That Sticks" },
    subtitle: {
      sl: "Viskoznost, notranje strižno trenje in d'Alembertov paradoks",
      en: "Viscosity, internal shear friction and d'Alembert's paradox"
    },
    place: { sl: "Pariz & Cambridge", en: "Paris & Cambridge" },
    img: "assets/img/navierstokes1845/01-popolna-tekocina.svg",
    img_caption: {
      sl: "Popolna tekočina po Eulerju okoli valja: tlak spredaj in zadaj je enak, zato je skupni upor nič. A vsak čolnar ve, da voda upira.",
      en: "Euler's perfect fluid around a cylinder: the pressure in front and behind is equal, so the total drag is zero. Yet every boatman knows water resists."
    },
    img_reveal: "assets/img/navierstokes1845/05-profil-cev.svg",
    img_reveal_caption: {
      sl: "Parabolični hitrostni profil v cevi: ob steni tekočina miruje, v sredini je najhitrejša. Plasti drsijo druga ob drugi in se zavirajo.",
      en: "The parabolic velocity profile in a pipe: at the wall the fluid is at rest, at the centre it is fastest. Layers slide past one another and slow each other down."
    },
    microlab: "viscous_shear",
    era_inventory: {
      sl: [
        "Eulerjeve enačbe za popolno tekočino (1757)",
        "d'Alembertov paradoks (1752): popolna tekočina ne upira telesu",
        "Newtonova domneva v Principii (1687): upor med plastmi je sorazmeren razliki hitrosti",
        "Cauchyjeva teorija napetosti v trdninah (1822–1828)",
        "Navierov molekularni model tekočin (1822)",
        "Coulombovi poskusi z nihajočimi diski v tekočinah (1801)",
        "Hagnove in Poiseuillove meritve pretoka skozi ozke cevi (1839–1846)",
        "dušenje nihal v zraku in vodi",
        "diferencialni in integralski račun, parcialne diferencialne enačbe",
        "Fourierjeva teorija prevajanja toplote (1822)"
      ],
      en: [
        "Euler's equations for a perfect fluid (1757)",
        "d'Alembert's paradox (1752): a perfect fluid exerts no drag on a body",
        "Newton's hypothesis in the Principia (1687): resistance between layers is proportional to velocity difference",
        "Cauchy's theory of stress in solids (1822–1828)",
        "Navier's molecular model of fluids (1822)",
        "Coulomb's oscillating-disc experiments in fluids (1801)",
        "Hagen's and Poiseuille's measurements of flow through narrow tubes (1839–1846)",
        "damping of pendulums in air and water",
        "differential and integral calculus, partial differential equations",
        "Fourier's theory of heat conduction (1822)"
      ]
    },
    contrasting_cases: [
      {
        id: "cc1",
        a: {
          sl: "Eulerjeva teorija: tok okoli valja je spredaj in zadaj simetričen, upor je nič.",
          en: "Euler's theory: flow around a cylinder is symmetric front and back, drag is zero."
        },
        b: {
          sl: "Resnični valj v reki: za njim nastane vrtinčasta sled, valj čuti silo toka.",
          en: "A real cylinder in a river: a swirling wake forms behind it, the cylinder feels the force of the current."
        },
        question: {
          sl: "Katere lastnosti resnične tekočine Eulerjeve enačbe sploh ne vsebujejo?",
          en: "Which property of a real fluid is entirely absent from Euler's equations?"
        },
        insight: {
          sl: "Popolna tekočina nima notranjega trenja – plasti lahko drsijo druga ob drugi brez kakršnekoli sile.",
          en: "A perfect fluid has no internal friction – layers can slide past each other with no force at all."
        }
      },
      {
        id: "cc2",
        a: {
          sl: "Žlica v vodi: ko jo vzameš ven, se voda še dolgo vrti.",
          en: "A spoon in water: when you take it out, the water keeps swirling for a long time."
        },
        b: {
          sl: "Žlica v medu: med se ustavi skoraj takoj in potegne s seboj sosednje plasti.",
          en: "A spoon in honey: the honey stops almost immediately and drags neighbouring layers along."
        },
        question: {
          sl: "Kaj ustavi med? Kje deluje ta sila – na steni posode ali med plastmi medu?",
          en: "What stops the honey? Where does this force act – at the wall of the jar or between layers of honey?"
        },
        insight: {
          sl: "Sila deluje med sosednjimi plastmi, ki imajo različno hitrost: strižna napetost.",
          en: "The force acts between neighbouring layers moving at different speeds: shear stress."
        }
      },
      {
        id: "cc3",
        a: {
          sl: "Med dvema ploščama je tanka plast olja. Obe plošči mirujeta.",
          en: "A thin layer of oil lies between two plates. Both plates are at rest."
        },
        b: {
          sl: "Zgornjo ploščo potegneš s stalno hitrostjo; za to potrebuješ stalno silo, olje pa se razporedi v plasti z različnimi hitrostmi.",
          en: "You pull the upper plate at constant speed; this takes a constant force, and the oil arranges itself into layers of different speeds."
        },
        question: {
          sl: "Kakšno hitrost ima olje tik ob vsaki plošči? Kako se hitrost spreminja vmes?",
          en: "What speed does the oil have right next to each plate? How does the speed vary in between?"
        },
        insight: {
          sl: "Olje se oprime plošč (pogoj oprijema), vmes se hitrost spreminja zvezno – sila je sorazmerna strmini spremembe hitrosti.",
          en: "The oil sticks to the plates (no-slip condition); in between the speed varies smoothly – the force is proportional to the steepness of the velocity change."
        }
      },
      {
        id: "cc4",
        a: {
          sl: "Domneva čepnega toka: vsa voda v cevi teče enako hitro, pretok je sorazmeren ploščini preseka (r²).",
          en: "Plug-flow assumption: all the water in a pipe flows at the same speed, the flow rate is proportional to the cross-section area (r²)."
        },
        b: {
          sl: "Meritve Hagna in Poiseuilla: pretok je sorazmeren četrti potenci polmera (r⁴).",
          en: "Hagen's and Poiseuille's measurements: the flow rate is proportional to the fourth power of the radius (r⁴)."
        },
        question: {
          sl: "Kakšen hitrostni profil bi dal odvisnost r⁴?",
          en: "What velocity profile would give an r⁴ dependence?"
        },
        insight: {
          sl: "Parabolični profil z mirovanjem ob steni in največjo hitrostjo v sredini.",
          en: "A parabolic profile with rest at the wall and maximum speed at the centre."
        }
      }
    ],
    levels: {
      os: {
        label: { sl: "OŠ (10–14 let)", en: "Primary/Lower secondary (10–14)" },
        scene: {
          sl: "Pariz in Cambridge, 1821–1845. Eulerjeve enačbe lepo opisujejo »popolno vodo« brez trenja — a po njih bi se čoln po mirnem jezeru moral premikati brez kakršnegakoli upora. Ob Seni vidiš čoln, ki se takoj ustavi, ko ga konj neha vleči.",
          en: "Paris and Cambridge, 1821–1845. Euler's equations describe a 'perfect water' with zero friction — yet they predict a boat should glide through still water with zero drag. Beside the Seine you watch a barge slow down and stop the instant the tow-horse halts."
        },
        prompt: {
          sl: "Matematiki so izračunali, da voda ne bi smela zavirati ladje. A ladje se vendar ustavijo, ko jih nehaš veslati. Kaj je narobe z njihovo »popolno vodo«? Zakaj med teče drugače kot voda?",
          en: "Mathematicians calculated that water should not slow a ship down. Yet ships do stop when you stop rowing. What is wrong with their 'perfect water'? Why does honey flow differently from water?"
        },
        math_note: {
          sl: "V spodnjem cevovodu premakni drsnik viskoznosti iz 0 navzgor in opazuj, kaj se zgodi s hitrostjo ob steni in v sredini cevi.",
          en: "In the pipe lab below, raise viscosity from 0 and watch what happens to the speed at the wall versus the centre."
        },
        goal: {
          sl: "Spoznati, da se plasti tekočine med seboj drgnejo in da se tekočina ob steni oprime.",
          en: "Realise that layers of fluid rub against each other and that fluid sticks to the wall."
        },
        success: {
          sl: [
            "opiše tekočino kot kup tankih plasti",
            "pove, da hitrejša plast vleče počasnejšo in obratno",
            "opazi, da tekočina ob steni miruje"
          ],
          en: [
            "describes the fluid as a stack of thin layers",
            "says a faster layer drags a slower one and vice versa",
            "notices that fluid at the wall is at rest"
          ]
        }
      },
      ss: {
        label: { sl: "SŠ/Gimnazija (15–18 let)", en: "Upper secondary (15–18)" },
        scene: {
          sl: "Pariz & Cambridge, 1822–1845. D'Alembertov paradoks (1752) ostaja nerešen že skoraj stoletje, Hagen in Poiseuille (1839–1846) pa v ozkih ceveh izmerita, da pretok raste kar s četrto potenco polmera (r⁴), ne s presekom (r²).",
          en: "Paris & Cambridge, 1822–1845. D'Alembert's paradox (1752) has stood unsolved for nearly a century, while Hagen and Poiseuille (1839–1846) measure in narrow tubes that flow rate scales with the fourth power of radius (r⁴), not cross-section (r²)."
        },
        prompt: {
          sl: "Formuliraj zakon za silo med dvema sosednjima plastema tekočine. Z njim pojasni, kakšen je hitrostni profil v cevi in zakaj pretok raste z r⁴.",
          en: "Formulate a law for the force between two neighbouring layers of fluid. Use it to explain the velocity profile in a pipe and why the flow rate grows as r⁴."
        },
        math_note: {
          sl: "Preveri v laboratoriju: če podvojiš polmer cevi R pri istem tlačnem padcu Δp/L, za kolikokrat naraste pretok Q?",
          en: "Test in the lab: if you double pipe radius R at fixed pressure drop Δp/L, by what factor does flow rate Q increase?"
        },
        goal: {
          sl: "Priti do τ = μ·du/dy, uvesti robni pogoj ob steni in izpeljati odvisnost pretoka od r⁴ iz ravnovesja sil.",
          en: "Arrive at τ = μ·du/dy, introduce the wall boundary condition, and derive the r⁴ flow-rate law from a force balance."
        },
        success: {
          sl: [
            "zapiše strižno napetost kot sorazmerno gradientu hitrosti",
            "uporabi robni pogoj u = 0 ob steni",
            "dobi profil hitrosti in Q ∝ r⁴·Δp/(μ·L)",
            "pojasni, zakaj viskoznost razreši d'Alembertov paradoks"
          ],
          en: [
            "writes shear stress as proportional to the velocity gradient",
            "uses the boundary condition u = 0 at the wall",
            "obtains the velocity profile and Q ∝ r⁴·Δp/(μ·L)",
            "explains why viscosity resolves d'Alembert's paradox"
          ]
        }
      },
      uni: {
        label: { sl: "Fakulteta/Raziskovalec (18+)", en: "University/Researcher (18+)" },
        scene: {
          sl: "Cambridge, april 1845. Navier (1822) in Poisson (1829) sta iz različnih molekularnih hipotez dobila različni števili konstant. Imaš Cauchyjevo kontinuitetno teorijo napetosti (1822–1828) in meritve dušenja nihal ter toka v ceveh.",
          en: "Cambridge, April 1845. Navier (1822) and Poisson (1829) derived different numbers of constants from competing molecular hypotheses. You have Cauchy's continuum stress theory (1822–1828) along with pendulum-damping and tube-flow measurements."
        },
        prompt: {
          sl: "Izhajaj iz Cauchyjeve gibalne enačbe ρ·Du/Dt = ∇·σ + f. Postavi najsplošnejšo linearno, izotropno zvezo med napetostnim tenzorjem in tenzorjem hitrosti deformacije, ne da bi se zanašal na molekularno hipotezo. Razpravljaj o robnem pogoju (oprijem ali zdrs) in o tem, zakaj limita μ → 0 ne vrne Eulerjeve rešitve.",
          en: "Start from Cauchy's equation of motion ρ·Du/Dt = ∇·σ + f. Postulate the most general linear, isotropic relation between the stress tensor and the rate-of-strain tensor without relying on a molecular hypothesis. Discuss the boundary condition (no-slip versus slip) and why the limit μ → 0 does not return Euler's solution."
        },
        math_note: {
          sl: "Primerjaj v laboratoriju pogoj oprijema u(R)=0 z delnim Navierovim zdrsom ter spremljaj brezdimenzijsko razmerje vztrajnosti in viskoznosti.",
          en: "Compare no-slip u(R)=0 vs Navier partial slip in the lab, and watch the dimensionless inertia-to-viscous ratio."
        },
        goal: {
          sl: "Izpeljati kontinuitetno enačbo viskoznega toka iz izotropije in linearnosti ter prepoznati singularno naravo limite μ → 0.",
          en: "Derive the continuum viscous flow equation from linearity and isotropy and recognise the singular nature of the μ → 0 limit."
        },
        success: {
          sl: [
            "loči vrtenje kot togega telesa od deformacije (simetrični del gradienta hitrosti)",
            "uporabi izotropijo za zmanjšanje koeficientov na dva",
            "pojasni, da viskozni člen zviša red enačbe in zahteva dodaten robni pogoj",
            "argumentira, da tudi zelo majhna viskoznost spremeni tok ob steni"
          ],
          en: [
            "separates rigid rotation from deformation (symmetric part of the velocity gradient)",
            "uses isotropy to reduce the coefficients to two",
            "explains that the viscous term raises the order of the equation and requires an additional boundary condition",
            "argues that even very small viscosity changes the flow near the wall"
          ]
        }
      }
    },
    milestones: [
      {
        id: "m1",
        label: { sl: "Diagnoza paradoksa", en: "Diagnosing the paradox" },
        keywords: {
          sl: ["popolna tekočina", "ni trenja", "brez viskoznosti", "simetrično", "d'alembert"],
          en: ["perfect fluid", "no friction", "inviscid", "without viscosity", "symmetric", "d'alembert"]
        }
      },
      {
        id: "m2",
        label: { sl: "Notranje strižno trenje", en: "Internal shear friction" },
        keywords: {
          sl: ["plasti", "razlika hitrosti", "strig", "viskoznost", "notranje trenje", "gradient"],
          en: ["layers", "velocity difference", "shear", "viscosity", "internal friction", "gradient"]
        }
      },
      {
        id: "m3",
        label: { sl: "Pogoj oprijema ob steni", en: "No-slip condition at the wall" },
        keywords: {
          sl: ["oprijem", "lepi", "miruje ob steni", "hitrost nič ob steni", "robni pogoj"],
          en: ["no-slip", "sticks", "at rest at the wall", "zero velocity at the wall", "boundary condition"]
        }
      },
      {
        id: "m4",
        label: { sl: "Parabolični profil in r⁴", en: "Parabolic profile and r⁴" },
        keywords: {
          sl: ["parabola", "parabolični", "četrta potenca", "r na četrto", "poiseuille", "sredina najhitrejša"],
          en: ["parabola", "parabolic", "fourth power", "r to the fourth", "poiseuille", "fastest in the centre"]
        }
      }
    ],
    hints: [
      {
        tier: 1,
        label: { sl: "Pogled", en: "Look" },
        text: {
          sl: "Pomisli na kup kart, ki ga potisneš po vrhu. Kaj se zgodi s kartami v sredini?",
          en: "Think of a deck of cards pushed along the top. What happens to the cards in the middle?"
        }
      },
      {
        tier: 2,
        label: { sl: "Smer", en: "Direction" },
        text: {
          sl: "Če se dve sosednji plasti gibljeta z enako hitrostjo, ali se drgneta? Kaj pa, če ima ena večjo hitrost? In kakšno hitrost ima tekočina, ki se dotika stene?",
          en: "If two neighbouring layers move at the same speed, do they rub? What if one is faster? And what speed does the fluid touching the wall have?"
        }
      },
      {
        tier: 3,
        label: { sl: "Skoraj rešitev", en: "Almost there" },
        text: {
          sl: "Naj bo sila na enoto ploskve med plastema sorazmerna razliki hitrosti na enoto razdalje. Dodaj to silo v Eulerjevo enačbo in zahtevaj, da je hitrost ob steni enaka hitrosti stene.",
          en: "Let the force per unit area between layers be proportional to the velocity difference per unit distance. Add this force to Euler's equation and require the fluid velocity at the wall to equal the wall's velocity."
        }
      }
    ],
    spoiler_roots: {
      sl: ["navier-stokes", "navier stokes", "navierjeve-stokesove", "stokesova hipoteza", "hagen-poiseuille", "hagen-poiseuillov"],
      en: ["navier-stokes", "navier stokes", "stokes hypothesis", "hagen-poiseuille"]
    },
    anachronisms: [
      {
        term: { sl: "Reynoldsovo število", en: "Reynolds number" },
        why: { sl: "Reynolds je svoje poskuse objavil leta 1883.", en: "Reynolds published his experiments in 1883." }
      },
      {
        term: { sl: "Prandtlova mejna plast", en: "Prandtl's boundary layer" },
        why: { sl: "Predstavljena leta 1904.", en: "Presented in 1904." }
      },
      {
        term: { sl: "računalniška dinamika tekočin (CFD)", en: "computational fluid dynamics (CFD)" },
        why: { sl: "Računalnikov še ni.", en: "There are no computers yet." }
      },
      {
        term: { sl: "laserska anemometrija, PIV", en: "laser anemometry, PIV" },
        why: { sl: "Laserji so iz leta 1960.", en: "Lasers date from 1960." }
      },
      {
        term: { sl: "turbulentni modeli (k-ε, LES)", en: "turbulence models (k-ε, LES)" },
        why: { sl: "Razviti v 20. stoletju.", en: "Developed in the 20th century." }
      },
      {
        term: { sl: "simulacije molekularne dinamike", en: "molecular dynamics simulations" },
        why: { sl: "Zahtevajo računalnike; tudi atomska teorija še ni sprejeta.", en: "They require computers; atomic theory is not yet accepted either." }
      }
    ],
    alternatives_ok: [
      {
        id: "alt_molecular",
        card: "B",
        historical: true,
        title: { sl: "Molekularna izpeljava (Navier 1822, Poisson 1829)", en: "Molecular derivation (Navier 1822, Poisson 1829)" },
        text: {
          sl: "Tekočino obravnavaš kot množico delcev s silami, ki so odvisne od njihovih relativnih hitrosti, in povprečiš.",
          en: "You treat the fluid as a collection of particles with forces depending on their relative velocities, and average."
        },
        valid_because: {
          sl: "Vodi do enake oblike enačbe; Stokes in Saint-Venant sta pozneje pokazala, da molekularna hipoteza ni nujna.",
          en: "It leads to the same form of the equation; Stokes and Saint-Venant later showed that the molecular hypothesis is not necessary."
        }
      },
      {
        id: "alt_slip",
        card: "B",
        historical: true,
        title: { sl: "Navierov pogoj zdrsa", en: "Navier's slip condition" },
        text: {
          sl: "Namesto popolnega oprijema dovoliš majhen zdrs ob steni, sorazmeren strižni napetosti (dolžina zdrsa).",
          en: "Instead of perfect no-slip you allow a small slip at the wall, proportional to the shear stress (slip length)."
        },
        valid_because: {
          sl: "Fizikalno smiselna posplošitev; za običajne tekočine je dolžina zdrsa zanemarljiva, v mikrokanalih in redkih plinih pa ni.",
          en: "A physically sensible generalisation; for ordinary liquids the slip length is negligible, but not in microchannels and rarefied gases."
        }
      },
      {
        id: "alt_heat_analogy",
        card: "B",
        historical: false,
        title: { sl: "Analogija s Fourierjevim prevajanjem toplote", en: "Analogy with Fourier heat conduction" },
        text: {
          sl: "Gibalno količino obravnavaš kot nekaj, kar difundira iz hitrejših v počasnejše plasti, tako kot toplota iz toplejših v hladnejše.",
          en: "You treat momentum as something that diffuses from faster to slower layers, just as heat diffuses from hotter to colder."
        },
        valid_because: {
          sl: "Viskozni člen μ∇²u ima natanko obliko difuzijskega člena; kinematična viskoznost ν = μ/ρ je difuzivnost gibalne količine.",
          en: "The viscous term μ∇²u has exactly the form of a diffusion term; kinematic viscosity ν = μ/ρ is the diffusivity of momentum."
        }
      }
    ],
    reveal: {
      sl: "D'Alembert je leta 1752 pokazal, da popolna tekočina telesu ne upira – kar je v očitnem nasprotju z izkušnjo. Navier je leta 1822 iz molekularnega modela dodal člen notranjega trenja, Saint-Venant ga je leta 1843 izpeljal brez molekul, Stokes pa je leta 1845 v Cambridgeu enačbe dokončno utemeljil iz linearne, izotropne zveze med napetostjo in hitrostjo deformacije. Ključ: sila med sosednjima plastema je sorazmerna razliki njunih hitrosti, ob steni pa tekočina miruje. To pojasni parabolični profil v cevi in Hagen-Poiseuillov zakon Q ∝ r⁴. Ker viskoznost zviša red enačbe in zahteva pogoj oprijema, tudi zelo majhna viskoznost ob telesu povzroči strižni upor in odcepitev toka – paradoks izgine. Popolna razlaga (mejna plast) je prišla s Prandtlom leta 1904.",
      en: "In 1752 d'Alembert showed that a perfect fluid exerts no drag on a body – in obvious contradiction with experience. In 1822 Navier added an internal-friction term from a molecular model, Saint-Venant derived it without molecules in 1843, and in 1845 at Cambridge Stokes put the equations on a firm footing from a linear, isotropic relation between stress and rate of strain. Key: the force between neighbouring layers is proportional to their velocity difference, and at the wall the fluid is at rest. This explains the parabolic profile in a pipe and the Hagen–Poiseuille law Q ∝ r⁴. Because viscosity raises the order of the equation and requires the no-slip condition, even a very small viscosity causes shear drag and flow separation near a body – the paradox disappears. The full explanation (the boundary layer) came with Prandtl in 1904."
    },
    transfer_check: {
      id: "z6_navierstokes1845",
      mode: "isomorphic_mcq",
      ai_required: false,
      stem: {
        sl: "Dolga kovinska palica ima en konec v ledeni vodi, drugi v vreli vodi. V stacionarnem stanju je temperatura vzdolž palice linearna. Kateri tok tekočine je s tem matematično enakovreden?",
        en: "A long metal rod has one end in ice water and the other in boiling water. In steady state the temperature along the rod is linear. Which fluid flow is mathematically equivalent to this?"
      },
      options: [
        {
          id: "a",
          text: { sl: "Popolna tekočina, ki obteka valj.", en: "A perfect fluid flowing around a cylinder." },
          correct: false,
          feedback: { sl: "Tu ni difuzije – popolna tekočina nima viskoznosti.", en: "There is no diffusion here – a perfect fluid has no viscosity." }
        },
        {
          id: "b",
          text: {
            sl: "Plast olja med mirujočo spodnjo in enakomerno gibljivo zgornjo ploščo.",
            en: "A layer of oil between a stationary lower plate and a uniformly moving upper plate."
          },
          correct: true,
          feedback: {
            sl: "Točno. Hitrost se med ploščama spreminja linearno, tako kot temperatura v palici: gibalna količina difundira kot toplota, robna pogoja pa sta pogoja oprijema.",
            en: "Correct. The velocity varies linearly between the plates, just like the temperature in the rod: momentum diffuses like heat, and the boundary conditions are no-slip conditions."
          }
        },
        {
          id: "c",
          text: { sl: "Slap, ki prosto pada.", en: "A freely falling waterfall." },
          correct: false,
          feedback: { sl: "Pri prostem padu prevladuje teža, ne difuzija gibalne količine.", en: "In free fall gravity dominates, not diffusion of momentum." }
        },
        {
          id: "d",
          text: { sl: "Voda v cevi, ki teče z enako hitrostjo po celem preseku.", en: "Water in a pipe flowing at the same speed across the whole section." },
          correct: false,
          feedback: { sl: "Čepni tok krši pogoj oprijema in nima gradienta.", en: "Plug flow violates the no-slip condition and has no gradient." }
        }
      ],
      mapping: {
        sl: "Temperatura T ↔ hitrost u; toplotna prevodnost ↔ viskoznost μ; toplotni tok q = −k·dT/dx ↔ strižna napetost τ = μ·du/dy; fiksni temperaturi na koncih ↔ pogoja oprijema ob ploščah.",
        en: "Temperature T ↔ velocity u; thermal conductivity ↔ viscosity μ; heat flux q = −k·dT/dx ↔ shear stress τ = μ·du/dy; fixed end temperatures ↔ no-slip conditions at the plates."
      },
      pass_rule: "single_correct"
    },
    sources: [
      { label: "C.-L. Navier, Mémoire sur les lois du mouvement des fluides (1822/1827)", url: "https://fr.wikisource.org/wiki/Page:M%C3%A9moires_de_l%E2%80%99Acad%C3%A9mie_des_sciences,_Tome_6.djvu/577" },
      { label: "G. G. Stokes, On the Theories of the Internal Friction of Fluids in Motion (1845/1847)", url: "https://archive.org/details/transactionsofca08camb" },
      { label: "L. Prandtl, Der Luftwiderstand von Kugeln (1914), NASA NTRS 19930094763", url: "https://ntrs.nasa.gov/citations/19930094763" }
    ],
    r4_baseline: {
      label: { sl: "Tipičen prvi odgovor", en: "Typical first answer" },
      answer: {
        sl: "Voda ima trenje s površino ladje, zato jo zavira.",
        en: "Water has friction with the ship's surface, so it slows it down."
      },
      gap: {
        sl: "Manjka notranje trenje med plastmi tekočine, zakon sorazmernosti z gradientom hitrosti in pogoj oprijema kot robni pogoj enačbe.",
        en: "Missing internal friction between fluid layers, the law of proportionality to the velocity gradient, and the no-slip condition as the equation's boundary condition."
      }
    }
  },
  {
    id: "tesla1888",
    domain: "physics",
    year: 1888,
    inventor: { sl: "Nikola Tesla", en: "Nikola Tesla" },
    title: { sl: "Polje, ki se vrti samo", en: "A Field That Turns by Itself" },
    subtitle: {
      sl: "Motor brez iskrenja ščetk in komutatorja",
      en: "A motor without sparking brushes and commutator"
    },
    place: { sl: "Gradec, Budimpešta, New York", en: "Graz, Budapest, New York" },
    img: "assets/img/tesla1888/a1-komutator.svg",
    img_caption: {
      sl: "Grammov dinamo v Gradcu (1878): komutator in ščetke vsak polobrat obrneta tok – in iskrita, se obrabljata in pregrevata. Profesor pravi, da brez komutatorja motor ne more delovati.",
      en: "A Gramme dynamo in Graz (1878): the commutator and brushes reverse the current every half turn – and they spark, wear and overheat. The professor says a motor cannot work without a commutator."
    },
    img_reveal: "assets/img/tesla1888/a4-fazni-zamik.svg",
    img_reveal_caption: {
      sl: "Dva izmenična tokova, zamaknjena za četrt periode, v dveh pravokotnih tuljavah: skupno magnetno polje se enakomerno vrti in vleče rotor za seboj.",
      en: "Two alternating currents, shifted by a quarter period, in two perpendicular coils: the combined magnetic field rotates uniformly and drags the rotor along."
    },
    microlab: "rotating_field",
    era_inventory: {
      sl: [
        "Grammov dinamo in enosmerni motorji s komutatorjem",
        "generatorji izmeničnega toka z drsnimi obroči",
        "transformatorji (Gaulard in Gibbs, ZBD 1885)",
        "bakrena žica, lamelirano železo, laki in izolacija",
        "Aragov disk: vrteči se magnet vleče bakreni disk (1824)",
        "Faradayev zakon indukcije in Lenzovo pravilo",
        "Baileyjev poskus (1879) s preklapljanjem elektromagnetov",
        "ampermetri, voltmetri, galvanometri",
        "parni stroji za pogon generatorjev",
        "trigonometrija in sinusna nihanja"
      ],
      en: [
        "the Gramme dynamo and DC motors with commutators",
        "alternating-current generators with slip rings",
        "transformers (Gaulard and Gibbs, ZBD 1885)",
        "copper wire, laminated iron, varnishes and insulation",
        "Arago's disc: a rotating magnet drags a copper disc (1824)",
        "Faraday's law of induction and Lenz's law",
        "Baily's experiment (1879) with switched electromagnets",
        "ammeters, voltmeters, galvanometers",
        "steam engines to drive generators",
        "trigonometry and sinusoidal oscillations"
      ]
    },
    contrasting_cases: [
      {
        id: "cc1",
        a: {
          sl: "Enosmerni motor: polje statorja miruje, komutator mehansko obrača tok v rotorju – iskrice.",
          en: "DC motor: the stator field is stationary, the commutator mechanically reverses the rotor current – sparks."
        },
        b: {
          sl: "Generator izmeničnega toka: tok se obrača sam od sebe, brez komutatorja.",
          en: "AC generator: the current reverses by itself, without a commutator."
        },
        question: {
          sl: "Če izmenični tok že sam spreminja smer, ali komutator sploh še potrebuješ? Kje bi moralo biti gibanje?",
          en: "If alternating current already reverses itself, do you still need the commutator? Where should the motion be?"
        },
        insight: {
          sl: "Namesto da mehansko obračaš tok v rotorju, lahko pustiš, da se v statorju premika samo polje.",
          en: "Instead of mechanically reversing the current in the rotor, you can let the field itself move in the stator."
        }
      },
      {
        id: "cc2",
        a: {
          sl: "Ena tuljava z izmeničnim tokom: polje utripa naprej in nazaj po isti črti. Igla kompasa v sredini drhti, a se ne zavrti.",
          en: "One coil with alternating current: the field pulses back and forth along a single line. A compass needle in the middle shudders without spinning."
        },
        b: {
          sl: "Aragov poskus (1824): ko z roko vrtiš magnet nad bakrenim diskom, mu disk brez dotika neprekinjeno sledi.",
          en: "Arago's experiment (1824): when you spin a magnet by hand above a copper disc, the disc follows it continuously with no contact."
        },
        question: {
          sl: "Zakaj ena izmenična tuljava ne daje smeri vrtenja, in kako bi mirujoče tuljave posnemale vrteči se magnet?",
          en: "Why does a single AC coil have no preferred spin direction, and how could stationary coils mimic a spinning magnet?"
        },
        insight: {
          sl: "Potrebuješ več smeri v prostoru in usklajen časovni potek med njimi.",
          en: "You need multiple spatial directions combined with coordinated timing."
        }
      },
      {
        id: "cc3",
        a: {
          sl: "Magnet nad bakrenim diskom miruje: disk miruje.",
          en: "A magnet above a copper disc is stationary: the disc stays still."
        },
        b: {
          sl: "Magnet nad diskom vrtiš z roko: disk mu sledi, a vedno malo počasneje.",
          en: "You turn the magnet above the disc by hand: the disc follows it, but always a little slower."
        },
        question: {
          sl: "Zakaj disk ne doseže hitrosti magneta? Ali lahko vrteči se magnet nadomestiš z nečim, kar se ne giblje mehansko?",
          en: "Why does the disc never reach the magnet's speed? Can you replace the spinning magnet with something that does not move mechanically?"
        },
        insight: {
          sl: "Brez relativnega gibanja ni induciranih tokov v bakru.",
          en: "Without relative motion no currents are induced in the copper."
        }
      },
      {
        id: "cc4",
        a: {
          sl: "Bailyjev poskus (1879): elektromagnete v krogu zaporedno preklapljaš z ročnim stikalom — disk se obrne, a stikalo spet iskri.",
          en: "Baily's experiment (1879): electromagnets in a circle are switched in turn with a hand switch — the disc turns, but the switch sparks again."
        },
        b: {
          sl: "Generator izmeničnega toka daje tok, ki zvezno narašča, pade na nič in obrne smer brez kakršnegakoli preklopnika.",
          en: "An AC generator outputs current that smoothly rises, crosses zero and reverses without any mechanical switch."
        },
        question: {
          sl: "Kako bi zvezno spreminjanje izmeničnega toka nadomestilo mehansko preklapljanje med tuljavami?",
          en: "How could smoothly varying alternating currents replace mechanical switching between coils?"
        },
        insight: {
          sl: "Gladko časovno zamaknjeno napajanje več mirujočih tuljav odpravi stikala in ščetke.",
          en: "Smoothly time-shifted currents in stationary coils eliminate switches and brushes."
        }
      }
    ],
    levels: {
      os: {
        label: { sl: "OŠ (10–14 let)", en: "Primary/Lower secondary (10–14)" },
        scene: {
          sl: "Gradec in Budimpešta, 1878–1882. Na predavanju profesor zažene Grammeov električni motor: ščetke ob vrtečem se komutatorju se močno iskrijo, obrabljajo in grejejo. Profesor vztraja, da brez komutatorja motor ne more delovati.",
          en: "Graz and Budapest, 1878–1882. In lecture the professor runs a Gramme electric motor: the brushes rubbing against the commutator shower sparks, wear down and overheat. The professor insists no motor can work without a commutator."
        },
        prompt: {
          sl: "Elektromotorji imajo ščetke, ki drsijo po vrtečem se delu in iskrijo. Imaš izmenični tok, žico in železo. Kako bi naredil motor, ki se vrti, a nima ničesar, kar bi drsalo in iskrilo?",
          en: "Electric motors have brushes that slide on the rotating part and spark. You have alternating current, wire and iron. How would you make a motor that turns but has nothing that slides and sparks?"
        },
        math_note: {
          sl: "V spodnjem laboratoriju primerjaj φ = 0° in φ = 90° ter opazuj, kdaj se bakreni rotor sploh začne vrteti.",
          en: "In the lab below, compare φ = 0° and φ = 90° and watch when the copper rotor starts spinning on its own."
        },
        goal: {
          sl: "Ugotoviti, da lahko več elektromagnetov, ki dosegajo vrhove po vrsti, premika magnetni vpliv brez gibljivih stikov.",
          en: "Discover that several electromagnets peaking in turn can move magnetic pull without moving contacts."
        },
        success: {
          sl: [
            "opiše magnete, razporejene v krogu, ki se prižigajo drug za drugim",
            "pove, da rotor sledi magnetu, ki se »premika«",
            "poveže idejo s prižiganjem lučk v vrsti"
          ],
          en: [
            "describes magnets arranged in a circle switching on one after another",
            "says the rotor follows the 'moving' magnet",
            "connects the idea with lights switching on in a row"
          ]
        }
      },
      ss: {
        label: { sl: "SŠ/Gimnazija (15–18 let)", en: "Upper secondary (15–18)" },
        scene: {
          sl: "Budimpešta → Strasbourg → New York, 1882–1888. Enosmerni motorji se iskrijo na komutatorju, ena sama tuljava z izmeničnim tokom pa le brni in nima zagonskega navora. Poznaš Faradayev zakon indukcije, Aragov disk in trigonometrijo sinusov.",
          en: "Budapest → Strasbourg → New York, 1882–1888. DC motors spark at the commutator, while a single AC coil merely hums with zero starting torque. You know Faraday's law, Arago's disc and basic trigonometry."
        },
        prompt: {
          sl: "Dva izmenična tokova I₁ = I₀·cos(ωt) in I₂ = I₀·cos(ωt − φ) tečeta v dveh pravokotnih tuljavah. Pri katerem zamiku φ skupno polje ohranja stalno jakost in se enakomerno vrti — in kako požene bakreni rotor brez kontaktov?",
          en: "Two alternating currents I₁ = I₀·cos(ωt) and I₂ = I₀·cos(ωt − φ) flow in two perpendicular coils. For which shift φ does the combined field keep constant magnitude and turn uniformly — and how does it drive a contactless copper rotor?"
        },
        math_note: {
          sl: "Izmeri v laboratoriju razmerje |B|_min / |B|_max za φ = 0°, 45° in 90° ter preizkusi, kaj se zgodi ob zamenjavi priključkov obeh faz.",
          en: "Measure |B|_min / |B|_max in the lab for φ = 0°, 45° and 90°, and test what happens when you swap the two phases."
        },
        goal: {
          sl: "Pokazati krožno vrtenje vektorja B(t) in pojasniti, zakaj mora prevodni rotor zaostajati za poljem.",
          en: "Show circular rotation of B(t) and explain why the conductive rotor must lag behind the field."
        },
        success: {
          sl: [
            "sešteje vektorja polj obeh tuljav",
            "pokaže, da je velikost stalna, smer pa se vrti",
            "pojasni, zakaj mora rotor zaostajati (zdrs)",
            "pove, kako obrneš smer vrtenja (zamenjaš fazi)"
          ],
          en: [
            "adds the field vectors of both coils",
            "shows that the magnitude is constant while the direction rotates",
            "explains why the rotor must lag (slip)",
            "says how to reverse the direction (swap the phases)"
          ]
        }
      },
      uni: {
        label: { sl: "Fakulteta/Raziskovalec (18+)", en: "University/Researcher (18+)" },
        scene: {
          sl: "New York, 1887–1888. Elektrotehnika še nima polprevodniških razsmernikov niti uveljavljenih večfaznih omrežij. Zasnovati moraš celoten sistem (generator, vod, motor brez komutatorja) in ga kvantitativno utemeljiti.",
          en: "New York, 1887–1888. Electrical engineering has neither power electronics nor polyphase grids yet. You must design a complete system (generator, transmission lines, brushless motor) and justify it quantitatively."
        },
        prompt: {
          sl: "Posploši na m navitij, razporejenih prostorsko za 2π/m in časovno za 2π/m. Pokaži, kdaj nastane krožno polje s konstantno amplitudo, analiziraj navor prevodnega rotorja v odvisnosti od relativne hitrosti (zdrsa) in razpravljaj, kako dobiti fazni zamik iz enega vira s sredstvi iz leta 1888.",
          en: "Generalise to m windings spaced 2π/m in space and 2π/m in time. Show when a constant-amplitude circular field arises, analyse the conductive rotor's torque as a function of relative speed (slip), and discuss how to obtain a phase shift from a single supply with 1888 components."
        },
        math_note: {
          sl: "V laboratoriju primerjaj 2-fazni (90°) in 3-fazni (120°) stator pod obremenitvijo rotorja ter preveri mejo navora pri zdrsu s → 0.",
          en: "Compare 2-phase (90°) and 3-phase (120°) stators under rotor load in the lab and check torque behavior as slip s → 0."
        },
        goal: {
          sl: "Izpeljati B = (m/2)·B₀·(cos ωt, sin ωt), razstaviti utripajoče polje na dve nasprotno vrteči se komponenti in opisati krivuljo navor–zdrs.",
          en: "Derive B = (m/2)·B₀·(cos ωt, sin ωt), decompose a pulsating field into two counter-rotating components, and describe the torque–slip curve."
        },
        success: {
          sl: [
            "uporabi trigonometrične identitete za vsoto faz",
            "pojasni, zakaj enofazno polje nima zagonskega navora",
            "poveže navor z relativno hitrostjo polja in rotorja",
            "predlaga v tistem času izvedljiv način faznega zamika"
          ],
          en: [
            "uses trigonometric identities for the sum of phases",
            "explains why a single-phase field has no starting torque",
            "links torque to the relative speed of field and rotor",
            "proposes a phase-shifting method feasible at the time"
          ]
        }
      }
    },
    milestones: [
      {
        id: "m1",
        label: { sl: "Gibanje polja namesto gibanja kontaktov", en: "Moving the field instead of the contacts" },
        keywords: {
          sl: ["polje se vrti", "vrteče polje", "brez komutatorja", "brez ščetk", "polje se premika"],
          en: ["field rotates", "rotating field", "no commutator", "brushless", "field moves"]
        }
      },
      {
        id: "m2",
        label: { sl: "Več tuljav v različnih smereh", en: "Several coils in different directions" },
        keywords: {
          sl: ["dve tuljavi", "pravokotno", "v krogu", "več tuljav", "90 stopinj"],
          en: ["two coils", "perpendicular", "in a circle", "several coils", "90 degrees"]
        }
      },
      {
        id: "m3",
        label: { sl: "Časovni fazni zamik", en: "Temporal phase shift" },
        keywords: {
          sl: ["fazni zamik", "zamaknjen", "četrt periode", "dve fazi", "sinus in kosinus", "večfazni"],
          en: ["phase shift", "shifted", "quarter period", "two-phase", "sine and cosine", "polyphase"]
        }
      },
      {
        id: "m4",
        label: { sl: "Indukcijski rotor z zdrsom", en: "Induction rotor with slip" },
        keywords: {
          sl: ["indukcija v rotorju", "kratkostični", "bakreni rotor", "zdrs", "zaostaja", "arago"],
          en: ["induction in the rotor", "short-circuited", "copper rotor", "slip", "lags", "arago"]
        }
      }
    ],
    hints: [
      {
        tier: 1,
        label: { sl: "Pogled", en: "Look" },
        text: {
          sl: "Pomisli na reklamo z lučkami, kjer se zdi, da svetloba teče okoli roba, čeprav se nobena lučka ne premika.",
          en: "Think of a sign with lights where light seems to run around the edge, although no bulb moves."
        }
      },
      {
        tier: 2,
        label: { sl: "Smer", en: "Direction" },
        text: {
          sl: "Ena tuljava z izmeničnim tokom le utripa. Kaj, če dodaš drugo tuljavo pod pravim kotom in njen tok začne malo pozneje kot tok v prvi?",
          en: "One coil with alternating current just pulses. What if you add a second coil at a right angle whose current starts a little later than the first?"
        }
      },
      {
        tier: 3,
        label: { sl: "Skoraj rešitev", en: "Almost there" },
        text: {
          sl: "Kosinus na eni osi in sinus na drugi skupaj opišeta krog. Postavi v sredino kos bakra – kot Aragov disk mu bo sledil, ker se v njem inducirajo tokovi, dokler se vrti počasneje od polja.",
          en: "Cosine on one axis and sine on the other together trace a circle. Put a piece of copper in the middle – like Arago's disc it will follow, because currents are induced in it as long as it turns slower than the field."
        }
      }
    ],
    spoiler_roots: {
      sl: ["indukcijski motor", "asinhronski motor", "vrtilno magnetno polje", "ferraris", "dvofazni motor", "trifazni motor"],
      en: ["induction motor", "asynchronous motor", "rotating magnetic field", "ferraris", "two-phase motor", "three-phase motor"]
    },
    anachronisms: [
      {
        term: { sl: "frekvenčni pretvornik, razsmernik", en: "variable-frequency drive, inverter" },
        why: { sl: "Zahteva močnostno elektroniko 20. stoletja.", en: "It requires 20th-century power electronics." }
      },
      {
        term: { sl: "tranzistor, tiristor", en: "transistor, thyristor" },
        why: { sl: "Tranzistor je iz leta 1947.", en: "The transistor dates from 1947." }
      },
      {
        term: { sl: "neodimovi trajni magneti", en: "neodymium permanent magnets" },
        why: { sl: "Iz osemdesetih let 20. stoletja.", en: "From the 1980s." }
      },
      {
        term: { sl: "standardno trifazno omrežje", en: "standard three-phase grid" },
        why: { sl: "Dolivo-Dobrovolski je trifazni sistem razvil 1889–1891; omrežja so prišla pozneje.", en: "Dolivo-Dobrovolsky developed the three-phase system in 1889–1891; grids came later." }
      },
      {
        term: { sl: "osciloskop", en: "oscilloscope" },
        why: { sl: "Braunova katodna cev je iz leta 1897.", en: "Braun's cathode-ray tube dates from 1897." }
      },
      {
        term: { sl: "elektronsko komutiran motor (BLDC)", en: "electronically commutated motor (BLDC)" },
        why: { sl: "Zahteva polprevodniška stikala in senzorje.", en: "It requires semiconductor switches and sensors." }
      }
    ],
    alternatives_ok: [
      {
        id: "alt_ferraris",
        card: "B",
        historical: true,
        title: { sl: "Ferrarisov dvofazni motor (Torino, 1885/1888)", en: "Ferraris's two-phase motor (Turin, 1885/1888)" },
        text: {
          sl: "Galileo Ferraris je neodvisno prišel do vrtečega se polja iz dveh fazno zamaknjenih tokov in bakrenega valja kot rotorja.",
          en: "Galileo Ferraris independently arrived at a rotating field from two phase-shifted currents and a copper cylinder as rotor."
        },
        valid_because: {
          sl: "Isti fizikalni princip, odkrit vzporedno; pokazatelj, da je bila ideja v tistem času dosegljiva.",
          en: "The same physical principle, discovered in parallel; evidence that the idea was within reach at the time."
        }
      },
      {
        id: "alt_three_phase",
        card: "B",
        historical: true,
        title: { sl: "Trifazni sistem s 120° zamikom", en: "Three-phase system with 120° shift" },
        text: {
          sl: "Tri tuljave na 120° s tremi tokovi, zamaknjenimi za tretjino periode.",
          en: "Three coils at 120° with three currents shifted by a third of a period."
        },
        valid_because: {
          sl: "Daje bolj gladko vrteče se polje in omogoča prenos s tremi vodniki; Tesla ga je opisal že v patentih, uveljavil se je kmalu po letu 1888.",
          en: "It gives a smoother rotating field and allows transmission with three conductors; Tesla described it in his patents, and it became established shortly after 1888."
        }
      },
      {
        id: "alt_split_phase",
        card: "B",
        historical: false,
        title: { sl: "Razcepljena faza iz enofaznega toka", en: "Split phase from single-phase current" },
        text: {
          sl: "Eno tuljavo napajaš neposredno, drugo prek veje z drugačnim razmerjem induktivnosti in upornosti, da njen tok zaostaja.",
          en: "You feed one coil directly and the other through a branch with a different ratio of inductance to resistance so its current lags."
        },
        valid_because: {
          sl: "Ustvari približno vrteče se polje iz enega izvora; to je osnova poznejših enofaznih indukcijskih motorjev.",
          en: "It creates an approximately rotating field from a single source; this is the basis of later single-phase induction motors."
        }
      },
      {
        id: "alt_switched",
        card: "B",
        historical: true,
        title: { sl: "Koračno preklapljano polje (Bailey 1879)", en: "Step-switched field (Baily 1879)" },
        text: {
          sl: "Elektromagnete v krogu vklapljaš zaporedno z vrtečim se stikalom.",
          en: "You switch electromagnets in a circle on in sequence with a rotating switch."
        },
        valid_because: {
          sl: "Pravilno ujame idejo premikajočega se polja, a stikalo spet uvede iskrenje – zato je delna rešitev.",
          en: "It correctly captures the idea of a moving field, but the switch reintroduces sparking – so it is a partial solution."
        }
      }
    ],
    reveal: {
      sl: "Tesla je leta 1878 kot študent v Gradcu opazoval iskrenje komutatorja na Grammovem dinamu in trdil, da bi se dalo brez njega. Leta 1882 se mu je med sprehodom v budimpeštanskem parku porodila ideja vrtečega se magnetnega polja. V New Yorku je leta 1887 vložil patente in maja 1888 na predavanju pred AIEE predstavil sistem večfaznih izmeničnih tokov: dve ali več tuljav, prostorsko zamaknjenih, napajaš s časovno zamaknjenimi tokovi, in njihovo skupno polje se enakomerno vrti. Rotor iz kratkostičenih bakrenih vodnikov mu sledi zaradi inducirnih tokov – brez ščetk, brez komutatorja, brez iskrenja. Galileo Ferraris je do enakega principa prišel neodvisno.",
      en: "In 1878, as a student in Graz, Tesla watched the commutator sparking on a Gramme dynamo and insisted it could be done without one. In 1882, while walking in a Budapest park, he conceived the rotating magnetic field. In New York he filed patents in 1887 and in May 1888 presented, in a lecture to the AIEE, a system of polyphase alternating currents: two or more coils, displaced in space, are fed with currents displaced in time, and their combined field rotates uniformly. A rotor of short-circuited copper conductors follows it because of induced currents – no brushes, no commutator, no sparks. Galileo Ferraris arrived at the same principle independently."
    },
    transfer_check: {
      id: "z6_tesla1888",
      mode: "isomorphic_mcq",
      ai_required: false,
      stem: {
        sl: "Na zaslonu s svetlobno točko lahko premikaš točko vodoravno in navpično z dvema neodvisnima nihanjema enake frekvence in enake amplitude. Kdaj bo točka risala krog?",
        en: "On a screen you can move a light spot horizontally and vertically using two independent oscillations of equal frequency and equal amplitude. When will the spot trace a circle?"
      },
      options: [
        {
          id: "a",
          text: { sl: "Ko obe nihanji začneta istočasno (brez zamika).", en: "When both oscillations start at the same time (no shift)." },
          correct: false,
          feedback: { sl: "Brez zamika točka niha po poševni črti – kot utripajoče polje ene tuljave.", en: "With no shift the spot moves along a slanted line – like the pulsating field of a single coil." }
        },
        {
          id: "b",
          text: { sl: "Ko je eno nihanje zamaknjeno za četrt periode glede na drugo.", en: "When one oscillation is shifted by a quarter period relative to the other." },
          correct: true,
          feedback: {
            sl: "Točno. cos(ωt) in sin(ωt) skupaj dasta krog – natanko kot dvofazno vrteče se polje.",
            en: "Correct. cos(ωt) and sin(ωt) together give a circle – exactly like the two-phase rotating field."
          }
        },
        {
          id: "c",
          text: { sl: "Ko je eno nihanje zamaknjeno za pol periode.", en: "When one oscillation is shifted by half a period." },
          correct: false,
          feedback: { sl: "Zamik za pol periode spet da ravno črto, le z drugačnim naklonom.", en: "A half-period shift again gives a straight line, just with a different slope." }
        },
        {
          id: "d",
          text: { sl: "Ko ima eno nihanje dvakrat večjo amplitudo.", en: "When one oscillation has twice the amplitude." },
          correct: false,
          feedback: { sl: "Različni amplitudi dasta kvečjemu elipso ali črto, ne kroga.", en: "Unequal amplitudes give at most an ellipse or a line, not a circle." }
        }
      ],
      mapping: {
        sl: "Vodoravni odmik ↔ polje tuljave 1; navpični odmik ↔ polje tuljave 2 (pravokotno); fazni zamik za četrt periode ↔ dvofazni tok; krožna pot točke ↔ vrteči se vektor magnetnega polja.",
        en: "Horizontal deflection ↔ field of coil 1; vertical deflection ↔ field of coil 2 (perpendicular); quarter-period phase shift ↔ two-phase current; circular path of the spot ↔ rotating magnetic field vector."
      },
      pass_rule: "single_correct"
    },
    sources: [
      { label: "N. Tesla, Electro-Magnetic Motor, US Patent 381,968 (1888)", url: "https://patents.google.com/patent/US381968A/en" },
      { label: "N. Tesla, A New System of Alternate Current Motors and Transformers, AIEE Lecture (16 May 1888)", url: "https://www.pbs.org/tesla/res/res_art02.html" },
      { label: "Karlsruhe Institute of Technology — The Invention of the Electric Motor 1856–1893", url: "https://www.eti.kit.edu/english/1390.php" }
    ],
    r4_baseline: {
      label: { sl: "Tipičen prvi odgovor", en: "Typical first answer" },
      answer: {
        sl: "Naredi boljše ščetke iz trdnejšega materiala, da manj iskrijo.",
        en: "Make better brushes from a harder material so they spark less."
      },
      gap: {
        sl: "Odgovor izboljšuje obstoječo rešitev, namesto da odpravi potrebo po njej. Manjka ideja premikajočega se polja, fazni zamik in indukcija v rotorju.",
        en: "The answer improves the existing solution instead of removing the need for it. Missing the idea of a moving field, the phase shift and induction in the rotor."
      }
    }
  }
];
