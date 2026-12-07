# DME-kalkulators
Testa versija

## Kalkulators (`kalkulators.html`)

Mājas atjaunošanas izmaksu kalkulators. Aprēķina loģika un dati ņemti no kolēģa sagatavotās versijas (ALTUM 183 pilnas atjaunošanas projekti, 24 būvdarbu tāmes, MK noteikumi Nr. 678), dizains – energoefektivakaeka.lv stilā.

| Fails | Kas tajā ir |
|---|---|
| `kalkulators.html` | Lapa – teksti, ievades lauki, tabulu vietas |
| `assets/js/kalkulators-dati.js` | **Dati, kurus atjaunina:** EURIBOR (`EUR`, `EUR_D`), siltuma tarifi (`TAR`, `TAR_AVG`), ALTUM izmaksas, sērijas |
| `assets/js/kalkulators.js` | Aprēķina loģika – parasti nav jāmaina |
| `assets/css/kalkulators.css` | Izskats (beigās – energoefektivakaeka.lv krāsas un fonts) |

Decimāldaļas datu failā atdala ar **punktu** (`3.074`). Pēc izmaiņām atveriet lapu un pārbaudiet, vai kalkulators rāda rezultātus.
