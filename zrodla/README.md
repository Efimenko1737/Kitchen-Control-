# Kitchen Control, źródła

Strona to jeden plik `index.html` w katalogu głównym (GitHub Pages). Nie edytuj go ręcznie, powstaje z plików w tym katalogu:

    node zrodla/build.js          # składa index.html i wersja.json
    python3 zrodla/testy/test.py  # testy na zmyślonych danych (Playwright)
    node zrodla/testy/sql.mjs     # test dodatku do bazy (PGlite, opis w pliku), po każdej zmianie w sql/

| Plik | Co zawiera |
| --- | --- |
| `glowa.html`, `styl.css`, `strona.html`, `skrypty.html` | nagłówek, style, układ zakładek, biblioteki |
| `grafik.html` | szablon grafiku (osobny shadow DOM, własne style) |
| `js/01…99` | program; pliki łączą się w kolejności nazw, wszystko jest w jednym zakresie |
| `../ocr/` | Tesseract (Apache 2.0) z polskim słownikiem, około 7 MB; pobiera się dopiero przy pierwszym zdjęciu |
| `sql/baza.sql` | pełne urządzenie bazy bez danych, tylko do założenia nowego projektu Supabase albo odtworzenia po awarii; `testy/sql.mjs` sprawdza je razem z dodatkiem |
| `sql/dodatek_v5.sql` | dodatek do bazy: grafik dla kucharzy, ochrona stawek i sprzedaży; aplikacja pokazuje go właścicielowi, dopóki nie zostanie uruchomiony |
| `sql/dodatek_64.sql` | dostęp każdej osoby osobno i bar; do uruchomienia raz, po `dodatek_57.sql` |
| `sql/dodatek_72.sql` | dodatek 7.2 i 7.3: kod zaproszenia na 7 dni, pracownik poprawia tylko własne wpisy z ostatniej doby, podgląd właściciela, restauracje nic o sobie nie wiedzą (usunięcia przez `meta/del`); po `dodatek_64.sql`. Czy już jest w bazie, mówi `kc_ver()` |
| `sql/dodatek_78.sql` | dodatek 7.8: rezerwacje. Pracownik dostaje je funkcją `rez_pull`, telefony gości tylko z dostępem `tel`, wynik rozmowy zapisuje `rez_mark`, zwykły podgląd nie przeczyta `rez/t-…`; po `dodatek_72.sql` |
| `sql/dodatek_57.sql`, `funkcje/kitchen.js` | dwie części do jednorazowego wklejenia w Supabase: tabele i uprawnienia oraz funkcja serwera (Edge Function o nazwie `kitchen`). Dane → „Powiadomienia na telefon” prowadzi krok po kroku i sprawdza |
| `../sw.js`, `../wersja.json` | powiadomienia i strona programu w pamięci telefonu (start bez internetu; folder `finanse` poza tym), numer wersji dla programu otwartego z ikony |
| `testy/` | udawana baza (`stub.js`), testy ekranów (`test.py`), funkcji serwera (`funkcja.js`, uruchamia je `test.py`) i bazy (`sql.mjs`) |

## Dane (tabela `docs`, klucz `ścieżka`)

`products/` produkty z historią zakupów `h:[{d,p,q,f}]`, `recipes/`, `fc/` ceny w menu, `maps/` dopasowania nazw, `items/` reguły cen, `invo/` faktury, `imap/` pamięć importu (`pid:"-"` = pomijaj zawsze, `w1` = ile kg albo l ma 1 sztuka), `ord/` zamówienia, `nego/`, `tick/` umowy i sprawy z dostawcą, `inv/`, `waste/`, `prz/` przesunięcia, `prod/`, `graf/ustawienia`, `graf/m-RRRR-MM`, `graf/ekipa` (bez stawek, dla kucharzy), `graf/powiad` (co ekipa już wie), `promo/` moje oferty, `avail/` dostępność, `sales/RRRR-MM` sprzedaż, `meta/settings` ustawienia.

Liczenie (testy `cyfry`): faktura w innej jednostce niż produkt idzie przez jedną funkcję `impConv` w podglądzie i przy zapisie; gdy wagi 1 sztuki nie ma w nazwie ani w `imap…w1`, program pyta i bez niej nie zapisuje. W dokumencie faktury zostaje to, co na papierze, a `lines[].cq` to ilość po przeliczeniu. `invo…{nip}`: następna e-faktura z tym NIP trafia do tego samego dostawcy (`invSup`), choćby spółka nazywała się inaczej. `recipes…{out}` ile wychodzi po obróbce, `{out0:1}` nic nie ubywa; gdy nie ma ani jednego, `recipeCost(i).low` podaje te półprodukty, a koszt ma „min.”. `sales/RRRR-MM {br:1}` = kwoty z pliku są brutto, netto liczy `salesCalc` stawką dania. Koszt ekipy: `GR.month(m, do)`, grafik z `nw:1` nie wchodzi do wyniku.

Podwyżki (`08b-sezon.js`): punkt odniesienia to `meta/base {d, at}` (data ręczna i chwila jej ustawienia). Umowa z `nego/` przesuwa go sama: każda dla swoich produktów, a od 20 pozycji dla całego dostawcy. Sezon: grupy w `SEAG`, zmiany użytkownika w `meta/settings.sea {grupa:[włączone, od, do]}`, wyjątek przy produkcie w `items/…{sea:1|0}`. Zmiana ceny poza sezonem ma `sea:true` w `events()`, `priceCost()` i `ngReal().seaB` i nie wchodzi do sum.

Zamówienia (`10b-kolejnosc.js`): osiem działów `OSEC` w kolejności obchodu magazynu, dział z nazwy i kategorii `osDef`, zmiana ręczna w `items/…{os}`, dla kucharzy w `meta/abc.s`. Własna kolejność, nazwy i dodatkowe działy restauracji: `meta/settings.osec = [[klucz, nazwa], …]` (dodatkowy klucz zaczyna się od `u`), czytaj przez `osL()`. Gdy restauracja ma gwiazdki (`products.fav`), na liście są tylko one.

Zamawianie na sztuki (`13b-sztuki.js`, wersja 7.7): towar kalibrowany jest na fakturze w kg, a zamawia się go na sztuki. `kalW(nazwa)` czyta wagę 1 sztuki („ok. 400 g”, „2,7–3 kg”, „2 kg+”, „2,2 kg”; nie: IQF, karton „5/4 kg”, porcje do 250 g), nazwy bierze też z faktur i `imap/`. `ouOf(p)` = `null`, gdy zamawiam w jednostce z faktury, inaczej `{w: średnia waga sztuki, z: kalibracja, t: dopisek do wiadomości}`. Wybór ręczny: `products…{ou:'szt'|'kg'}` (klik w jednostkę; kucharz zmienia tylko w swoim szkicu, `ZMD.u`). Cena, historia zakupów i inwentaryzacja zostają w kg; `stock` i `min` są w jednostce zamawiania. Pozycja zamówienia ma własne `unit`, więc dawne zamówienia w kg czyta się tak samo (`zmQu` przelicza). `meta/abc.u[id] = [ilość z faktury, dni z dostawą przez 45 dni, dzień, waga sztuki, ile sztuk, krok w kg]` to dla kucharza, który nie ma faktur ani historii.

Magazyn (wersja 7.9). **Inwentaryzacja** `inv/… {d, counts:{klucz składnika: ilość w kg, l albo szt}, value, join}`: ekran liczy w sztukach albo opakowaniach (`ivU`), ale zapisuje zawsze w jednostce podstawowej; `items/…{iu:'b'}` = szef woli liczyć tę pozycję w kg. Puste pole to „niepoliczone”, zero to „nie ma”. **Straty** `waste/… {d, name, qty, per, reason, value}`: produkt ma `k` i `pid`, danie albo półprodukt `rk` (klucz receptury) i `per` `'porcja'` albo `'kg'`; `n` i `u` to zapis tak, jak wpisał człowiek. Kucharz nie wysyła `value`, szefowi liczy je `wasteV`. W rozliczeniu okresu strata dania rozkłada się na składniki (`wsUse`).

**Przesunięcia** `prz/<id> {d, out, rid, dep, n, L:[{pid|rk, k, name, q, per, n, u, v}], v, note, by, at}`: jeden ruch to dwa dokumenty o tym samym id, u wydającego z `out:1`, u przyjmującego bez; `rid`, `dep`, `n` opisują drugą stronę. Najpierw zapisuje się druga strona, potem nasza, a „Cofnij” kasuje obie. Produkt, którego tam nie ma, dochodzi z ceną, ale bez historii zakupów (`h:[]`), więc ceny, umowy i „ostatnia dostawa” nic o tym nie wiedzą. Widzą to: stan (`stockMap`), rozliczenie okresu, `buyM` (wynik miesiąca), lista do liczenia (`itemSpendMap`). Zakładka jest tylko tam, gdzie jest dokąd przesuwać (`pzOn`). Pracownik z dostępem „stan” albo „bar” nie ma prawa pisać do drugiej strony, więc jego zapis ląduje w `waste/<id> {to:'rid|dział', tn, L (bez cen), note, uid, by}` i czeka: szef zatwierdza go jednym kliknięciem (`pzYes`), a dopiero wtedy powstają dokumenty `prz/` i zapis znika. Takich wpisów nie liczą straty (`isPz`). Nazwy drugiej restauracji pracownik nie czyta z jej bazy: podaje mu ją program szefa w `meta/abc.pz`.

**Prawdziwy food cost** (`wyStan`): gdy magazyn policzono ostatniego dnia miesiąca albo pierwszego następnego, na początku i na końcu, do zakupów dochodzi różnica zapasów towaru policzonego oba razy.

Dostawa a zamówienie: `zmFak` wybiera faktury tego dostawcy z 5 dni po zamówieniu, najdalej do dnia następnego zamówienia; faktura z dnia zamówienia liczy się tylko, gdy jest na niej co najmniej połowa pozycji. `zmPor` daje `miss`, `less`, `more` i `sub` (zamiennik o podobnej nazwie). Kalibrowane porównuje w sztukach.

Grafik, ustawienia lokalu: `st` stanowiska `{k,n,need,end,x}`, `ty` rodzaje zmian `{k,n,c,e,f}` (`e`: `end`, `max,godz`, `flex,od,plan`, `bef,ile h`, `len,ile h`), `ru` zasady `{t:any|max|with,p,n,a,w,d,soft}`, `tpl` obsada dni pn–nd i święta.

Zmiana w grafiku `{p,h,e,a,q,k}`: rodzaj, przyjście, planowane i prawdziwe wyjście, niepotwierdzona, `k:1` = wpisana ręcznie albo zostawiona (kropka). `day[dzień][lokal].k` = cały dzień zostaje tak, jak jest (kłódka). Automat (`runAuto`) nie rusza ani jednych, ani drugich, a okno „Ułóż grafik” pozwala układać tylko dni od dziś. Tryb „Popraw” zwalnia tylko te ręczne zmiany, które nie pasują do dostępności (`badK`). Przed każdym układaniem `wrAdd` zapisuje poprzedni stan do `graf/wersje` (osiem ostatnich), `wrDlg` przywraca wybrane dni z nich albo z kopii dziennej.

Zasady ekipy `locs[lokal].ru`: `{id,t,p,s,w,d,n,a,soft,h,x}`. `t`: any | max | with | hr (godziny przyjścia: `h` = zwykle, `x` = tylko wyjątkowo, godzina albo `[od,do]`); `p` = osoby, `s` = stanowisko (wszyscy, którzy mają tam główne miejsce); `d` = dni 0–6, 7 = święto; `soft` = jeśli się da. Osoba: `mn`/`cap` = najmniej/najwięcej zmian (`'*'` każdy miesiąc albo `RRRR-MM`), `sr` = dni z rzędu, `nd` z 7 = święta, `al` = inne imiona. Zdania rozumie `21b-grafik-zdania.js` (`rzParse` → lista czynności, `rzTxt` = jak zrozumiał, `rzOne` = zapis): słowniki `RZD`, `VARN` (zdrobnienia), `SYNN` (stanowiska). Czego nie rozumie, to mówi; nowe zdania dopisuj do `ZDANIA` w testach.

Godziny i weekendy osoby: `ml`/`mh` = co najmniej / najwyżej godzin w miesiącu (razem ze wszystkich miejsc), `set.ht` = dopuszczalna różnica, `we` = wolne weekendy, `wx:1` = w pozostałe pracuje, `bz` = `o` oddaje zmiany innym, `d` bierze tyle, na ile pozwala dostępność. Gdy ktoś ma `ml`, automat dzieli pracę w godzinach: każdy dostaje to samo miejsce w swoim przedziale. `team[osoba].skw` = stanowiska w weekend (sob, nd i święta), poziom 4 = tylko jako dodatkowa osoba (np. uczy się). `locs[lokal].eve` = zmiany, które dochodzą w dzień przed świętem (pn–czw), w obsadzie dnia mają `x:1`.

Wytyczne właściciela 2.0 (wersja 6.0, test `wytyczne`):
- **Osoba:** `hs:1` = godziny `ml`/`mh` są sztywne, bez `set.ht`; samo `mh` też jest sztywne, a przedział to cel ± `set.ht`. `no:1` = liczba zmian (`mn`/`cap['*']`) tylko orientacyjna. `sx:{n,d}` = wyjątkowo tyle dni z rzędu, `d:'pc'` tylko w bloku pn–czw. `wr`/`wp` = najwyżej / najlepiej zmian w dni robocze tygodnia, `pf` = w które dni najlepiej ma wolne, `pr` = {lokal: %} orientacyjny podział zmian, `hd:1` = święto jest dla niej zwykłym dniem. `rp:[[3,3],[2,2]]` = rytm, który lubi, w miarę możliwości (`ry` to stały, obowiązkowy układ). Automat rozkłada wolne równo (`gC`, `rpC`): więcej niż 2–3 wolne z rzędu tylko na prośbę, ale zawsze taniej niż użycie awaryjne albo puste miejsce.
- **Osoba w grafiku** (`team`): `use:'M'` = tylko ręcznie, automat nigdy nie wstawia; brak `goal` = bez celu, `goal:0` = automat nie wstawia; `cap` = najwyżej zmian w tym jednym grafiku; `pp`/`pe` = rodzaje zmian najlepsze / tylko awaryjne.
- **Stanowisko** (`st`): `od` = obsadzone bez przerwy od tej godziny do zamknięcia (liczba albo 8 liczb), `za` + `nz` = pomoc, która zajmuje cudze miejsce, ale tylko pod nadzorem kogoś z `nz`, `oso:1` = osobne miejsce (np. zmywak). Rodzaj zmiany `man:1` = wpisywany ręcznie, poza obsadą.
- **Zasady** (`ru`): `no` = `a` pracuje tylko, gdy nie ma nikogo z `p`; `cnt` = `a` tylko jako co najmniej `n`-ta osoba; `with` z `n` = co najmniej `n` osób z `p`. `any` bez `soft` jest obowiązkowe w każdy dzień, w którym ktoś z listy może przyjść.
- **Wspólne** (`set`): `rest:0` i `streak:0` = nie sprawdzaj, `gv:1` = automat bierze tylko ludzi z podaną dostępnością, `nwe:1` = nie wyrównuj weekendów. `locs[lokal].lok` = wspólny znacznik jednej restauracji: tam ta sama osoba może mieć dwa miejsca jednego dnia, jedno po drugim.
- **Obsada przez cały dzień:** `covS` (co i od której), `covC` (kto kiedy odpowiada, wspólne dla automatu i kontroli), `covD` (gotowy dzień). Powody pustego miejsca: `whyNot`, potem `whyR`. Automat dzieli grafiki na grupy ze wspólnymi ludźmi (`compL`).

Raport, zastępstwo i warianty (wersja 6.2, test `odbior`):
- **Ocena** (`ocena`) jest osobno od stanu wersji: puste miejsce albo złamana zasada = niekompletny / sprzeczny, nieprzyjęte uwagi = wymaga decyzji, inaczej poprawny. Przyjęta uwaga: `m-….ok[lokal]["dzień|treść"]`; gdy treść się zmieni, wraca do decyzji.
- **Puste miejsce a dowód:** `whyAll` mówi, dlaczego nikt nie wszedł; `dowod` liczy największy przepływ osoba → tydzień → dzień → miejsce, więc podaje, ilu miejsc na pewno nie da się obsadzić. Reszta jest nierozstrzygnięta i tak ją pokazujemy.
- **Zastępstwo:** `auto` z parametrem `Z {need, dni}` wypełnia tylko miejsca po nieobecnej osobie; cudza zmiana kosztuje `KZ`. Najpierw dni nieobecności, potem cały tydzień. Przyczyny nieobecności nie zapisujemy (dane o zdrowiu).
- **Warianty:** `md` A/B/C zmienia wagi, `ini` zaczyna od gotowego układu, żeby każdy wariant miał tę samą obsadę. `NIE` = koszt tego, czego nie wolno; musi być większy niż cały dzień bez stanowiska.
- **Zapis układania:** `m-….gen[lokal]` = kiedy, kto, tryb, wariant, czas, wersja programu i skrót danych (`danych`): po nim raport poznaje, że od układania zmieniły się zasady albo dostępność.
- **Historia:** `graf/dziennik` = kto i kiedy zmienił zmiany (80 ostatnich wpisów); układanie to jeden wpis z samą liczbą.

Notatkę pisaną na szybko czyta `21c-grafik-notatka.js`: `rzParse` dzieli tekst na miejsca (nazwa grafiku w osobnej linii), `rzNote` wyjmuje gotowe fakty, `rzStn` stanowiska, reszta idzie do `rzLine` z 21b. Każda czynność ma `l` = grafik, którego dotyczy.

Dostępność w miesiącu: `off[dzień][osoba]` = W wolne, P prośba, U urlop, A przyjdzie mimo prośby; `hw[dzień][osoba]` = `[od, do]`, gdy ktoś może tylko część dnia (null = bez limitu); dwa odcinki to `[od, do, od, do]`, a `[18, 12]` (od późniejsze niż do) znaczy „do 12 i od 18”: tak zapisuje przerwę telefon, bo serwer przyjmuje tylko dwie liczby. Czytaj zawsze przez `segW`, `fits`, `winT`. Jedno kasuje drugie (`setOff`, `setWin`); `gv[osoba]` = szef wpisał dostępność za tę osobę (`given`); `win` bierze najpierw `hw`, potem godziny z telefonu pracownika, na końcu stałe godziny w dniu tygodnia. Wklejone wiadomości czyta `21d-grafik-dyspo.js`: linia → znaki (`dyTok`) → dni jednej osoby (`dyBody`) → osoby (`dyRead`); nowy zapis najpierw dodaj do `DYS` w testach.

Zasady o wszystkich i wyjątki w jednym miesiącu (`21e`, `21f`): w `locs[lokal].ru` pole `all:1` = wszyscy w tym grafiku (także przyszli), `no` = oprócz tych osób, `m` = tylko ten miesiąc. `locs[lokal].cw` = dni tygodnia zamknięte co tydzień. Limity osoby: `zw`/`zr`/`zm` zamknięcia w tygodniu, z rzędu i w miesiącu, `ow` otwarcia w tygodniu, `wh` godziny w tygodniu. `months[m].px[osoba]` = ustawienia osoby tylko na ten miesiąc (`t[lokal]` = w tym grafiku); czytaj je przez `PM(p,m)` i `TM(l,p,m)`, nigdy wprost z `people`. Zmiana może mieć `e` z pola „od 12 do 18”.

Automat ma trzy tryby: tylko wolne miejsca, od nowa i `keep` = popraw to, co łamie zasady (każda wymiana kosztuje `KC`, więc zmienia się jak najmniej). Kilka grafików: `locs` to kuchnia, drugi lokal albo `kind:'sala'` (kelnerzy, `nw:1` = poza wynikiem miesiąca). Grafiki ze wspólnymi ludźmi (`linkL`) układają się razem. Miesiąc zatwierdza się osobno: `pl` = lokal → data, `pubOf`, `pubSet`; w `graf/ekipa` osoba ma wtedy `c` = swoje zatwierdzone miesiące.

## Rezerwacje (`15e-rezerwacje.js`, testy `rezerwacje`, `rezfaktury`, `rezlokale`, `rezekipa`)

- **Dokumenty:** `rez/RRRR-MM-DD` = goście dnia, `rez/t-RRRR-MM-DD` = ich telefony, `rez/p-RRRR-MM-DD` = co wyszło z rozmowy, `rez/stan` = jakie dni i kiedy wczytano, `rez/cofnij` i `rez/t-cofnij` = poprzedni stan. Opis pól jest na początku pliku. Wspólne dla kuchni i baru (bez przedrostka `bar-`).
- **Plik:** lokal, status i zakres dat są w jego nazwie, w środku ich nie ma. `rvWho` najpierw szuka nazwy zapamiętanej w `rez/stan.lok`, potem wspólnych słów z nazwą restauracji, a gdy nie wie, pyta. Plik połączonego lokalu idzie wprost do jego bazy, więc wczytuje go tylko ktoś, kto prowadzi oba.
- **Wczytanie:** plik zastępuje wszystko w swoim zakresie dat, ale tylko rezerwacje tego samego rodzaju (`z`) i statusu (`s`). Potwierdzona zastępuje oczekującą. Ta sama rezerwacja zachowuje numer `h`, a z nim wynik rozmowy; przeniesiona na inny dzień albo godzinę dostaje nowy.
- **Dzień spoza wczytanych plików** to „nie wiadomo”, a nie zero. Odwołane telefonicznie (`s:'x'`) zostają na liście, ale nie liczą się do sum.
- **Dane gości:** e-maili program nie czyta, numery z uwag przenosi do telefonów, po 30 dniach usuwa całe dni. Nie ma ich w kopiach zapasowych, historii zmian ani na wydruku (telefony), a w pamięci urządzenia zostaje lista bez numerów.
- **Pracownik:** serwer oddaje mu rezerwacje lokali, w których jest w grafiku (`rez_where`), także gdy konto ma tylko w lokalu, w którym leży wspólny grafik. Telefony i przyciski ma z dostępem `tel`; w zaproszeniu osoby z grafiku sali jest od razu zaznaczony.

## Kilka restauracji

Każda ma osobne dokumenty (`restaurant_id`), jedno konto może należeć do wielu. Karta przeglądarki pamięta swoją restaurację (`sbSes`), pamięć telefonu dzieli `dkey()`.

Podłączenie nowej: „Zmień restaurację” → „Nowa restauracja” → nazwa → „Utwórz”. Panel pokazuje „Pierwsze kroki” (`07b-restauracje.js`, ukrycie w `meta/settings.ob`). „Przenieś z innej restauracji” dokłada produkty, ★, receptury i ustawienia z drugiego lokalu tej samej firmy (najpierw trzeba je połączyć). Nie przenosi faktur, sprzedaży, umów, ekipy i stawek, nie nadpisuje tego, co już jest. Produkt z polem `main` to oferta, z której tamta restauracja liczyła koszt; liczy się tylko do pierwszych zakupów.

Każda restauracja to osobne państwo. Obcy (inna firma) nie może się dowiedzieć niczego: ani nazw, ani ludzi, ani tego, ile restauracji korzysta z programu.

- Kod strony, testy i opisy są publiczne, więc nie ma w nich nazw, ulic, cen ani list żadnego lokalu (test `osobne`). Listy jednej restauracji (karta z cenami, stałe zamówienia, minima) leżą w jej bazie: `meta/gotowe`, `gotL()` w `04-karta.js`, przyciski mają atrybut `data-got`. Z dawnego kodu przeszły tam przez `gotInit` (`04b-listy.js`, dziś pusty).
- Restauracje jednej firmy łączy `meta/settings.sis` (lista id po obu stronach, `sisSet`). Tylko między połączonymi wolno coś przenosić (`cpSrc`), rozdzielać faktury i dodawać pracownika do obu. Łączy właściciel, wpisując nazwę (`sisPo`); program nigdzie nie wymienia restauracji niepołączonych, a przy zmianie lokalu pokazuje je dopiero po „Inna restauracja” (`sbFir`).
- Grafik firmy jest jeden i leży w lokalu, w którym powstał (`18c-grafik-firma.js`). Drugi lokal czyta go i zapisuje wprost tam (`GDB`, tylko `graf/` i `avail/`), a pokazuje grafiki z `locs[k].rs` = jego id; `rs:''` = „tylko tutaj”. Przy pierwszym połączeniu grafiki z nazwą lokalu przypisują się same (`grTraf`). W kodzie grafiku: `locN()` = grafiki tego lokalu (ekrany, układanie, koszt), `locA()` = cała firma (ekipa, zatwierdzanie, wspólni ludzie). Koszt ekipy w „Wynik miesiąca” (`GR.month`) jest osobny: w domu grafiku bez grafików przypisanych do drugiego lokalu, a pensja miesięczna osoby bez zmian liczy się raz, w jej głównym lokalu. Zaproszenia i powiadomienia idą przez dom grafiku: `grR()`.
- W urządzeniu: klucze `kc_…_<id restauracji>`. Po wylogowaniu znika wszystko (`lsCzysc`), przy wejściu na inne konto znikają szkice obcych lokali (`snKeep`).
- Sprawy serwera (dodatek do bazy, klucze powiadomień) widzi tylko autor programu: `ADM`, skrót jego konta w `admSet`.
- Serwer: reguły dostępu i funkcje sprawdzają członkostwo; usunięcia idą przez `meta/del` (wyzwalacz `docs_gone`), bo surowy DELETE w Realtime omija reguły.

## Bar i dostęp (wersja 6.4, testy `bar` i `dostep`)

Bar to drugi dział tej samej restauracji (`10c-dzialy.js`). Jego dokumenty mają te same nazwy z przedrostkiem: `bar-products/`, `bar-recipes/`, `bar-invo/`, `bar-meta/settings`…, a sprzedaż `sales/bar-RRRR-MM`, żeby chroniła ją ta sama reguła serwera. `DEP` = otwarty dział. W pamięci (P, RECIPES, SET, X2) jest zawsze jeden, więc ekrany nie wiedzą o drugim. Włącza `meta/settings.bar` kuchni; ustawienia kuchni w barze czytaj przez `kset()`.

Faktury wczytuje się raz, w kuchni. Pozycje według `barw` (słowa) albo wyboru (`imap … {pid:'-',bar:1}`) idą do `bar-box/<faktura>`, a faktury z adresem innej restauracji firmy (`meta/settings.sis` = lista id, zapisana po obu stronach) do jej `box/<faktura>`. Odbiorca widzi paczkę w Fakturach, sprawdza i wczytuje. Faktura bez adresu: program pyta, dla kogo.

Dwie osoby w tym samym dokumencie: zapis to `update … where updated_at = to, co przeczytałem`; gdy ktoś był szybszy, program czyta jeszcze raz i łączy (`mergeDoc(b, m, s)`: b = od czego zacząłem). Listy łączą się po kluczach z `MKEY`; nową listę obiektów w dokumencie dopisz tam, inaczej wygrywa ostatni zapis całej listy. Edytor receptury trzyma `EDIT.was` i `EDIT.b0`, karta produktu `PFW`, poprawiana inwentaryzacja `INVD.was`. Kolejka bez internetu: `localStorage kc_q_<restauracja>` = `[ścieżka, {op,data,base}, karta]`.

Start bez internetu: `sw.js` oddaje ostatnią stronę programu, `SNAP` (IndexedDB `kc`) ostatnie dane pod kluczem konto:restauracja:rola:dostęp; znikają po wylogowaniu i utracie dostępu. Dopóki `SAVEST.offline`, automaty z `initShared` nie ruszają. Nowa wersja biblioteki = nowa nazwa pliku także w `sw.js`.

Dostęp pracownika (rola `cook`): `members.acc` = lista z `rec, ciasto, stan, zam, roz, bar, tel` (`tel` = telefony gości); `{}` = tylko grafik, `null` = dawne konto (wszystko oprócz baru). Pilnuje tego serwer w `cook_pull` i `cook_save` (`sql/dodatek_64.sql`, nowsza wersja w `dodatek_72.sql`), menu układa `cookG`. Bez dodatku program działa po staremu i pokazuje go właścicielowi w Dane.

## Mój grafik

Kucharz: `14-dostepnosc.js` (dane z `avail_pull`), właściciel i edytor: `vMoj` w `14b-telefon.js` (dane z `graf/ekipa`, imię tylko w tym telefonie). Widać miesiące zatwierdzone. Zaproszenie z grafiku to link `#kod=…&o=osoba`: po wejściu program pyta „Jesteś …?”. Kody starsze niż 7 dni usuwa program właściciela (`invClean`). Ikona na telefonie: `manifest.webmanifest`, adresy `?t=grafik` i `?t=zam` (`startTab`).

## Powiadomienia i „było, jest”

Zmiana w grafiku to inne godziny albo lokal (`grEq`), sama nazwa zmiany się nie liczy. Pracownik (`14c-powiad.js`): `gzDiff` porównuje aktualny grafik z tym, co ta osoba potwierdziła na tym urządzeniu („OK, wiem”); po obejrzeniu `grafik_ok` zapisuje czas. Szef (`20b-grafik-powiad.js`): `graf/powiad` pamięta ostatnio ogłoszony grafik (`m`, `z`) i czas wiadomości (`t`), `pwDiff` pokazuje, kto jeszcze nie wie. Zatwierdzenie miesiąca wysyła od razu, późniejsze zmiany po kliknięciu „Powiadom”. Bez dodatku w Supabase wszystko działa, tylko zamiast wiadomości jest tekst do skopiowania.

Droga wiadomości: program → funkcja `kitchen` (`send`, `test`, `init`, `haslo`) → serwer Google albo Apple → `sw.js`. Funkcja działa przy wyłączonym „Verify JWT”, bo sama pyta serwer logowania, kto ją woła. Funkcja sama sprawdza osobę i rolę (`push_for`, `pass_ok`), klucze tworzą się w tabeli `push_keys` i nie wychodzą z serwera. Na iPhonie działa tylko z ikony (iOS 16.4+), dlatego manifest ma `standalone`; `id` manifestu musi zostać bez zmian. Po zmianie `funkcje/kitchen.js` albo `sql/dodatek_57.sql` właściciel musi wkleić je jeszcze raz, więc dbaj o zgodność ze starszą wersją.

Błędy z telefonów (`18b-konto.js`, `erLog`) trafiają do tabeli `app_err`, widzi je właściciel w Dane. Kopia w folderze komputera: `08c-kopia.js`, tylko Chrome i Edge na komputerze.

## Bezpieczeństwo

`build.js` wpisuje do nagłówka CSP skrót jedynego skryptu, więc kod wstrzyknięty w dane się nie uruchomi. Nie używaj `onclick="…"` w HTML, tylko `data-act`. Każdy tekst z bazy przez `esc()`. Uszkodzone zapisy naprawia przy wczytaniu `FIXD` w `09-dane.js`.

Prawdziwych cen, nazwisk ani kopii bazy nie wolno wrzucać do repozytorium: jest publiczne.

## Oferty z gazetek

Funkcja serwera `funkcje/gazetki.js` (tabela `gazetki`: kategoria → lista ofert, `sql/dodatek_510.sql`) czyta publiczne strony kategorii gazetkowo.pl: najwyżej raz na 20 godzin, jedna strona po drugiej, tylko nazwa, cena, sklep, daty i adres strony w gazetce. Woła ją `16-promocje.js`: `ofLoad` bierze zapisane, `ofFresh` odświeża stare kategorie po kolei. Oferta: `[sklep, kategoria, nazwa, cena, jednostka, do, uwaga, od, dawna cena, strona]`. `OFT` rozpoznaje ten sam towar pod różnymi nazwami, `ofCmp` porównuje z najniższą ceną z faktur i pokazuje procent tylko wtedy, gdy opakowanie jest znane albo pasuje dokładnie jedno. Próba po instalacji bez logowania: wpisz do tabeli wiersz `proba` z losowym kodem, zawołaj `{k, kod}`, potem usuń wiersz. Bez funkcji program czyta `gazetki.json`, a gdy jest pusty, ukrywa kartę.
