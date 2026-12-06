# InstaGrowth AI 2.0

Prywatny panel do analizy list obserwujących i obserwowanych z eksportu danych Instagrama. Dane są przetwarzane lokalnie w przeglądarce. Aplikacja nie wymaga hasła, cookies ani tokenu Instagrama.

## Funkcje

- Import archiwum ZIP Instagrama w formacie JSON.
- Obsługa wielu plików `followers_1.json`, `followers_2.json` itd. oraz `followers.json`.
- Analiza wzajemnych obserwacji, obserwujących i obserwowanych.
- Wyszukiwanie nazw użytkowników na listach.
- Eksport list do CSV.
- Sekcja Kandydaci: dodawanie pojedynczych lub wielu nazw, usuwanie duplikatów, notatki, statusy, otwieranie profili i eksport CSV.
- Historia ostatnich importów.
- Przeciąganie archiwum ZIP do okna aplikacji.
- Lokalne przechowywanie danych w `localStorage`.

## Uruchomienie lokalne

Wymagany Node.js 18.18 lub nowszy.

```bash
npm install
npm run dev
```

Otwórz http://localhost:3000.

## Wdrożenie na Vercel

1. Wgraj zawartość repozytorium na GitHub.
2. W Vercel wybierz **Add New → Project** i zaimportuj repozytorium.
3. Ustaw framework **Next.js** oraz komendę budowania `npm run build`.
4. Wybierz **Deploy**. Nie są wymagane zmienne środowiskowe.

## Import danych

W Instagramie otwórz Centrum kont → Twoje informacje i uprawnienia → Pobierz swoje informacje. Wybierz profil, format JSON i zakres obejmujący obserwujących i obserwowanych. W aplikacji wybierz pobrane archiwum ZIP.

## Prywatność i ograniczenia

- ZIP jest odczytywany w przeglądarce; nie jest wysyłany na serwer aplikacji.
- Wyniki i kandydaci są zapisywani w `localStorage` tej przeglądarki.
- Nie podawaj aplikacji hasła, cookies ani tokenów Instagrama.
- Aplikacja nie wykonuje automatycznego follow/unfollow ani nie wysyła wiadomości.
- Sekcja Kandydaci służy do ręcznego porządkowania nazw i otwierania profili.
- Dane z eksportu odzwierciedlają moment jego utworzenia. Ponowny eksport odświeża analizę.
