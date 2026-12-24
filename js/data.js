/* Facts that rarely change: teams, engines, drivers' nationalities, real 3D models.
   Staff, engine and chassis facts were checked against Wikipedia (2026 season + team pages), Formula1.com,
   Motorsport.com and The Race on 15 Oct 2026. Team staff change often: re-check before relying on them. */
(function () {
  "use strict";
  var A = window.APEX;
  A.PU = {
    mercedes: { n: "Mercedes-AMG F1 M17 E Performance", by: "Mercedes-AMG High Performance Powertrains", at: "Brixworth, UK", teams: "Mercedes, McLaren, Williams, Alpine" },
    ferrari: { n: "Ferrari 067/6", by: "Ferrari", at: "Maranello, Italy", teams: "Ferrari, Haas, Cadillac" },
    honda: { n: "Honda RA626H", by: "Honda Racing Corporation (HRC)", at: "Japan", teams: "Aston Martin" },
    rbf: { n: "Red Bull Ford DM01", by: "Red Bull Ford Powertrains", at: "Milton Keynes, UK", teams: "Red Bull, Racing Bulls" },
    audi: { n: "Audi AFR 26 Hybrid", by: "Audi Formula Racing", at: "Neuburg, Germany", teams: "Audi" }
  };
  function T(short, name, c, tp, ch, pu, role, dr, note) { return { short: short, n: name, c: c, tp: tp, ch: ch, pu: pu, role: role, dr: dr, note: note || "" }; }
  A.TEAMS = {
    mercedes: T("Mercedes", "Mercedes-AMG Petronas F1 Team", "#27F4D2", "Toto Wolff (Team Principal & CEO)", "F1 W17", "mercedes", "Works", [["Kimi Antonelli", 12], ["George Russell", 63]]),
    ferrari: T("Ferrari", "Scuderia Ferrari HP", "#E8002D", "Frédéric Vasseur", "SF-26", "ferrari", "Works", [["Charles Leclerc", 16], ["Lewis Hamilton", 44]]),
    mclaren: T("McLaren", "McLaren Mastercard F1 Team", "#FF8000", "Andrea Stella", "MCL40", "mercedes", "Customer", [["Lando Norris", 1], ["Oscar Piastri", 81]]),
    redbull: T("Red Bull", "Oracle Red Bull Racing", "#3671C6", "Laurent Mekies (Team Principal & CEO)", "RB22", "rbf", "Works", [["Max Verstappen", 3], ["Isack Hadjar", 6]]),
    racingbulls: T("Racing Bulls", "Visa Cash App Racing Bulls F1 Team", "#6692FF", "Alan Permane", "VCARB 03", "rbf", "Customer", [["Liam Lawson", 30], ["Arvid Lindblad", 41]]),
    alpine: T("Alpine", "BWT Alpine F1 Team", "#2293D1", "Steve Nielsen (Managing Director) and Flavio Briatore (Executive Advisor)", "A526", "mercedes", "Customer", [["Pierre Gasly", 10], ["Franco Colapinto", 43]]),
    haas: T("Haas", "TGR Haas F1 Team", "#B6BABD", "Ayao Komatsu", "VF-26", "ferrari", "Customer", [["Esteban Ocon", 31], ["Oliver Bearman", 87]]),
    audi: T("Audi", "Audi Revolut F1 Team", "#F50537", "Mattia Binotto (CEO & Team Principal) and Allan McNish (Racing Director)", "R26", "audi", "Works", [["Nico Hülkenberg", 27], ["Gabriel Bortoleto", 5]], "Earlier 2026 reports named Jonathan Wheatley as team principal; sources differ."),
    williams: T("Williams", "Atlassian Williams F1 Team", "#64C4FF", "James Vowles", "FW48", "mercedes", "Customer", [["Alexander Albon", 23], ["Carlos Sainz", 55]]),
    cadillac: T("Cadillac", "Cadillac Formula 1 Team", "#9AA0AB", "Marcin Budkowski (Team Principal) and Dan Towriss (CEO)", "MAC-26", "ferrari", "Customer (own GM engine from 2029)", [["Sergio Pérez", 11], ["Valtteri Bottas", 77]], "Earlier reports named Graeme Lowdon as team principal; sources differ."),
    astonmartin: T("Aston Martin", "Aston Martin Aramco F1 Team", "#229971", "Adrian Newey (Team Principal & Managing Technical Partner)", "AMR26", "honda", "Works partner", [["Fernando Alonso", 14], ["Lance Stroll", 18]])
  };
  A.ORDER = ["mercedes", "ferrari", "mclaren", "redbull", "racingbulls", "alpine", "haas", "audi", "williams", "cadillac", "astonmartin"];
  Object.keys(A.TEAMS).forEach(function (k) { A.TEAMS[k].key = k; });

  A.NAT = { norris: "GB", piastri: "AU", verstappen: "NL", hadjar: "FR", leclerc: "MC", hamilton: "GB", russell: "GB", antonelli: "IT", albon: "TH", sainz: "ES", alonso: "ES", stroll: "CA", lawson: "NZ", lindblad: "GB", ocon: "FR", bearman: "GB", gasly: "FR", colapinto: "AR", hulkenberg: "DE", bortoleto: "BR", perez: "MX", bottas: "FI" };
  A.NATN = { GB: "United Kingdom", AU: "Australia", NL: "Netherlands", FR: "France", MC: "Monaco", IT: "Italy", TH: "Thailand", ES: "Spain", CA: "Canada", NZ: "New Zealand", AR: "Argentina", DE: "Germany", BR: "Brazil", MX: "Mexico", FI: "Finland" };

  /* every driver on the 2026 grid, with their team */
  A.DRIVERS = [];
  A.ORDER.forEach(function (k) { A.TEAMS[k].dr.forEach(function (d) { A.DRIVERS.push({ name: d[0], no: d[1], team: k, key: A.lastKey(d[0]) }); }); });
  A.driverByKey = function (n) { var k = A.lastKey(n); return A.DRIVERS.filter(function (d) { return d.key === k; })[0] || null; };

  /* match API team names / ids to our keys */
  var TK = [[/racing.?bulls|\brb\b|rb_f1|visa/, "racingbulls"], [/red.?bull/, "redbull"], [/mercedes/, "mercedes"], [/mclaren/, "mclaren"], [/ferrari/, "ferrari"],
    [/aston/, "astonmartin"], [/alpine/, "alpine"], [/williams/, "williams"], [/haas/, "haas"], [/audi|sauber/, "audi"], [/cadillac/, "cadillac"]];
  A.tkey = function (id, name) { var s = ((id || "") + " " + (name || "")).toLowerCase(), m = TK.filter(function (x) { return x[0].test(s); })[0]; return m ? m[1] : null; };
  A.tcol = function (id, name) { var k = A.tkey(id, name); return k ? A.TEAMS[k].c : "#8A90A0"; };
  A.dcol = function (driverName, id, team) { var d = A.driverByKey(driverName); return d ? A.TEAMS[d.team].c : A.tcol(id, team); };

  /* Real 3D models: Sketchfab's official embed only (no downloading, no re-hosting). Author: Excalibur.
     Licences differ per model: check the model page before reusing. Several are earlier seasons: the page says so. */
  A.SKFB = {
    ferrari: { id: "9d375a5bb71e4439b2637cc5e1dd9930", t: "F1 2026 Ferrari SF-26", y: 2026 },
    audi: { id: "f24a170515b6453a93feecbeec75f27a", t: "F1 2026 Audi R26 (launch version)", y: 2026 },
    williams: { id: "0bdb3e2a1c244e0bb4851abd3ff7e492", t: "F1 2025 Williams Racing FW47", y: 2025 },
    alpine: { id: "136c818e41bf475595034b487d659c64", t: "F1 2025 BWT Alpine A525", y: 2025 },
    redbull: { id: "a55641f7cf924d598c59bfb24a12a87c", t: "F1 2023 Red Bull Racing RB19", y: 2023 },
    mercedes: { id: "b8c8db0f800f43eda7e2be07c8d7acbe", t: "F1 2023 Mercedes W14", y: 2023 },
    mclaren: { id: "4082a4cb7b344203be0a9b4b7856720c", t: "F1 2023 McLaren MCL60", y: 2023 },
    astonmartin: { id: "fd06e59fbf1a41cc9012db58ac98edc0", t: "F1 2022 Aston Martin Cognizant AMR22 v2", y: 2022 },
    racingbulls: { id: "e15675a76ea9422b877ea4145313584b", t: "F1 2021 AlphaTauri AT02 (this team's predecessor)", y: 2021 }
  };
})();
