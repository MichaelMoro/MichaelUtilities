# EventsApp - Documentazione Tecnica Completa

## 📋 Panoramica Generale

**EventsApp** è un'applicazione full-stack per la gestione di eventi locali, composta da:
- **Backend**: ASP.NET Core 8.0 Web API con Clean Architecture
- **Frontend**: Angular 18 con Angular Material
- **Database**: PostgreSQL con Entity Framework Core

L'applicazione permette agli utenti di scoprire, creare e partecipare a eventi nella propria zona, gestire amicizie, recensire eventi e ricevere notifiche.

---

## 🏗️ Architettura

### Clean Architecture (Backend)

```
src/
├── EventsApp.Domain/          # Entità, Enum, Eccezioni (nessuna dipendenza)
├── EventsApp.Application/     # DTOs, Interfacce, Validators
├── EventsApp.Infrastructure/  # EF Core, Identity, Servizi esterni
└── EventsApp.API/             # Controllers, Middleware, Configurazione
```

### Frontend Structure

```
frontend/events-app-angular/src/app/
├── core/                      # Servizi, Guards, Interceptors, Models
│   ├── guards/
│   ├── interceptors/
│   ├── models/
│   └── services/
├── features/                  # Feature modules (lazy-loaded)
│   ├── auth/
│   ├── events/
│   ├── venues/
│   ├── friends/
│   ├── profile/
│   └── notifications/
└── shared/                    # Componenti riutilizzabili
    ├── components/
    └── navbar/
```

---

## 📊 Modello Dati

### Entità Principali

| Entità | Descrizione |
|--------|-------------|
| `ApplicationUser` | Utente (estende IdentityUser) |
| `Event` | Evento con titolo, date, venue, categoria |
| `Venue` | Locale/luogo con coordinate geografiche |
| `EventParticipation` | Partecipazione utente-evento |
| `Friendship` | Relazione amicizia tra utenti |
| `Notification` | Notifica per l'utente |
| `Review` | Recensione evento |
| `RefreshToken` | Token per refresh JWT |

### Diagramma Relazioni

```
ApplicationUser (1) ──────── (N) Event (creatore)
ApplicationUser (1) ──────── (N) Venue (proprietario)
ApplicationUser (N) ──────── (N) Event (via EventParticipation)
ApplicationUser (N) ──────── (N) ApplicationUser (via Friendship)
Event (1) ──────── (N) Review
Event (N) ──────── (1) Venue
```

### Enumerazioni

```csharp
EventStatus: Draft, Published, Cancelled, Completed
ParticipationStatus: Interested, Going, NotGoing
NotificationType: FriendRequest, FriendRequestAccepted, FriendEventParticipation, NewEvent, EventUpdate
UserRole: User, Local, Admin
```

---

## 🔐 Autenticazione e Autorizzazione

### Sistema JWT
- **Access Token**: Durata 60 minuti
- **Refresh Token**: Durata 30 giorni, rotazione automatica
- **Claims**: NameIdentifier, Email, GivenName, Surname, Role

### Ruoli
| Ruolo | Permessi |
|-------|----------|
| `User` | Partecipare eventi, recensire, amicizie |
| `Local` | + Creare venue e eventi |
| `Admin` | + Accesso completo |

### Policy Password
- Minimo 8 caratteri
- Maiuscola, minuscola, numero, carattere speciale
- 4 caratteri unici
- Validazione password comuni

---

## 🌐 API Endpoints

### Auth (`/api/auth`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| POST | `/register` | Registrazione utente |
| POST | `/login` | Login |
| POST | `/refresh` | Refresh token |
| POST | `/revoke` | Logout (revoca token) |
| GET | `/profile` | Profilo utente |
| PUT | `/profile` | Aggiorna profilo |

### Events (`/api/events`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| GET | `/` | Lista eventi (con filtri) |
| GET | `/{id}` | Dettaglio evento |
| POST | `/` | Crea evento (Local/Admin) |
| PUT | `/{id}` | Modifica evento |
| DELETE | `/{id}` | Elimina evento (soft delete) |
| GET | `/my-events` | Eventi creati dall'utente |
| GET | `/cities` | Città disponibili |
| GET | `/categories` | Categorie |
| GET | `/{id}/stats` | Statistiche evento |
| GET | `/{id}/participants` | Partecipanti |

### Venues (`/api/venues`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| GET | `/` | Lista venue |
| GET | `/{id}` | Dettaglio venue |
| POST | `/` | Crea venue |
| PUT | `/{id}` | Modifica venue |
| DELETE | `/{id}` | Elimina venue |
| GET | `/my-venues` | Venue dell'utente |

### Participations (`/api/participations`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| POST | `/` | Partecipa a evento |
| DELETE | `/{eventId}` | Rimuovi partecipazione |
| GET | `/event/{eventId}` | Partecipazioni evento |
| GET | `/user` | Partecipazioni utente |

### Friendships (`/api/friendships`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| POST | `/` | Invia richiesta amicizia |
| PUT | `/{id}/accept` | Accetta richiesta |
| DELETE | `/{id}` | Rimuovi amicizia |
| GET | `/my-friends` | Lista amici |
| GET | `/pending-requests` | Richieste pendenti |
| GET | `/friends-events` | Eventi degli amici |
| GET | `/search` | Cerca utenti |

### Reviews (`/api/reviews`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| GET | `/event/{eventId}` | Recensioni evento |
| POST | `/` | Crea recensione |
| PUT | `/{id}` | Modifica recensione |
| DELETE | `/{id}` | Elimina recensione |

### Notifications (`/api/notifications`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| GET | `/` | Lista notifiche |
| GET | `/unread-count` | Conteggio non lette |
| PUT | `/{id}/mark-read` | Segna come letta |
| PUT | `/mark-all-read` | Segna tutte come lette |
| DELETE | `/{id}` | Elimina notifica |

### Upload (`/api/upload`)
| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| POST | `/event` | Upload immagine evento |
| POST | `/venue` | Upload immagine venue |
| POST | `/user` | Upload immagine profilo |
| DELETE | `/` | Elimina immagine |

---

## 🛡️ Sicurezza

### Rate Limiting
| Policy | Limite | Finestra |
|--------|--------|----------|
| `login` | 5 req | 1 min |
| `register` | 3 req | 1 min |
| `upload` | 10 req | 1 min |
| `authenticated` | 60 req | 1 min |
| `public` | 100 req | 1 min |

### Altre Misure
- **Sanitizzazione XSS**: HtmlEncoder su tutti i campi testo
- **Validazione Input**: Data Annotations + ValidationFilter
- **CORS**: Configurato per localhost:4200
- **Soft Delete**: Nessun dato eliminato fisicamente
- **Magic Bytes Validation**: Verifica tipo reale file upload
- **Account Lockout**: 5 tentativi falliti = blocco 10 min

---

## 🎨 Frontend

### Tecnologie
- Angular 18 (Standalone Components)
- Angular Material 18
- Leaflet (mappe)
- RxJS
- @auth0/angular-jwt

### Servizi Principali
| Servizio | Responsabilità |
|----------|----------------|
| `AuthService` | Autenticazione, token management |
| `EventService` | CRUD eventi |
| `VenueService` | CRUD venue |
| `ParticipationService` | Gestione partecipazioni |
| `FriendshipService` | Gestione amicizie |
| `NotificationService` | Notifiche |
| `ReviewService` | Recensioni |
| `ToastService` | Notifiche UI |
| `DialogService` | Dialog conferma |

### Routing (Lazy Loading)
```typescript
/events              → EventListComponent
/events/:id          → EventDetailComponent
/events/create       → EventCreateComponent (auth)
/events/edit/:id     → EventEditComponent (auth)
/venues/:id          → VenueDetailComponent
/venues/create       → VenueCreateComponent (auth)
/friends             → FriendsListComponent (auth)
/profile             → ProfileComponent (auth)
/notifications       → NotificationListComponent (auth)
/login               → LoginComponent
/register            → RegisterComponent
/events-map          → EventsMapComponent
```

---

## 🔧 Configurazione

### Backend (appsettings.json)
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Database=EventsAppDb;Username=postgres;Password=***"
  },
  "JwtSettings": {
    "Secret": "your-super-secret-key-minimum-32-characters",
    "Issuer": "EventsAppAPI",
    "Audience": "EventsAppClient",
    "ExpiryInMinutes": 60
  }
}
```

### Frontend (environment.ts)
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api'
};
```

---

## 📦 Dipendenze

### Backend (.NET 8)
- Microsoft.AspNetCore.Identity.EntityFrameworkCore
- Microsoft.EntityFrameworkCore.Design
- Npgsql.EntityFrameworkCore.PostgreSQL
- Microsoft.AspNetCore.Authentication.JwtBearer
- Serilog.AspNetCore
- Swashbuckle.AspNetCore

### Frontend (Angular 18)
- @angular/material ^18.2.14
- @asymmetrik/ngx-leaflet ^18.0.1
- @auth0/angular-jwt ^5.2.0
- leaflet ^1.9.4
- jwt-decode ^4.0.0

---

## 🚀 Flussi Principali

### 1. Registrazione e Login
```
User → Register → CreateUser → AssignRole → GenerateJWT → SaveRefreshToken → Return Tokens
User → Login → ValidateCredentials → GenerateJWT → SaveRefreshToken → Return Tokens
```

### 2. Creazione Evento
```
Local → CreateEvent → ValidateVenueOwnership → SanitizeInput → SaveEvent → Return EventId
```

### 3. Partecipazione Evento
```
User → Participate → CheckEventExists → CreateOrUpdateParticipation → NotifyFriends
```

### 4. Richiesta Amicizia
```
User → SendRequest → CheckNotSelf → CheckNotExists → CreateFriendship → NotifyAddressee
Addressee → Accept → UpdateFriendship → NotifyRequester
```

---

## ⚠️ Punti Critici e Miglioramenti Necessari

### Backend
1. **Codice duplicato**: `GetCurrentUserId()` ripetuto in ogni controller
2. **Query N+1**: Alcune query con subquery inefficienti (es. GetEventParticipants)
3. **Mancanza Repository Pattern**: Accesso diretto a DbContext nei controller
4. **Secrets in appsettings**: Password DB e JWT secret in chiaro
5. **CORS hardcoded**: Solo localhost:4200
6. **Mancanza Unit Tests**: Nessun test presente
7. **Logging incompleto**: Manca logging strutturato per audit

### Frontend
1. **Mancanza Error Handling centralizzato**: Gestione errori sparsa
2. **Mancanza Loading States**: Alcuni componenti senza skeleton
3. **Mancanza PWA**: Non configurato come Progressive Web App
4. **Bundle Size**: Potenziale ottimizzazione con tree-shaking
5. **Accessibilità**: ARIA labels incompleti
6. **Internazionalizzazione**: Testi hardcoded in italiano

### Sicurezza
1. **HTTPS non forzato**: Manca HSTS
2. **Storage locale immagini**: Vulnerabile, meglio cloud storage
3. **Mancanza CSRF**: Non implementato (mitigato da JWT)
4. **Audit Log**: Manca tracciamento azioni sensibili

---

## 📱 Preparazione Mobile

### Raccomandazione: Capacitor
Angular + Capacitor è la scelta ottimale per questo progetto:
- Riutilizzo codice Angular esistente
- Accesso a API native (camera, geolocation, push notifications)
- Build iOS e Android da singola codebase

### Modifiche Necessarie
1. Installare `@capacitor/core` e `@capacitor/cli`
2. Configurare `capacitor.config.ts`
3. Ottimizzare viewport e touch targets
4. Implementare offline-first con Service Worker
5. Gestire deep linking
6. Configurare push notifications

---

## 📈 Roadmap Futura

### Fase 1 - Stabilizzazione
- [ ] Aggiungere unit tests (backend + frontend)
- [ ] Implementare repository pattern
- [ ] Centralizzare gestione errori
- [ ] Configurare CI/CD

### Fase 2 - Sicurezza
- [ ] Migrare secrets a Azure Key Vault / AWS Secrets Manager
- [ ] Implementare HTTPS + HSTS
- [ ] Aggiungere audit logging
- [ ] Migrare immagini a cloud storage (S3/Azure Blob)

### Fase 3 - Mobile
- [ ] Integrare Capacitor
- [ ] Implementare push notifications
- [ ] Ottimizzare UI per touch
- [ ] Aggiungere offline support

### Fase 4 - Scalabilità
- [ ] Implementare caching (Redis)
- [ ] Aggiungere paginazione server-side
- [ ] Implementare SignalR per real-time
- [ ] Containerizzare con Docker

---

## 🛠️ Comandi Utili

### Backend
```bash
# Run API
cd src/EventsApp.API
dotnet run

# Migrations
dotnet ef migrations add <Name> -p ../EventsApp.Infrastructure -s .
dotnet ef database update -p ../EventsApp.Infrastructure -s .
```

### Frontend
```bash
# Development
cd frontend/events-app-angular
npm start

# Build Production
npm run build -- --configuration production

# Test
npm test
```

---

*Documentazione generata automaticamente - Ultimo aggiornamento: Maggio 2026*
