# `auto-capital` — Tolesni darbai pagal naudą (2026-12-11, atnaujinta 2026-12-12)

Šis failas — prioritetų sąrašas, sudarytas po 2026-12-11 atlikto CWS publikavimo ir kodo peržiūros.
Eilė rodo naudą projektui: nuo didžiausios iki mažiausios.

**2026-12-12 patikra:** būsena patvirtinta `node scripts/store-audit.mjs` (be logino) ir vietiniais testais (53 testai, `release-prep --check-only` EXIT=0). Darbai, kuriems reikia prisijungusios naršyklės sesijos (`3` ir `4` skiltys `STORE_FIXES.md`), šiame kompiuteryje neatlikti, nes nėra nei `~/.auto-capital-browser-profile`, nei veikiančio CDP `9222`.

## Būsena šiandien

| Kanalas | Būsena |
|---|---|
| Chrome Web Store | `Easy Scraper v1.1.1` ir `Lead Extractor v1.0.1` — `Published - public`; `Catalog & Price Exporter v1.0.0` — `Pending review`; `Property Exporter v1.0.0` — `Draft` (paruoštas); `Review Exporter` ir `Order Exporter` — dar neįkelti |
| CWS limitas | **3 plėtinių limitas** (`3/3`). Limito didinimo prašymas jau pateiktas; naują galima teikti po 24 val. |
| Microsoft Edge | **5 iš 6 jau `Live`** (`Easy Scraper v1.1.1`, `Lead Extractor v1.0.1`, `Catalog v1.0.0`, `Property v1.0.0`, `Review v1.0.0`); tik `Order & Invoice Exporter v1.0.0` dar `In review`. 3 naujiems trūksta 1-ojo raktažodžio, 2-iems — `Large promo` (žr. [`STORE_FIXES.md`](./STORE_FIXES.md)). |
| Mozilla Firefox (AMO) | Automatizuota paketų ir PRO sutikimo logikos patikra. Prieš pateikiant reikia patikrinti tikrą Firefox leidimo dialogą, aktyvaciją ir eksportą pagal [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) 5 skiltį. |
| Gumroad | 6 produktai po €9.99 su licencijos generatoriumi ir `?wanted=true` checkout veikia, bet visų 6 produktų `tags_data` yra `0/5`, o profilyje vis dar rodomas pašalinis `oovusf` (žr. [`STORE_FIXES.md`](./STORE_FIXES.md)). |
| Srautas | Nepradėtas. Nėra nuorodų iš katalogų, nėra reklamos, nėra paketo (`bundle`). |
| Testai | Regresijos ir vietiniai komercinio DOM maketai paleidžiami rankiniu būdu pagal [`TESTING_GUIDE.md`](./TESTING_GUIDE.md). |

---

## 0. Užbaigti greitus Edge ir Gumroad raktažodžių / banerių pataisymus (~15 min., nelaukiant Google)

**Ką daryti:** kompiuteryje su asmenine naršyklės sesija įvykdyti visus [`STORE_FIXES.md`](./STORE_FIXES.md) 3 ir 4 skilčių punktus: pridėti prapuolusį 1-ąjį raktažodį 3 gyviems Edge plėtiniams (`Catalog`, `Property`, `Review`), įkelti trūkstamą `Large promotion tile` (`Property`, `Review`), užpildyti Gumroad `Share -> Gumroad Discover` kategoriją ir po 5 `tags` visiems 6 produktams bei paslėpti pašalinį `oovusf` produktą iš profilio.

**Kodėl tai pats greičiausias laimėjimas:** 5 iš 6 Edge plėtinių ir visi 6 Gumroad puslapiai jau yra `Live` šiandien, bet be pagrindinio pirmojo raktažodžio ir Discover žymų jie praranda nemokamą organinę paiešką.

**Patikra:** paleisti `STORE_FIXES.md` 6 skilties skriptą - visi Edge plėtiniai grąžina `keywords: 7` ir `largePromo: true`, o visi 6 Gumroad produktai - `tags: 5`.

---

## 1. Pasiekti, kad visi 6 plėtiniai būtų publikuoti CWS

**Ką daryti:** laukti Google limito padidinimo; tada pateikti `Property Exporter` (`kkmcmbbfgppkfnjhaejdammfagijfdog`), įkelti ir pateikti `Review Exporter` ir `Order Exporter`.

**Kodėl tai svarbiausia:** 3 iš 6 produktų dabar nevartotojams nepasiekiami. Be publikavimo nėra nei vartotojų, nei pardavimų, nei atsiliepimų. Kiekviena diena be publikavimo yra prarastas srautas.

**Pasiruošimas jau yra:** Property Exporter listing ir privacy forma užpildyti; `.zip` archyvai sukurti; aprašai ir paveikslai paruošti README failuose.

**Patikra:** DevConsole lentelėje visi 6 įrašai rodo `Published - public` arba `Pending review`, o ne `Draft`.

---

## 1B. Publikuoti visus 6 plėtinius į Mozilla Firefox Add-ons (AMO)

**Ką daryti:** sugeneruoti ir patikrinti Firefox paketus pagal [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) 5 skiltį. Tada pateikti juos pagal [`PUBLISH_GUIDE.md`](./PUBLISH_GUIDE.md) 6 skiltį.

**Kodėl verta dabar:** papildomas distribucijos kanalas be jokių registracijos mokesčių ir **be 3 plėtinių limito** (galima paskelbti visus 6 įrankius nelaukiant Google CWS kvotos padidinimo). Įrankis, kuris lėčiau skinasi kelią Chrome/Edge paieškoje, gali užimti mažiau konkurencingą nišą Firefox kataloge.

**Patikra:** AMO Developer Hub visi 6 plėtiniai rodo `Approved` arba `Awaiting Review`.

---

## 2. Išleisti `catalog-exporter v1.0.1` su kodo peržiūros pataisymais

**Ką daryti:** pakelti `manifest.json` versiją iki `1.0.1`, paleisti `node scripts/release-prep.mjs catalog-exporter`, įkelti naują paketą į CWS ir Edge.

**Kodėl verta dabar:** šiandien pateiktas `v1.0.0` neturi pataisymų dėl URL raidžių registro ir išsaugotų sąrašų validacijos. Be naujos versijos pataisymai vartotojus pasieks tik po kito ciklo.

**Patikra:** CWS rodo `UPDATE v1.0.1 In review` arba `Pending review`; `Draft Version` paketo skirtuke yra `1.0.1`.

---

## 3. Pradėti nemokamą srautą: katalogai ir bendruomenės

**Ką daryti:** įtraukti plėtinius į *AlternativeTo.net* ir nišinius įrankių katalogus; parašyti po vieną naudingą įrašą tikslinėse bendruomenėse (pvz., el. parduotuvių savininkų, NT agentų, buhalterių forumuose) be tiesioginės reklamos tono.

**Kodėl:** kol nėra lankytojų, licencijų generatorius neturi ką parduoti. Katalogai duoda nuolatinį srautą be biudžeto ir be bendravimo su klientais.

**Patikra:** CWS `Users` skaičius pradeda augti; Gumroad rodo pirmus peržiūros apsilankymus.

---

## 4. Sukurti `Silent Software B2B Data Bundle` Gumroad platformoje (€19.99)

**Ką daryti:** vienas Gumroad produktas su visais 6 PRO raktais; kiekviename atskirame produkto puslapyje pridėti nuorodą į paketą.

**Kodėl:** vienas papildomas produktas pakelia vidutinę užsakymo vertę ir leidžia kryžminę reklamą tarp 6 puslapių. Darbo nedaug, poveikis pajamoms tiesioginis.

**Patikra:** Gumroad `data-page` JSON rodo `price_cents = 1999` ir `seller.name = Silent Software`.

---

## 5. Įdėti kryžmines nuorodas į aprašymus ir README

**Ką daryti:** kiekvieno plėtinio Gumroad aprašyme ir `README.md` pridėti 2–3 nuorodas į kitus `Silent Software` įrankius ir į paketą.

**Kodėl:** pirkėjas, atėjęs dėl vieno įrankio, pamato kitus. Kaštas beveik nulinis, nauda kaupiasi su kiekvienu lankytoju.

**Patikra:** kiekviename Gumroad puslapyje matoma bent viena nuoroda į kitą produktą; CWS aprašyme prekės ženklai nevardijami (žr. AGENTS 9.9).

---

## 6. Nustatyti paprastą matavimą be vartotojų sekimo

**Ką daryti:** kartą per savaitę rankiniu būdu užsirašyti CWS `Users`, Edge `Installs`, Gumroad pardavimus ir pajamas į vieną lentelę (pvz., `METRICS.md`).

**Kodėl:** be duomenų neįmanoma pasakyti, kurį įrankį stiprinti. Tai nepažeidžia privatumo pažado, nes nenaudojama jokia analitika plėtiniuose.

**Patikra:** lentelė turi bent 2 savaičių įrašus, kad būtų matoma kryptis.

---

## 7. Įjungti GitHub Actions su `release-prep` ir regresijomis

**Ką daryti:** workflow, kuris kiekviename `push` paleidžia `node scripts/release-prep.mjs --check-only` ir `node --test --test-force-exit tests/e2e/*.test.cjs`.

**Kodėl:** dabar testai paleidžiami tik rankiniu būdu, todėl regresija gali patekti į parduotuvę. Apsauga auga kartu su keitimų skaičiumi.

**Patikra:** workflow praeina `master` atšakoje; sintaksės klaida `popup.js` sustabdo workflow.

---

## 8. Mažas mokamas testas (5 $/d., tik desktop)

**Ką daryti:** Google Search Ads kampanija su 2–3 frazėmis, vedančiomis į CWS puslapį, tik po to, kai nemokami kanalai parodo, kuri frazė konvertuoja.

**Kodėl:** be duomenų apie konversiją reklama tik išleis biudžetą. Su duomenimis tai greičiausias būdas padidinti srautą.

**Patikra:** žinomas kaštas vienam įdiegimui ir vienam pardavimui.

---

## 9. Paprašyti pirmųjų atsiliepimų CWS

**Ką daryti:** po pirmų 20–30 vartotojų švelniai pakviesti palikti atsiliepimą (be agresyvių priminimų, laikantis CWS taisyklių).

**Kodėl:** atsiliepimai stipriai kelia pasitikėjimą ir poziciją paieškoje, bet be vartotojų jų negausime. Todėl šis darbas vertingas tik po 1–4 žingsnių.

**Patikra:** kiekvienas publikuotas plėtinys turi bent 1 atsiliepimą.

---

## Santrauka

1–2 žingsniai atlaisvina produktus ir pataisymus. 3–5 žingsniai duoda pirmus vartotojus ir pajamas. 6–9 žingsniai didina efektyvumą, kai jau yra ką matuoti ir optimizuoti.
