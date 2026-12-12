# 2Night — Guida avvio applicazione

## Prerequisiti

| Strumento | Versione minima | Note |
|---|---|---|
| .NET SDK | 8.0 | `dotnet --version` |
| Node.js | 18+ | `node -v` |
| PostgreSQL | 15+ | Server locale attivo |
| pgAdmin | qualsiasi | Per gestire il DB |

---

## 1. Database (prima volta sola)

Apri **pgAdmin** oppure esegui da terminale:

```sql
-- In psql o pgAdmin Query Tool
CREATE DATABASE "EventsAppDb";
```

Poi applica le migration EF Core per creare tutte le tabelle:

```bash
cd "EventApp/src/EventsApp.API"
dotnet ef database update --project "../EventsApp.Infrastructure/EventsApp.Infrastructure.csproj"
```

> Se `dotnet ef` non e' installato:
> ```bash
> dotnet tool install --global dotnet-ef
> ```

---

## 2. Backend (API .NET)

Apri un terminale e lascialo aperto:

```bash
cd "C:\Users\michael.moro\Desktop\PERSONAL_CHATGPT\MichaelUtilitiesApps\EventApp\src\EventsApp.API"
dotnet run
```

Il backend si avvia su: **`http://localhost:5138`**

> I warning su AutoMapper e shadow FK su Friendship sono noti e non bloccanti.

---

## 3. Frontend

### Modalita' sviluppo (consigliata) — live reload automatico

Apri un secondo terminale e lascialo aperto:

```bash
cd "C:\Users\michael.moro\Desktop\PERSONAL_CHATGPT\MichaelUtilitiesApps\EventApp\frontend\events-app-angular"
npx ng serve
```

Apri nel browser: **`http://localhost:4200`**

Ogni modifica ai file `.ts`, `.html`, `.scss` viene ricompilata e il browser si aggiorna automaticamente. Nessun rebuild manuale necessario.

---

### Modalita' produzione — build statica + file server

Usa questa modalita' per testare la build finale o per servire l'app senza Node attivo.

**Step A — Rebuild:**

```bash
cd "C:\Users\michael.moro\Desktop\PERSONAL_CHATGPT\MichaelUtilitiesApps\EventApp\frontend\events-app-angular"
MSYS_NO_PATHCONV=1 npx ng build --base-href "/eventapp/frontend/events-app-angular/dist/events-app-angular/"
```

> `MSYS_NO_PATHCONV=1` e' necessario su Git Bash per evitare che il path venga convertito in un path assoluto Windows (causava pagina bianca).

**Step B — Avvia file server:**

```bash
cd "C:\Users\michael.moro\Desktop\PERSONAL_CHATGPT\MichaelUtilitiesApps"
python -m http.server 5500
```

**Step C — Apri nel browser:**

```
http://localhost:5500/eventapp/frontend/events-app-angular/dist/events-app-angular/index.html
```

---

## Riepilogo porte

| Servizio | URL | Quando |
|---|---|---|
| Backend API | `http://localhost:5138` | sempre |
| Frontend dev | `http://localhost:4200` | `ng serve` |
| Frontend prod | `http://localhost:5500/eventapp/frontend/events-app-angular/dist/events-app-angular/index.html` | file server Python |

---

## Struttura cartelle

```
EventApp/
├── Docs/               <- questa cartella (tutta la documentazione)
├── frontend/
│   └── events-app-angular/
│       ├── src/        <- sorgenti Angular (modificare qui)
│       └── dist/       <- build compilata (servita dal file server)
└── src/                <- backend .NET
    ├── EventsApp.API/
    ├── EventsApp.Application/
    ├── EventsApp.Domain/
    └── EventsApp.Infrastructure/
```
