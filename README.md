# omp-pstack

Lokalna integracja OMP z oryginalnym poteto-mode z [backnotprop/pstack](https://github.com/backnotprop/pstack).

## Instalacja

Wymaga OMP, skilla w ~/.agents/skills/poteto-mode, Python 3.9+, Bash, Git, jq, rg i gh do odczytu PR. Uruchom `./install.sh` i otwórz nową sesję OMP. Instalator tworzy dowiązania do tego repozytorium i nie nadpisuje istniejących plików.

## Użycie

- `/pstack on` włącza instrukcje dla głównego agenta na bieżącej gałęzi sesji. Stan zapisuje się wraz z sesją.
- `/pstack status` pokazuje stan. `/pstack off` wyłącza dodawanie instrukcji od kolejnego pytania.
- `omp-pstack-audit -b HEAD .` sprawdza worktree względem HEAD. Bez -b bazą jest domyślna gałąź origin. Oryginalny skrypt może wykonać fetch i odczytać PR przez gh.

Rozszerzenie wskazuje agentowi komendę audytu w instrukcji. Bezpośrednie uruchomienie skryptu upstream omija integrację. Wynik nie upoważnia do usuwania katalogów. Osobno sprawdź aktywne i przypięte sesje.

Audyt odczytuje nagłówki sesji w ~/.omp/agent/sessions (zmienna OMP_SESSIONS_DIR pozwala wybrać inny katalog). W sesjach projektu sprawdza również bezwzględne ścieżki worktree. Używa czasu modyfikacji pliku sesji. Wzmianka jest wskazówką i może być przypadkowa. Sesje niezapisane i ścieżki względne mogą zostać pominięte.

## Testy

`bash tests/test.sh` tworzy tymczasowe repozytorium i oddzielny profil testowy.
