# TASK.md — Notatki z procesu

## Narzędzia AI

Użyłem **Claude Code** (Anthropic) — agenta CLI z dostępem do systemu plików i terminala. Działał na bazie profilu `agents/frontend.md`, który ustawiał go jako specjalistę od frontendu, ale w praktyce traktuję go jak szybkiego seniora do pair-programmingu: zaproponuj podejście, wygeneruj boilerplate, a ja weryfikuję i koryguję.

---

## Przebieg pracy

### Zadanie 1 — Refaktoryzacja

Zacząłem od przeczytania wszystkich czterech komponentów przed napisaniem czegokolwiek. Chciałem zobaczyć pełny zakres problemu, nie leczyć pierwszego miejsca jakie znajdę. Okazało się, że duplikacja jest literalna — `fmtTime` skopiowane bajt w bajt w trzech miejscach, `TYPE_LABELS` i `TYPE_COLORS` to dwie połowy tej samej konfiguracji żyjące w różnych plikach.

**1a / 1b** — klasyczne wydzielenie do modułów. Jedyna nieoczywista decyzja: czy `TYPE_LABELS` w `types.js` ma sens po tym, jak etykiety trafiają do plików JSON przy i18n? Zostawiłem je — mapa kluczy typów jest przydatna programistycznie (np. do walidacji), a usunięcie jej byłoby nadmierną reakcją na i18n, które akurat dotyczy warstwy wyświetlania.

**1c — i18n** — wybrałem `vue-i18n` v9 z `legacy: false`, bo to oficjalnie rekomendowana biblioteka dla Vue 3 i jedyna z sensownym wsparciem dla Composition API bez dodatkowych warstw. Żadna alternatywa nie miała sensu w tym kontekście.

Pluralizacja polska ma cztery formy CLDR (one/few/many/other), których domyślna logika vue-i18n nie obsługuje poprawnie — biblioteka zakłada proste anglosaskie reguły. Napisałem własną `pluralRules.pl` w `createI18n`. Kilka kluczy (`parts_count`) ma szczęśliwie zbieżne formy dla few i many w polskim, więc wystarczyły dwa warianty; dla pozostałych (`source_files`, liczniki, wyniki wyszukiwania) potrzeba pełnych trzech.

Przełącznik EN/PL opiera się na reaktywnym `locale` z `useI18n()` — zmiana języka to jedna linia, bez przeładowania strony.

---

### Zadanie 2 — Najkrótsza ścieżka (BFS)

Kilka rzeczy wymagało uwagi:

**Mutacja force-graph** — biblioteka po inicjalizacji zastępuje pola `source` i `target` w obiektach krawędzi referencjami do węzłów zamiast stringami. Helper `slugOf()` rozwiązuje oba przypadki. Bez tego BFS cicho buduje błędną listę sąsiedztwa.

**Identyfikacja krawędzi** — klucz `[a, b].sort().join('|')` gwarantuje spójność niezależnie od kierunku krawędzi w danych. Bez sortowania ten sam edge trafia pod różne klucze w zależności od tego, który koniec jest "source".

**Reaktywność renderera** — pierwotna implementacja miała bug: force-graph domyślnie (`autoPauseRedraw: true`) zatrzymuje pętlę canvas po ustabilizowaniu symulacji fizycznej. Oznacza to, że zmiany reaktywnych refów (`pathMode`, `pathNodes`, `pathLinks`) nie były odbierane przez funkcje rysujące — wisiały w powietrzu. Bug ujawnił się przy wielokrotnym klikaniu przycisku "Path" i przy przełączaniu po wcześniejszym otwarciu sidebara w ramach testów manualnych. Naprawka to jedna linia: `.autoPauseRedraw(false)`. W przypadku tak małego grafu (16 węzłów) nieustanna pętla canvas nie robi różnicy dla CPU.

**UX kliknięcia** — po wyznaczeniu ścieżki kolejne kliknięcie resetuje wybór i ustawia nowy `pathStart`, zamiast wymagać ręcznego wyjścia z trybu. Naturalniejsza pętla pracy przy przeglądaniu wielu par węzłów.

---

### Zadanie 3 — Wyszukiwanie

Input widoczny tylko w zakładce Graf. Dopasowanie wyliczane w `nodeCanvasObject` przez `node.title.toLowerCase().includes(...)` — canvas i tak rysuje każdy węzeł co klatkę, więc nie ma potrzeby dodatkowego computed.

Licznik dopasowań emitowany przez `Graph.vue` eventem po zmianie `filterQuery` i łapany w `App.vue`. Obliczany raz na zmianę zapytania, nie co klatkę rysowania.

Skróty: `/` skupia focus na inpucie (tylko jeśli jesteśmy w zakładce Graf i focus nie jest już w innym inpucie), `Escape` czyści.

---

### Testy
**Dlaczego w ogóle testy?** Trzy powody, które były konkretne, nie zasadnicze:

1. `fmtTime` istniał w trzech kopiach — po wydzieleniu do modułu każda regresja uderza wszędzie naraz. Test chroni tę granicę.

2. BFS ma kilka przypadków brzegowych, które łatwo zepsuć przy modyfikacji: start równy końcowi, graf rozłączny, przechodzenie krawędzi w obu kierunkach. Weryfikacja manualna każdego z nich za każdym razem to strata czasu.

3. Sama ekstrakcja BFS do `bfs.js` nie była podyktowana testami — algorytm grafowy zakotwiczony w instancji biblioteki wizualizacyjnej, czytający jej wewnętrzny stan i mutujący cztery reaktywne refy to zbyt wiele odpowiedzialności w jednym miejscu. Wydzielenie `findPath()` jako czystej funkcji `(links, start, end) → result | null` było słuszne samo w sobie. To, że tę funkcję można teraz testować bez montowania komponentu ani mockowania force-graph, jest konsekwencją, nie przyczyną.

Komponentów nie testuję — wymagałoby to `@vue/test-utils`, jsdom i mockowania force-graph/canvas. Nakład nieproporcjonalny do wartości przy tak małej aplikacji; logika biznesowa i tak siedzi w czystych utilsach.

---

## Refleksje na temat pracy z AI

**Co działało dobrze:** Agent trzymał styl istniejącego kodu — brak komentarzy opisujących co robi kod, spójna konwencja nazewnictwa, `??=` w miejscach gdzie pasuje. Sam też złapał, że `t(key, string)` to nieprawidłowe wywołanie w vue-i18n v9 (drugi argument to liczba lub obiekt, nie string), zanim zdążyłem to przejrzeć.

**Co wymagało korekty:** Bug z `autoPauseRedraw` wymagał zewnętrznego zgłoszenia — agent nie przetestował scenariusza "wróć do trybu Path po ustabilizowaniu grafu". To typowy blind spot generowania kodu bez środowiska uruchomieniowego. Warto traktować każdą niestandardową integrację z biblioteką (szczególnie canvas/WebGL) jako obszar wymagający ręcznego przetestowania, niezależnie od pewności agenta.

**Ogólna ocena:** Użyteczne narzędzie do boilerplate'u, refaktoryzacji i szybkiego prototypowania algorytmów. Nie zastępuje przejrzenia kodu ani interakcji z działającą aplikacją.

---

## Dodane biblioteki

| Biblioteka | Powód |
|---|---|
| `vue-i18n@9` | Oficjalny standard i18n dla Vue 3; Composition API, reaktywny `locale`, system reguł pluralizacji |
| `vitest` (dev) | Zero-config przy Vite; te same transformy co produkcja, wystarczy dodać `test:` do konfiguracji |


## Proces

Mój workflow w przypadku tak jasnej instrukcji z README był bardzo uproszczony. Przejrzenie kodu, import agenta (jestem aktualnie na wsi bez swojego standardowego workstation :D ), 1 krótki prompt => weryfikacja manualna => poprawki ręczne => kolejny prompt do utworzenia testów i zacommitowania zmian.

Side note odnośnie readability - nie zmieniałem tego jak Twój agent wygenerował kod bez bracketów i nie kazałem poprawiać tego swojemu. Natomiast warto też trzymać takie konwencje w rulesach systemowych dla agentów. (Abbreviations, brackets etc)
