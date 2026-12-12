# Funzionalità dell'App Events

Questa documentazione descrive le funzionalità attualmente implementate nel progetto EventsApp, un'applicazione per la gestione di eventi locali. Il progetto è composto da un backend API in .NET 8.0 e un frontend in Angular 18.

## Architettura e Tecnologie

### Backend (.NET 8.0 Web API)
- **Framework**: ASP.NET Core 8.0
- **Database**: Entity Framework Core con SQL Server (presumibilmente, basato su EF)
- **Autenticazione**: JWT + Refresh Tokens, Identity con ruoli (Admin, Local, User)
- **Logging**: Serilog (console e file)
- **Sicurezza**: Rate limiting, CORS, sanitizzazione input, validazione
- **Documentazione**: Swagger/OpenAPI

### Frontend (Angular 18)
- **Framework**: Angular 18 con Angular Material
- **Mappe**: Leaflet per visualizzazione geografica
- **Autenticazione**: JWT handling con @auth0/angular-jwt
- **UI**: Angular Material per componenti moderni

## Funzionalità Implementate

### 1. Autenticazione e Gestione Utenti
- **Registrazione**: Creazione account con email, password, nome, cognome, città. Ruoli: User o Local.
- **Login**: Accesso con email/password, generazione token JWT e refresh token.
- **Refresh Token**: Rotazione token per sicurezza.
- **Revoca Token**: Logout sicuro.
- **Profilo Utente**:
  - Aggiornamento profilo (nome, cognome, città, immagine profilo)
  - Recupero profilo con ruoli
- **Ruoli**:
  - **User**: Partecipante agli eventi
  - **Local**: Proprietario di venue, può creare eventi
  - **Admin**: Amministrazione completa

### 2. Gestione Venue (Luoghi)
- **Creazione Venue**: Solo utenti autenticati possono creare venue (diventano proprietari).
- **Aggiornamento Venue**: Solo il proprietario può modificare il proprio venue.
- **Eliminazione Venue**: Soft delete, solo proprietario.
- **Visualizzazione Venue**:
  - Lista venue pubblici
  - Dettagli venue con eventi futuri e passati
- **Campi Venue**: Nome, descrizione, indirizzo, città, CAP, latitudine/longitudine, telefono, sito web, logo URL, proprietario.

### 3. Gestione Eventi
- **Creazione Eventi**: Solo Local/Admin possono creare eventi nel proprio venue.
- **Aggiornamento Eventi**: Solo il creatore può modificare.
- **Eliminazione Eventi**: Soft delete, solo creatore.
- **Visualizzazione Eventi**:
  - Lista eventi con filtri: ricerca testuale, città, categoria, date inizio/fine
  - Dettagli singolo evento
  - Eventi personali (my-events)
  - Statistiche: partecipanti totali, going/interested/not going, posti disponibili
  - Partecipanti evento
- **Campi Evento**: Titolo, descrizione, data inizio/fine, stato (Draft/Published/Cancelled), immagine URL, max partecipanti, prezzo, categoria, venue.
- **Filtri Pubblici**: Città e categorie disponibili.
- **Partecipazione**: Vedere eventi futuri per default, ricerca su titolo/descrizione/venue.

### 4. Partecipazioni agli Eventi
- **Partecipare**: Utenti possono esprimere interesse (Going/Interested/NotGoing) per eventi.
- **Rimuovere Partecipazione**: Solo per eventi futuri.
- **Visualizzazione Partecipazioni**:
  - Per evento: lista partecipazioni con status
  - Per utente: lista eventi a cui partecipa con dettagli evento e venue

### 5. Sistema di Amicizie
- **Invio Richiesta Amicizia**: Inviare richiesta a un altro utente.
- **Accettare/Rifiutare**: Gestire richieste ricevute.
- **Notifiche Amicizia**: Notifiche per richieste, accettazioni, partecipazione amici a eventi.
- **Visualizzazione Amici**: Lista amici, richieste pendenti.

### 6. Recensioni
- **Gestione Recensioni**: CRUD per recensioni su eventi/venue (da implementare completamente basato su ReviewsController).

### 7. Notifiche
- **Sistema Notifiche**: Creazione notifiche per eventi amicizia, partecipazione eventi amici.
- **Tipi Notifica**: FriendRequest, FriendAccepted, EventParticipation.

### 8. Upload Immagini
- **Upload**: Servizio per upload immagini (probabilmente per profili, eventi, venue) basato su UploadController.

### 9. Altri Endpoint
- **Test Controller**: Endpoint di test.
- **Users Controller**: Probabilmente ricerca utenti, gestione profilo (da verificare).

## Sicurezza e Best Practices
- **Rate Limiting**: Diversi livelli per endpoint pubblici e autenticati.
- **Sanitizzazione Input**: Prevenzione XSS con servizio sanitizer.
- **Validazione**: Filtri di validazione automatici.
- **Gestione Errori**: Global exception handler con dettagli appropriati.
- **Soft Delete**: Per eventi, venue, partecipazioni, amicizie.
- **Logging**: Serilog per monitoraggio.
- **CORS**: Configurato per localhost:4200 (sviluppo).

## Funzionalità Mancanti (Post-Deploy)
- **HTTPS + HSTS**: Configurazione SSL e HSTS per produzione.
- **Storage Immagini su Cloud**: Sostituzione upload locale con servizio cloud (es. AWS S3, Azure Blob).
- **Secrets Management**: Gestione sicura segreti (API keys, connection strings) con servizi come Azure Key Vault.
- **CORS Dominio Reale**: Aggiornamento CORS per dominio di produzione invece di localhost.

## Note Architetturali
- **Clean Architecture**: Separazione in Domain, Application, Infrastructure, API.
- **Entity Framework**: Con query ottimizzate, includes per relazioni.
- **Identity**: Gestione utenti con ASP.NET Identity.
- **JWT**: Token con claims per ruoli.
- **Mappe**: Integrazione Leaflet per visualizzazione venue/eventi geografici.
