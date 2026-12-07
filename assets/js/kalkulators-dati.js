/* =====================================================================
   KALKULATORA DATI – šos skaitļus var atjaunināt, nemainot aprēķina kodu.
   Biežāk atjaunināmie: EURIBOR (EUR, EUR_D) un siltuma tarifi (TAR, TAR_AVG).
   Decimāldaļas atdala ar punktu (3.074, nevis 3,074).
   ===================================================================== */

// EURIBOR likmes (%) un datums, uz kuru tās attiecas
const EUR=[{k:'6',n:'6 mēnešu',v:3.074},{k:'3',n:'3 mēnešu',v:2.811},{k:'12',n:'12 mēnešu',v:3.328}], EUR_D='26.11.2026.';

// Latvijas vidējais siltumenerģijas tarifs bez PVN, €/MWh (SPRK)
const TAR_AVG=92.94;

// Siltuma tarifi bez PVN (SPRK): [apdzīvotā vieta, piegādātājs, €/MWh, spēkā no]
const TAR=[
["Rīga","Rīgas siltums",80.96,"01.10.2026"],
["Daugavpils","Daugavpils siltumtīkli",76.16,"01.10.2026"],
["Jelgava","Gren Jelgava",76.46,"01.10.2026"],
["Jūrmala","Jūrmalas siltums",85.11,"01.10.2026"],
["Liepāja","Liepājas enerģija",91.14,"SPRK tarifu lapa (datums nav norādīts)"],
["Rēzekne","",76.95,"01.11.2026"],
["Ventspils","Ventspils siltums",75.29,"01.10.2026"],
["Valmiera, Viestura laukums","Valmieras ūdens",85.67,"01.10.2026"],
["Jēkabpils, Brodi, Kūku ciems, Mežāre, Spunģēni, Variešu ciems","Jēkabpils siltums",84.84,"01.10.2026"],
["Tukums","",68.53,"01.09.2026"],
["Ādaži, Kadaga","Ādažu namsaimnieks",121.35,"SPRK tarifu lapa (oktobris 2026)"],
["Ādaži – Ūbeļu–Krastupes ielu rajons","Wesemann-Siltums",162.74,"01.10.2026"],
["Acone","Salaspils siltums",111.52,"SPRK tarifu lapa (oktobris 2026)"],
["Aizkraukle, Aizkraukles un Iršu pagasts","Aizkraukles siltums",77.95,"01.10.2026"],
["Aizpute, Cīravas pagasts","Aizputes nami",91.08,"01.10.2026"],
["Aloja, Limbaži, Salacgrīva, Umurga","Limbažu siltums",79.31,"01.10.2026"],
["Auce, Bēne, Lielauce","Auces komunālie pakalpojumi",76.07,"01.10.2026"],
["Baloži","Baložu komunālā saimniecība",95.02,"01.10.2026"],
["Balvi","Balvu Enerģija",66.40,"01.10.2026"],
["Bauska, Iecava, Code, Garoza, Misa, Vecumnieki, Pilsrundāle, Saulaine, Valle","Bauskas novada komunālserviss",89.74,"01.10.2026"],
["Bērzaine","Valmieras ūdens",131.90,"01.10.2026"],
["Brocēni","Brocēnu Enerģija",109.20,"01.10.2026"],
["Burtnieki","Valmieras ūdens",126.48,"01.10.2026"],
["Carnikava","Ādažu namsaimnieks",95.76,"SPRK tarifu lapa (oktobris 2026)"],
["Cēsis","Adven Latvia",92.82,"01.10.2026"],
["Dobele, Tērvete, Kroņauce","",85.59,"01.08.2026"],
["Grobiņa","Grobiņas namserviss",103.89,"SPRK tarifu lapa (oktobris 2026)"],
["Gulbene","Gren Gulbene",81.08,"01.10.2026"],
["Ikšķile","Ikšķiles māja",88.15,"01.10.2026"],
["Jumprava","Lielvārdes Remte",85.50,"01.10.2026"],
["Jūrkalne","VNK serviss",96.76,"01.10.2026"],
["Kalnciems","",89.92,"01.08.2026"],
["Kandava, Vāne, Zante","Kandavas komunālie pakalpojumi",84.41,"01.10.2026"],
["Kārsava","LNS pakalpojumi",80.78,"01.10.2026"],
["Kocēni","Valmieras ūdens",92.58,"01.10.2026"],
["Koknese, Bormaņi","LK Komunālie pakalpojumi",67.68,"01.10.2026"],
["Krāslava","Krāslavas nami",67.00,"01.10.2026"],
["Kuldīga, Alsunga, Padure, Peči, Rende, Mežvalde, Vārme","Kuldīgas siltumtīkli",80.74,"01.10.2026"],
["Lēdmane","Lielvārdes Remte",150.54,"01.10.2026"],
["Lielvārde","Lielvārdes Remte",84.80,"01.10.2026"],
["Līvāni","",76.32,"01.08.2026"],
["Ludza","LNS pakalpojumi",75.41,"01.10.2026"],
["Madliena, Suntaži, Lauberes, Ķeipene, Taurupe","MS siltums",79.91,"01.10.2026"],
["Madona, Ērgļi, Lubāna, Ļaudona, Kusa, Barkava u. c.","Madonas siltums",95.31,"01.10.2026"],
["Mālpils, Inčukalns, Ragana, Gauja","Siltums KIM",105.18,"01.10.2026"],
["Mārupe, Skulte, Tīraine, Piņķi","Mārupes komunālie pakalpojumi",117.28,"01.10.2026"],
["Naujene, Vecstropi, Kalkūne, Krauja, Randene, Kalupe","Naujenes pakalpojumu serviss",81.30,"01.10.2026"],
["Naukšēni","Valmieras ūdens",83.16,"01.10.2026"],
["Ogre, Dole","Ogres Namsaimnieks",95.58,"01.10.2026"],
["Olaine, Pārolaine, Jaunolaine, Stūnīši","Olaines ūdens un siltums",70.56,"01.10.2026"],
["Ozolnieki","",68.76,"01.08.2026"],
["Penči","Valmieras ūdens",162.77,"01.10.2026"],
["Piltene","VNK serviss",79.19,"01.10.2026"],
["Pļaviņas","LK Komunālie pakalpojumi",74.10,"01.10.2026"],
["Preiļu novads","Preiļu saimnieks",74.96,"01.10.2026"],
["Rubene","Valmieras ūdens",102.22,"01.10.2026"],
["Rūjiena","Valmieras ūdens",75.93,"01.10.2026"],
["Salaspils, Saulkalne","Salaspils siltums",69.63,"01.10.2026"],
["Saldus, Ezere, Pampāļi, Namiķi","Saldus komunālserviss",96.08,"01.10.2026"],
["Saulkrasti, Zvejniekciems","Saulkrastu komunālserviss",127.27,"01.10.2026"],
["Sigulda","Adven Sigulda",109.17,"01.10.2026"],
["Stende, Sabile, Valdemārpils, Roja, Laidze u. c.","Talsu namsaimnieks",99.53,"01.10.2026"],
["Strenči","XO Energy",79.40,"01.10.2026"],
["Subate, Dviete, Pašuliene, Šedere, Svente","Ornaments",81.89,"01.10.2026"],
["Talsi","Talsu BIO-Enerģija",70.00,"01.10.2026"],
["Tārgale","VNK serviss",76.04,"01.10.2026"],
["Ugāle","VNK serviss",85.94,"01.10.2026"],
["Usma","VNK serviss",97.07,"01.10.2026"],
["Užava","VNK serviss",119.00,"01.10.2026"],
["Vaidava","Valmieras ūdens",111.16,"01.10.2026"],
["Vangaži","Vilkme",97.66,"SPRK tarifu lapa"],
["Viļāni","Rēzeknes novada komunālserviss",74.43,"01.10.2026"],
["Zilākalns","Valmieras ūdens",80.29,"01.10.2026"]
];

/* ---------------------------------------------------------------------
   METODIKAS DATI – mainīt tikai tad, ja pārrēķināta metodika.
   --------------------------------------------------------------------- */

// ALTUM projektu izmaksas uz 1 m² pēc ēkas lieluma (S/M/L), sēriju un fasādes koeficienti
const ALT={"groups": {"S": {"n": 41, "a": 588, "p10": 683, "p25": 803, "p50": 894, "p75": 1000, "p90": 1070}, "M": {"n": 63, "a": 1341, "p10": 528, "p25": 599, "p50": 708, "p75": 796, "p90": 909}, "L": {"n": 79, "a": 2775, "p10": 345, "p25": 442, "p50": 523, "p75": 622, "p90": 710}}, "series": {"103/104": {"n": 36, "f": 1.032}, "316/318": {"n": 37, "f": 1.0}, "Specprojekts": {"n": 74, "f": 0.954}, "Pirmskara": {"n": 5, "f": 1.05}, "602": {"n": 7, "f": 1.183}, "464": {"n": 13, "f": 0.98}, "467": {"n": 4, "f": 1.0}, "Cita": {"n": 6, "f": 1.047}, "Mazģimeņu": {"n": 1, "f": 1.0}}, "facade": {"vent": {"n": 99, "f": 1.023}, "apm": {"n": 47, "f": 0.81}, "koka": {"n": 4, "f": 1.31}}, "thr": [950, 2050], "by": "area"};

// Darbu īpatsvars būvdarbu tāmēs (24 tāmes): n – tāmju skaits, med – daļa (mediāna)
const SH={"buvl": {"n": 24, "med": 0.0386}, "fasade": {"n": 24, "med": 0.4359}, "cokols": {"n": 15, "med": 0.0443}, "jumts": {"n": 18, "med": 0.0674}, "beni": {"n": 17, "med": 0.0294}, "pagrabs": {"n": 16, "med": 0.0277}, "logi": {"n": 24, "med": 0.0769}, "durvis": {"n": 22, "med": 0.0149}, "vent": {"n": 22, "med": 0.0188}, "ventr": {"n": 2, "med": 0.0364}, "apkure": {"n": 23, "med": 0.1096}, "elektro": {"n": 11, "med": 0.0219}, "zibens": {"n": 9, "med": 0.012}, "kapnu": {"n": 18, "med": 0.0503}, "balkoni": {"n": 5, "med": 0.0789}, "lifts": {"n": 3, "med": 0.051}, "citi": {"n": 19, "med": 0.033}, "udens": {"n": 19, "med": 0.0465}, "kanal": {"n": 19, "med": 0.0377}, "ventm": {"n": 0, "med": 0.0276}};

// Ēku sērijas: [kods, nosaukums, ALTUM sērija, siltumenerģija pirms kWh/m² gadā]
const SER=[['nezinu','Nezinu / cita',null,175],['103/104','103. vai 104. sērija','103/104',171],['316/318','316. vai 318. sērija','316/318',181],['464','464. sērija','464',168],['467','467. sērija','467',173],['602','602. sērija','602',173],['119','119. sērija','119',175],['hrus','Hruščova laika (1-318, 1-316)',null,189],['Mazģimeņu','Mazģimeņu ēka','Mazģimeņu',175],['Pirmskara','Pirmskara vai Staļina laika','Pirmskara',175],['Specprojekts','Specprojekts / individuāls','Specprojekts',176]];
