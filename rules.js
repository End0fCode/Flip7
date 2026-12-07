// Regeln zum Nachschlagen, je Edition. Eigene Kurzfassung nach den Anleitungen.
const RULES = {
  base: [
    { h: "Ziel", p: ["Über mehrere Runden Punkte sammeln. Wer am Ende einer Runde 200 oder mehr Punkte hat, beendet das Spiel. Die meisten Punkte gewinnen."] },
    { h: "Ablauf einer Runde", list: [
      "Der Geber teilt reihum jedem eine Karte offen aus, auch sich selbst.",
      "Danach entscheidet jeder reihum: Stopp (aussteigen und Punkte sichern) oder Noch eine (weitere Karte).",
      "Zahlenkarten legst du in einer Reihe vor dir aus.",
      "Ziehst du eine Zahl, die du schon hast, hast du dich verzockt (Bust): 0 Punkte in dieser Runde.",
      "Die Runde endet, wenn niemand mehr im Spiel ist oder jemandem ein Flip 7 gelingt.",
      "Nächste Runde: Der Geber wechselt nach links, benutzte Karten kommen beiseite.",
    ] },
    { h: "Karten", list: [
      "Zahlen 0 bis 12. Jede Zahl ist so oft im Stapel wie ihr Wert, die 0 einmal.",
      "Bonus: +2, +4, +6, +8, +10 und ×2.",
      "Aktionen: Freeze, Flip Three, Second Chance (je 3×).",
    ] },
    { h: "Wertung", list: [
      "Zahlenkarten addieren.",
      "Mit ×2 diese Summe verdoppeln (nur die Zahlen).",
      "Plus-Bonuskarten dazuzählen.",
      "Flip 7 (sieben verschiedene Zahlen): +15 und die Runde endet sofort für alle.",
    ], ex: "Beispiel: Zahlen 28, ×2 und +4 → 28 × 2 + 4 = 60" },
    { h: "Aktionskarten", list: [
      "Freeze: Die gewählte Person muss sofort aussteigen und sichert ihre Punkte.",
      "Flip Three: Die gewählte Person bekommt die nächsten drei Karten. Gezogene Aktionen werden danach ausgeführt.",
      "Second Chance: Rettet einmal vor einem Bust, die doppelte Zahl wird abgelegt. Höchstens eine pro Person.",
    ] },
    { h: "Gleichstand", p: ["Liegen am Ende mehrere vorne, wird eine weitere Runde gespielt, bis es einen alleinigen Sieger gibt."] },
  ],

  flipmas: [
    { h: "Ziel", p: ["Wie im Basisspiel: Wer am Ende einer Runde 200 Punkte oder mehr hat, beendet das Spiel. Die meisten Punkte gewinnen."] },
    { h: "Ablauf einer Runde", list: [
      "Der Geber teilt jedem eine Karte offen aus. Danach reihum Stopp oder Noch eine.",
      "Wer aussteigt, dreht seine Kartenreihe um eine Vierteldrehung.",
      "Eine Zahl doppelt bekommen heißt Bust: 0 Punkte in dieser Runde, Karten umdrehen.",
      "Die Runde endet, wenn niemand mehr im Spiel ist oder jemandem ein Flip 7 gelingt.",
    ] },
    { h: "Karten", list: [
      "79 Zahlenkarten von 0 bis 12. Die 0 hat einen Sondereffekt.",
      "6 Bonuskarten: +10, +8, +6, +4, +2 und ×2.",
      "9 Aktionskarten: Geschenkpapier, Verschenke Drei, Geschenkkarte (je 3×).",
    ] },
    { h: "Wertung", list: [
      "Zahlenkarten addieren.",
      "Mit ×2 diese Summe verdoppeln (nicht Bonus, Geschenkkarte oder Flip-7-Punkte).",
      "Bonuskarten dazuzählen. Wer nur eine Bonuskarte hat, bekommt diese Punkte trotzdem.",
      "Geschenkkarte: +10.",
      "Flip 7: +15.",
    ], ex: "Beispiel aus der Anleitung: 4 + 5 + 7 + 10 + 11 = 37, mit ×2 = 74, mit +10 = 84" },
    { h: "Die Null (Geschenke-Tausch)", p: ["Du darfst sie sofort gegen eine offene Zahlenkarte einer aktiven Person tauschen, aber nicht gegen eine verpackte. Die Null bringt keine Punkte, zählt aber für den Flip 7."] },
    { h: "Aktionskarten", list: [
      "Geschenkpapier: Auf eine eigene Zahl legen. Diese Zahl darfst du dann ein zweites Mal bekommen, ohne Bust. Beide zählen Punkte und für den Flip 7. Ohne Zahlenkarte wird die nächste automatisch verpackt.",
      "Verschenke Drei: Drei Karten an eine oder mehrere aktive Personen verteilen. Vor jeder Karte festlegen, wer sie bekommt.",
      "Geschenkkarte: Vor eine aktive Person spielen (auch sich selbst). Sie steigt aus und bekommt am Ende +10 Punkte extra. Jede Person kann sie nur einmal erhalten.",
      "Aktionen gehen nur an aktive Personen. Bist du allein übrig, musst du sie selbst spielen.",
    ] },
    { h: "In der App", list: [
      "Zahl zweimal antippen = verpackte doppelte Karte.",
      "Knopf „Geschenk +10“ für die Geschenkkarte.",
    ] },
    { h: "Gleichstand", p: ["Bei Gleichstand an der Spitze spielt ihr eine weitere Runde mit allen, bis jemand eindeutig vorne liegt."] },
  ],

  vengeance: [
    { h: "Ziel", p: ["Wer am Ende einer Runde 200 Punkte oder mehr hat, beendet das Spiel. Die meisten Punkte gewinnen. Aber Vorsicht: Hier können dir andere gezielt schaden."] },
    { h: "Ablauf einer Runde", list: [
      "Der Geber teilt jedem eine Karte offen aus. Danach reihum Stopp oder Noch eine.",
      "Wer aussteigt, dreht die erste Karte seiner Reihe quer. Auch dann können andere noch Malus- oder Aktionskarten gegen dich spielen.",
      "Eine Zahl doppelt bekommen heißt Bust: 0 Punkte, Karten umdrehen.",
      "Die Runde endet, wenn niemand mehr im Spiel ist oder jemandem ein Flip 7 gelingt.",
    ] },
    { h: "Karten", list: [
      "92 Zahlenkarten von 0 bis 13 (die 13 dreizehnmal usw.). Besonders: die Null, eine Unlucky 7 und eine Lucky 13.",
      "6 Maluskarten: −10, −8, −6, −4, −2 und ÷2.",
      "10 Aktionskarten: Just 1 More & Freeze, Flip Four, Switch, Steal, Burn (je 2×).",
    ] },
    { h: "Wertung", list: [
      "Zahlenkarten addieren.",
      "Mit ÷2 halbieren, abgerundet. Das kommt immer zuerst.",
      "Minuspunkte abziehen. Unter 0 geht es nicht.",
      "Flip 7: +15.",
    ], ex: "Beispiele: 4 + 5 + 7 + 10 + 11 = 37 · mit ÷2 = 18 · mit −4 = 33" },
    { h: "Besondere Zahlenkarten", list: [
      "Die Null: Alle deine Zahlenkarten sind 0 wert, außer dir gelingt ein Flip 7. Die Null zählt für den Flip 7.",
      "Unlucky 7: Alle deine anderen Zahlen- und Maluskarten fliegen raus, nur die Unlucky 7 bleibt. Hattest du schon eine 7, ist das kein Bust, eine weitere 7 danach aber schon.",
      "Lucky 13: Danach darfst du noch eine 13 bekommen, ohne Bust. Beide zählen Punkte und für den Flip 7. Eine dritte 13 ist ein Bust.",
    ] },
    { h: "Maluskarten", list: [
      "Dürfen gegen jede Person gespielt werden, die sich nicht verzockt hat, auch gegen Ausgestiegene.",
      "Bist du allein übrig, musst du sie selbst behalten.",
      "Sie zählen nicht für den Flip 7 und führen nicht zum Bust.",
      "Sie können mit Steal gestohlen oder mit Switch getauscht werden.",
    ] },
    { h: "Aktionskarten", list: [
      "Just 1 More & Freeze: Die gewählte Person bekommt noch genau eine Karte und muss danach aussteigen.",
      "Flip Four: Die gewählte Person bekommt die nächsten vier Karten. Bei Bust oder Flip 7 hört es sofort auf. Aktionen und Malus daraus werden erst danach ausgeführt.",
      "Switch: Zwei ausliegende Zahlen- oder Maluskarten tauschen, eigene mit fremden oder zwischen zwei anderen.",
      "Steal: Eine ausliegende Karte einer anderen Person klauen und an die eigene Reihe legen.",
      "Burn: Die gewählte Person muss eine ihrer Karten ablegen. Du bestimmst welche.",
      "Kommt in der ersten Runde Switch, Steal oder Burn, ohne dass Karten ausliegen, wird die Karte einfach abgelegt.",
    ] },
    { h: "Mega-Fies-Variante", list: [
      "Durch Maluskarten kannst du negative Rundenpunkte bekommen, die vom Gesamtstand abgezogen werden.",
      "Maluskarten dürfen auch gegen Verzockte gespielt werden.",
      "Mit einem Flip 7 kannst du auf die +15 verzichten und stattdessen einer anderen Person 15 Punkte abziehen.",
    ] },
    { h: "In der App", list: [
      "13 zweimal antippen = Lucky 13 plus zweite 13.",
      "Bei Unlucky 7 nur die Karten eintragen, die am Ende noch liegen.",
      "Mega-Fies schaltest du beim Spielstart ein.",
    ] },
    { h: "Gleichstand", p: ["Bei Gleichstand an der Spitze spielt ihr eine weitere Runde mit allen, bis jemand eindeutig gewonnen hat."] },
  ],
};
