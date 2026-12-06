# InstaGrowth AI

Prywatny panel do analizy eksportu danych Instagrama. Archiwum ZIP jest analizowane lokalnie w przeglądarce i nie jest wysyłane na serwer.

## Funkcje
- Import archiwum ZIP z Instagrama w formacie JSON
- Porównanie followers i following
- Lista kont bez wzajemnej obserwacji
- Wyszukiwanie i eksport CSV
- Historia importów i lokalne przechowywanie danych
- Responsywny ciemny interfejs

## Uruchomienie
```bash
npm install
npm run dev
```
Otwórz http://localhost:3000.

## Wdrożenie
Zaimportuj repozytorium na Vercel. Framework: Next.js; Build: `npm run build`; Install: `npm install`.

W eksporcie Instagrama wybierz format JSON. Aplikacja potrzebuje plików `followers_1.json` (lub `followers.json`) oraz `following.json`.

Aplikacja nie loguje się do Instagrama, nie wykonuje automatycznych follow/unfollow i nie jest powiązana z Meta.
