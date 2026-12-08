# Užduotis `opencode` konsoliniam agentui — `Easy Scraper v1.1.0` kosmetinis atnaujinimas

Šis failas skirtas **`opencode` CLI** agentui. Pagrindinis `Easy Scraper v1.1.0` publikavimo etapas (Chrome Web Store, Microsoft Edge Add-ons, Gumroad ir Privacy Policy Gist) **jau įvykdytas**. Šiame faile aprašytas tik trumpas kosmetinis gyvo Gumroad puslapio ir parduotuvės paveikslėlio atnaujinimas pagal ištaisytus repozitorijos failus.

---

## 1. Kas jau atlikta ir kas ką tik pataisyta repozitorijoje

- **Jau gyvai veikia / pateikta patikrai:**
  - Chrome Web Store (`oejpnpkomjknngkoppafigbbnkhiclah`) — `v1.1.0` pateiktas patikrai (`Pending review`).
  - Microsoft Edge Add-ons (`113c6a7b-1968-4d32-8b1a-64e3e7203862`) — `v1.1.0` pateiktas patikrai (`In review`).
  - Privacy Policy Gist (`cff4b3bd941edb11fdb123b51dd20b01`) — paskelbta versija su `Optional PRO License Verification`.
  - Gumroad (`https://arturian534.gumroad.com/l/unptmq`) — aktyvus (`€9.99`, `Silent Software`, `License key` įjungtas).
- **Pataisyti repozitorijos vizualai (`easy-scraper/img/`):**
  - `easy-scraper/img/gumroad_cover_1280x720.png` (`1280x720`, 24-bit RGB) — pašalinti `???` simboliai paantraštėje ir 4 punkte, pakeisti tvarkingais brūkšniais.
  - `easy-scraper/img/0a28d563-cc0e-426a-b0a6-02ae21c39ae7.png` (`1280x800`, 24-bit RGB) — pataisyta paantraštė `1-Click Web Tables, Search & Lists to CSV`, kad nebūtų nukirpta ties popup rėmeliu.

---

## 2. Ką `opencode` turi atlikti dabar

### Žingsnis 1 — Atnaujinti Gumroad viršelį ir pašalinti dubliuotą paveikslėlį aprašyme
1. Terminale padaryk `git pull`, kad turėtum naujausius `easy-scraper/img/` failus.
2. Atsidaryk `https://gumroad.com/products/unptmq/edit`:
   - **Cover** skiltyje pašalink seną viršelį (su `???`) ir įkelk atnaujintą `easy-scraper/img/gumroad_cover_1280x720.png`.
   - **Description** redaktoriuje pašalink pačiame viršuje įdėtą dubliuotą `<figure><img>` paveikslėlį, kad aprašymas prasidėtų tiesiai tekstu `Unlock UNLIMITED row exports in Easy Scraper...` (pagal `easy-scraper/README.md` skiltį `Gumroad Description`).
   - Paspausk **Save changes**.
3. Patikrink viešą puslapį `https://arturian534.gumroad.com/l/unptmq` (`data-page` JSON): įsitikink, kad `covers` rodo naująjį viršelį, o `description_html` nebeturi `<figure><img`.

### Žingsnis 2 — Parduotuvių Screenshot 1 atnaujinimas (tik po to, kai baigsis dabartinė `v1.1.0` peržiūra)
- **Svarbu:** kol Chrome Web Store ir Microsoft Edge Add-ons statusas yra `Pending review` / `In review`, **nekeisk ir neatšaukinėk** aktyvios peržiūros vien dėl pirmojo screenshot'o, kad neprasitęstų patvirtinimo eilė.
- Jei patikros metu kuri nors iš parduotuvių jau bus patvirtinusi `v1.1.0` (`Published`), gali pakeisti pirmąjį screenshot'ą į atnaujintą `easy-scraper/img/0a28d563-cc0e-426a-b0a6-02ae21c39ae7.png` (arba įkelti jį kartu su sekančiu atnaujinimu).

---

## 3. Atsakymo šablonas po atlikimo

```text
OPENCODE ATASKAITA (Gumroad & Screenshot 1 kosmetinis atnaujinimas):
1. Gumroad Cover (1280x720 be ???): [ATNAUJINTAS / KLAIDA] — [naujas cover URL arba pastaba].
2. Gumroad Description (pašalintas dubliuotas viršaus <img>): [ATNAUJINTAS / KLAIDA].
3. Chrome Web Store / Edge Add-ons v1.1.0 statusas: [PENDING REVIEW / PUBLISHED] — [ar Screenshot 1 jau atnaujintas, ar paliktas po peržiūros].
```
