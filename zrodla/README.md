# Kitchen Control, źródła

Strona to jeden plik `index.html` w katalogu głównym (GitHub Pages). Nie edytuj go ręcznie, powstaje z plików w tym katalogu:

    node zrodla/build.js          # składa index.html
    python3 zrodla/testy/test.py  # testy na zmyślonych danych (Playwright)

| Plik | Co zawiera |
| --- | --- |
| `glowa.html`, `styl.css`, `strona.html`, `skrypty.html` | nagłówek, style, układ zakładek, biblioteki |
| `grafik.html` | szablon grafiku (osobny shadow DOM, własne style) |
| `js/01…99` | program; pliki łączą się w kolejności nazw, wszystko jest w jednym zakresie |
| `../ocr/` | Tesseract (Apache 2.0) z polskim słownikiem, około 7 MB; pobiera się dopiero przy pierwszym zdjęciu |
| `sql/dodatek_v5.sql` | dodatek do bazy: grafik dla kucharzy, ochrona stawek i sprzedaży; aplikacja pokazuje go właścicielowi, dopóki nie zostanie uruchomiony |
| `testy/` | udawana baza (`stub.js`) i testy |

## Dane (tabela `docs`, klucz `ścieżka`)

`products/` produkty z historią zakupów `h:[{d,p,q,f}]`, `recipes/`, `fc/` ceny w menu, `maps/` dopasowania nazw, `items/` reguły cen, `invo/` faktury, `imap/` pamięć importu (`pid:"-"` = pomijaj zawsze), `ord/` zamówienia, `nego/`, `tick/` umowy i sprawy z dostawcą, `inv/`, `waste/`, `prod/`, `graf/ustawienia`, `graf/m-RRRR-MM`, `graf/ekipa` (bez stawek, dla kucharzy), `avail/` dostępność, `sales/RRRR-MM` sprzedaż, `meta/settings` ustawienia.

Podwyżki (`08b-sezon.js`): punkt odniesienia to `meta/base {d, at}` (data ręczna i chwila jej ustawienia). Umowa z `nego/` przesuwa go sama: każda dla swoich produktów, a od 20 pozycji dla całego dostawcy. Sezon: grupy w `SEAG`, zmiany użytkownika w `meta/settings.sea {grupa:[włączone, od, do]}`, wyjątek przy produkcie w `items/…{sea:1|0}`. Zmiana ceny poza sezonem ma `sea:true` w `events()`, `priceCost()` i `ngReal().seaB` i nie wchodzi do sum.

Zamówienia (`10b-kolejnosc.js`): osiem działów `OSEC` w kolejności obchodu magazynu, dział z nazwy i kategorii `osDef`, zmiana ręczna w `items/…{os}`, dla kucharzy w `meta/abc.s`. Gdy restauracja ma gwiazdki (`products.fav`), na liście są tylko one.

Grafik, ustawienia lokalu: `st` stanowiska `{k,n,need,end,x}`, `ty` rodzaje zmian `{k,n,c,e,f}` (`e`: `end`, `max,godz`, `flex,od,plan`, `bef,ile h`, `len,ile h`), `ru` zasady `{t:any|max|with,p,n,a,w,d,soft}`, `tpl` obsada dni pn–nd i święta.

Prawdziwych cen, nazwisk ani kopii bazy nie wolno wrzucać do repozytorium: jest publiczne.
