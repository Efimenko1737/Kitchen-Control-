# Kitchen Control: карта для правок

Одна страница на GitHub Pages и база Supabase. Интерфейс польский, с владельцем общайся по-русски.

**Не читай и не правь `index.html` (около 680 КБ): он собирается из `zrodla/`.** Найди нужный файл в таблице, прочитай только его и правь точечно: файлы по 3–52 КБ, а не 680.

## Порядок работы

1. Работай в отдельной ветке.
2. `grep -n "слово с экрана" zrodla/js/*.js zrodla/strona.html` показывает место правки.
3. Поправь файл в `zrodla/`, потом `node zrodla/build.js`.
4. `python3 zrodla/testy/test.py` (нужны `pip install playwright openpyxl` и Chrome). Все тесты должны пройти. К новой функции добавь тест на выдуманных данных.
5. Версия: `strona.html` (шапка) и `NEWV`/`NEWS` в `js/08-panel.js`.
6. Публикация: `main` на GitHub. **Только после «да» владельца.** Откат: `git revert`.

## Где что (`zrodla/js/`)

| Файл | Что внутри, главные функции |
| --- | --- |
| 01-rdzen | длинные списки с кнопкой „Pokaż więcej” `lim`/`limB` (не режь списки молча), цены за кг/л/шт `unitInfo`, поиск `fz`/`fzSort`, стоимость рецепта `recipeCost`, `costLine` |
| 02-faktury | просмотр и сопоставление фактур `impUse`, `impMatch`, `vInvo`; сохранённые по месяцам и поиск по продукту `invoH` (тест `spisfaktur`); пересчёт штук в кг `impConv`, поставщик по NIP `invSup` |
| 02b-wpis | фото: очередь `ocFiles`, правка чисел `fixH`, ввод с бумаги `fixNew` |
| 04-karta | готовые списки ресторана из его базы `gotL` (`meta/gotowe`), меню `menuLoad`, сохранение фактур `impGo`, отмена |
| 04b-listy | пусто (`GTZ=''`): через него списки одного ресторана перешли из старого кода в его базу (`gotInit`) |
| 05-katalog-receptury | правило цены `effOffer`, редактор рецепта `edHtml`, `edSave` |
| 05b-przepis | рецепт из текста, Word, фото `rcpParse`, `rIng` |
| 06-magazyn | основа склада: позиции `itemList` (`m` = товар, по которому повар узнает позицию), вес упаковки `packOf`, записи инвентаризации `invList` (одну могут считать несколько человек: записи с `join` складываются), сохранение `ivSaveDoc`, остаток с учётом поставок `stockOf`, расчёт периода `vRozl`, разбор мяса `pdPart`/`srcP` |
| 06b-inwentaryzacja | экран инвентаризации: список `ivAll` разделами как в заказе, единица строки `ivU` (szt/opak ↔ kg, выбор шефа `items.iu`, повара `INVD.u`), строка `ivRow`, ввод `ivSet`, что не посчитано `IVL`, спрос перед сохранением `ivLeftOk`, чья запись `moje`; тест `spis` |
| 06c-straty | потери: продукт, блюдо или полуфабрикат `wsPick`/`wsFind`, стоимость блюда `recV`, стоимость записи `wasteV`, состав блюда для расчёта периода `wsUse`; тест `straty` |
| 06d-przesuniecia | перенос товара: куда можно `pzTo`, два документа `prz/<id>` у обеих сторон `pzGo`, отмена `pzDel`, тот же товар у них `pzMatch`, суммы со знаком `pzBy` (состав), `pzM` (месяц); это не закупка, цен и поставок не меняет. Работник записывает просьбу в `waste/` (`isPz`, `pzAsk`), шеф подтверждает `pzYes`, правит `pzEd`; куда можно отдать, работнику передаёт `meta/abc.pz`; тесты `przesun`, `przeskuch` |
| 06e-spis | опись для бухгалтерии из сохранённой инвентаризации: `ivSpis`, Excel `ivXls`, PDF `ivPdf`, пустой лист `ivPdf0` |
| 07-porzadek-kopie | порядок в базе, копии, настройки ресторана |
| 07b-restauracje | первые шаги нового ресторана `vStep`, перенос из готового `cpPlan`, коды приглашений |
| 08-panel | главный экран (кнопки `#pnQa`, кто сегодня работает `#pnDzis`, дела, цифры `pnNow`), новости версии |
| 08b-sezon | что считать подорожанием: дата отсчёта из договорённостей `baseSync`/`basePt`, сезон овощей и фруктов `SEAG`, `seaOf`, `seaCh` |
| 08c-kopia | ежедневная копия в папку на компьютере `bfInit`, `bfSave` |
| 10-zakupy | вкладки `GROUPS`, цены, сравнение |
| 10d-produkt | товар вблизи в „Produkty”: последние закупки, цена во времени, в каких рецептах (`prCard`, `PRO` = раскрытые); тест `produkty` |
| 10b-kolejnosc | порядок разделов в заказе `osL()` (по умолчанию `OSEC`, свои в `SET.osec`), раздел продукта `osDef`/`osOf`, только продукты со ★ `ordFav` |
| 10c-dzialy | dział „Bar”: ścieżki `dpath`/`dpOf`, przełączanie `depGo`, policzenie czegoś w drugim dziale `asDep`, kategorie i działy baru `DZ`, `BCATRE`; paczki faktur `box/` (`boxH`, `boxSend`), restauracje jednej firmy `sisSet`/`sisOf`; dostęp pracownika `ACCL`, `cookG`; karta w Dane `vDzial` |
| 11-negocjacje | договорённости с поставщиками, отчёт об экономии |
| 12-pdf | PDF Bidfood `pdfBid`, Makro `pdfMakro`, прочие `pdfParse`, KSeF `ksefParse`, вход для файлов `impFiles` |
| 12b-zdjecia | фото и сканы: `ocPrep` (кадр), `ocRead` (Tesseract из `ocr/`), `tabParse` (таблица), `ocDoc` |
| 13-zamowienia | экран заказа `vZam`, `zmRow`, текст для поставщика, карточка заказа `zmCardH`; правка отправленного заказа `zmFix` (`was`, `chg`), корректировка поставщику `zmDiff`, `zmTextK` |
| 13b-sztuki | заказ в штуках того, что на фактуре в кг: вес штуки из названия `kalW`, сколько штук в весе `pcN`, единица заказа `ouOf`/`ouU` (выбор вручную `products.ou`), последняя поставка `ostD`/`zmOst`, шаг мешка `kgKrok`; что приехало из заказа `zmFak`, `zmPor`, `zmDost`, чего не привезли `zmMiss`, сверка после фактуры `ordCheck`; тесты `sztuki`, `dostawa` |
| 14-dostepnosc | повар: свои дни списком, календарь и доступность |
| 14b-telefon | список своих дней `avList`, «Mój grafik» владельца `vMoj`, иконка на телефон `icoV`, вход по ссылке `?t=` |
| 14c-powiad | «było → jest» `gzDiff`, уведомления на телефон `puEnable`, `puH`, настройка в Dane `puSetV`, полоска новой версии `vrChk` |
| 15-kuchnia | экраны food cost (фильтры `FCF`, порядок `FSORT`, предпросмотр цены `fcPrev`) и рецептов, карточка PDF, тесто |
| 15b-food-cost | что дополнить, проверка рецептов, пути к цели |
| 15c-wynik | итог месяца `vWyn` (сколько остаётся, показатели, куда уходят деньги), настоящий расход по двум инвентаризациям `wyStan` (тест `zapas`), продажи; персонал текущего месяца считается до сегодня |
| 15e-rezerwacje | rezerwacje stolików z pliku Excel: wejście `rvFiles` (wołane z `impFiles`, więc plik można wrzucić wszędzie tam, gdzie faktury), odczyt `rvName` (lokal, status i daty z nazwy pliku) i `rvParse`, czyj to plik `rvWho`, podgląd zmian `rvPlan`/`rvPlans`, zapis do właściwego lokalu `rvGo`/`rvPut`, `rvUndo`, telefony `rvTel`, wynik rozmowy `rvMark`, godziny `rvHours`, ekran `vRez`, kafelek `rvMini`, drugi lokal `rvSisLoad`, pracownik `rvPull`; dane `REZ` są poza `X2`, żeby goście nie trafiali do kopii |
| 16-promocje | акции из газеток: загрузка `ofLoad`/`ofFresh` (функция сервера `funkcje/gazetki.js`), один и тот же товар под разными именами `OFT`, сравнение с нашей ценой `ofCmp`, список `ofRow` |
| 17-akcje | все клики (`data-act`) и поля |
| 17c-scalanie | как соединяются правки двух людей: `mergeDoc`, списки `mergeSeq` (ключи `MKEY`), история цен `merge3H`, что изменил другой `coInne` |
| 17d-pamiec | последние данные в телефоне (IndexedDB) для запуска без интернета: `SNAP`, ключ `snK`, чистка `snKeep` |
| 18-baza | Supabase, роли, SQL-дополнение; запись `push` → `cas` (только если документ никто не менял после чтения), очередь на каждую вкладку `adopt`, запуск из памяти `restore` |
| 18b-konto | новый пароль сотруднику `pwAct`, ошибки с телефонов `erLog` |
| 18c-grafik-firma | один график на соединённые рестораны: `GRH` где он лежит, `GDB` второй адаптер базы только для `graf/` и `avail/`, `grInit`, `grDom`, запись `grZap`; `locs[k].rs` = в каком ресторане показывать; `locA` все графики фирмы, `locN` только этого ресторана. «Wynik miesiąca» у каждого ресторана свой: `GR.month` считает только его графики |
| 19–22 grafik | движок `auto`, экраны, бригада и правила, события; обмен смен `swapC`, новый график `nlDlg`, часы прихода `hrOf`/`hrCost`, утверждение `pubOf`/`pubSet`; обсада весь день `covS`/`covC`/`covD`, причины пустых мест `whyNot`/`whyR`, редкие настройки человека `moreP`; правила владельца 2.0 описаны в `zrodla/README.md`, тесты `wytyczne` и `odbior` (номера проверок из документа владельца) |
| 21b-grafik-zdania | правила обычными словами: `rzParse`, словари `RZD`, `VARN`, `SYNN`, запись `rzOne`, поле `rzBox`; новое предложение сначала добавь в `ZDANIA` в тестах |
| 21c-grafik-notatka | заметка владельца целиком: `rzParse` (места, строки), `rzNote` (часы, выходные, завтраки, дни перед праздником), `rzStn` (станции в неделю и в выходные), тест `notatka` |
| 21e-grafik-wszyscy | фразы обо всех, об обсаде и об одном дне или месяце: рамка предложения `rzRam` (кто, сколько, что, когда), `rzIle` числа, `wybW`/`wybD` лучшие свободные дни, тексты `rzTx2`, запись `rzOn2`; чего программа не умеет, о том говорит, а не угадывает; новое предложение сначала добавь в `testy/zdania.json` |
| 21f-grafik-wyjatki | поле под графиком «Co zmienić w tym miesiącu?»: те же фразы только на показанный месяц (`rzParse(txt,l,miesiąc)`), список исключений `mbLst`/`mbDel` |
| 21d-grafik-dyspo | дыспо из WhatsApp: `dyRead` (кто), `dyBody` (дни, часы, «в другие дни не может»), `dyTok` (слова → знаки, словарь `DYK`), запись `dySave`, что не сходится `dyBad`; новое сообщение сначала добавь в `DYS` в тестах |
| 20b-grafik-powiad | кто ещё не знает об изменениях `pwDiff`, отправка `pwSend`, кто посмотрел `pwSn` |
| 20-grafik-ekrany (части) | какие графики составить: `zakL`; кто в этот день в другом месте: `gdzI`, `gdzC` (рамка в клетке), короткое имя места `krN` |
| 20d-grafik-razem | obie kuchnie albo obie sale w jednej tabeli: dane `razT`, obrazek `razP`, Excel `razX`, który grafik z którym `razL` |
| 20c-grafik-wersje | прежние версии графика `wrAdd`, `wrDlg`; ручные смены с `k:1` и дни с `day.k` автомат не трогает; история «кто и когда менял» `dzAdd`, `dzH` |
| 20e-grafik-raport | вкладка Raport: места по шаблону `plM`, `pusteL`, оценка `ocena`, до расчёта `raPrzed`, после `raPo`, доказанный минимум пустых мест `dowod`, короткий отдых `krotko`, Excel `raX`; расчёт на копии `probuj` |
| 20f-grafik-zastepstwo | «Ktoś nie przyjdzie»: окно `zaDlg`, поиск `zaLicz`, кто может и почему нет `zaKto`, запись `zaPut` только после подтверждения |
| 20g-grafik-warianty | варианты A/B/C: `warDlg`, `warLicz`, показатели `miary` |

Разметка `strona.html`, стили `styl.css`, график `grafik.html` (отдельный shadow DOM). Структура данных: `zrodla/README.md`.

Сервер (Supabase): `sql/baza.sql` вся структура базы, `sql/dodatek_57.sql` и `funkcje/kitchen.js` дополнение 5.7, `sql/dodatek_510.sql` и `funkcje/gazetki.js` акции из газеток, `sql/dodatek_64.sql` доступ каждого человека отдельно (`members.acc`) и бар, `sql/dodatek_72.sql` код на 7 дней, повар правит только своё и сутки, `viewer` с `acc={wyn}` = владелец ресторана без права записи (`wlP`), `sql/dodatek_78.sql` резервации для сотрудника (`rez_pull`), телефоны гостей только с доступом `tel`, отметки о звонке (`rez_mark`). Править живую базу только после «да» владельца: через коннектор Supabase, если он подключён, иначе владелец вставляет сам (Dane → «Powiadomienia na telefon»). После правки: `node zrodla/testy/sql.mjs`.

## Правила

- Кухня и бар не смешиваются: в базу пиши только через `put`/`drop`/`bulkWrite` (они добавляют отдел), прямой путь `dbx.known('products/…')` видит только кухню, для текущего отдела `dknown`. Новая переменная экрана: добавь её в `dpUi` и `dpUi0`.
- Ресторанов несколько, и каждый как отдельное государство: чужая фирма не должна узнать ничего, даже сколько ресторанов в программе. В коде, тестах и описаниях нет названий, улиц, цен и списков ни одного ресторана (тест `osobne`); общее бывает только у соединённых (`meta/settings.sis`, соединяет владелец, вписав название). Подробно: `zrodla/README.md`, «Kilka restauracji». Проверь новую функцию на пустом ресторане.
- Скрипт разрешён по хешу (CSP считает `build.js`): никаких `onclick=` в HTML, только `data-act`; тексты из базы через `esc()`.
- Репозиторий публичный: никаких настоящих цен, имён, фактур и копий базы, в тестах тоже.
- Никаких платных нейросетей: только обычный код.
- Расчёты после правки должны совпасть с прежними до гроша. Сравни стоимость всех рецептов на копии базы до и после.
- Проверь ширину телефона 390 px и роли owner, viewer, cook.
- `fold()` фонетический, для точного сравнения бери `norm()`.
- Заголовок CSP в `glowa.html`: внешние адреса заблокированы намеренно.
