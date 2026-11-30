# UC_AUTH_02 Effettuare il login e UC_AUTH_05 Effettuare il logout — category partition e casi di test

<!-- Paragrafo 4.7 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR.
     Il RAD non contiene la descrizione testuale di UC_AUTH_02 e UC_AUTH_05 (compaiono solo in UCD_AUTH_01):
     categorie ed esiti derivano dai requisiti RF_AUTH_03–06, RF_ADM_05, RNF_LEG_2 e da docs/api/account.md. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | AccountService: accedi(email, password) (`POST /api/auth/login`) ed esci(token) (`POST /api/auth/logout`); middleware di autenticazione (scadenza della sessione); voce «Esci» del menu (MenuRuolo, L5). |
| Casi d'uso | UC_AUTH_02 Effettuare il login, UC_AUTH_05 Effettuare il logout (UCD_AUTH_01) |
| Requisiti coperti | RF_AUTH_03, RF_AUTH_04, RF_AUTH_05, RF_AUTH_06, RF_ADM_05, RNF_LEG_2 |
| Responsabile | Giovanni Scarico, Michele Vitiello |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Operazione | Tipo | accesso [property Accesso] · disconnessione dall'API · disconnessione dal menu [single] |
| E-mail e password | Corrispondenza con un account | corrispondono [if Accesso] · e-mail non registrata [if Accesso] [error] · password errata [if Accesso] [error] |
| Account (ambiente) | Stato (SCD_CP_01) | «Attivo» [if Accesso] · «In attesa di verifica» [if Accesso] [error] · «Eliminato» [if Accesso] [error] |
| Account (ambiente) | Tipo | Membro [if Accesso] · Amministratore [if Accesso] [single] |
| Sessione (ambiente) | Inattività dall'ultima richiesta | 29 minuti · 31 minuti [error] |

Con i vincoli si ottengono 10 test frame: 5 di errore, 2 singoli e 3 combinazioni (accesso del Membro con sessione appena aperta, disconnessione dall'API, sessione inattiva da 29 minuti).

## Test frame

| Frame | Scelte | Esito atteso (dai requisiti) |
|---|---|---|
| TF01 | password errata | Errato: accesso negato (401 `CREDENZIALI_NON_VALIDE`) con il messaggio generico (RF_AUTH_06). |
| TF02 | credenziali corrette, account «In attesa di verifica» | Errato: accesso negato (403 `ACCOUNT_NON_ATTIVO`); nessuna sessione. |
| TF03 | credenziali corrette, account «Eliminato» | Errato: accesso negato (403 `ACCOUNT_NON_ATTIVO`); nessuna sessione. |
| TF04 | accesso, Membro, account «Attivo» | Corretto: accesso consentito; utente corrente con ruolo e cookie di sessione httpOnly (RF_AUTH_03). |
| TF05 | accesso, Amministratore, account «Attivo» | Corretto: accesso con lo stesso endpoint; ruolo «Amministratore», Membro e organizzazione assenti (RF_ADM_05). |
| TF06 | disconnessione dall'API | Corretto: sessione eliminata; le API protette rispondono 401 (RF_AUTH_04). |
| TF07 | disconnessione dal menu | Corretto: dopo «Esci» compare la pagina iniziale con le voci del visitatore (RF_AUTH_05). |
| TF08 | sessione inattiva da 31 minuti | Errato: le API protette rispondono 401 `NON_AUTENTICATO` (RNF_LEG_2). |
| TF09 | e-mail non registrata | Errato: accesso negato (401 `CREDENZIALI_NON_VALIDE`) con lo stesso messaggio di TF01 (RF_AUTH_06). |
| TF10 | sessione inattiva da 29 minuti | Corretto: la sessione è ancora valida; l'API protetta risponde 200 (lato valido del limite di RNF_LEG_2). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_AUTH_02.01 | Account di Anna Bianchi «Attivo»; login con anna.bianchi@studenti.unisa.it e una password errata. | 401 `CREDENZIALI_NON_VALIDE`; nessun cookie di sessione. |
| TC_AUTH_02.02 | Account «In attesa di verifica» di mario.rossi@studenti.unisa.it; login con le credenziali corrette. | 403 `ACCOUNT_NON_ATTIVO`; nessun cookie di sessione. |
| TC_AUTH_02.03 | Account «Eliminato»; login con le credenziali corrette. | 403 `ACCOUNT_NON_ATTIVO`; nessun cookie di sessione. |
| TC_AUTH_02.04 | Membro Anna Bianchi «Attivo»; login con le credenziali corrette. | 200 con id, e-mail, ruolo «Membro» e dati del Membro; cookie `carpool_sessione` httpOnly. |
| TC_AUTH_02.05 | Amministratore «Attivo» (amministratore@carpool.example); login con le credenziali corrette. | 200 con ruolo «Amministratore», `membro` e `organizzazione` nulli; cookie httpOnly. |
| TC_AUTH_02.06 | Membro autenticato; `POST /api/auth/logout`, poi `GET /api/auth/me` con lo stesso cookie. | Logout 204; la richiesta successiva risponde 401. |
| TC_AUTH_02.07 | Membro sulla pagina «Home» del frontend; clic su «Esci» (test del frontend). | Chiamata a `POST /api/auth/logout`; compare la pagina iniziale con il link «Accedi». |
| TC_AUTH_02.08 | Membro autenticato; ultima attività della sessione portata a 31 minuti fa; `GET /api/auth/me`. | 401 `NON_AUTENTICATO`: la sessione non è più valida. |
| TC_AUTH_02.09 | Login con nessuno.qui@studenti.unisa.it, e-mail non registrata. | 401 `CREDENZIALI_NON_VALIDE` con messaggio identico a quello di TC_AUTH_02.01. |
| TC_AUTH_02.10 | Membro autenticato; ultima attività della sessione portata a 29 minuti fa; `GET /api/auth/me`. | 200 con l'utente corrente; l'ultima attività della sessione è aggiornata. |

Il nome di ogni test automatico contiene l'identificativo del caso di test.

## Ambiente, procedure speciali e dipendenze

- **Environmental needs**: ambiente comune (`docs/test/ambiente.md`); per TC_AUTH_02.02 e TC_AUTH_02.03 un account nello stato indicato; per TC_AUTH_02.05 un account Amministratore di prova.
- **Special procedural requirements**: TC_AUTH_02.08 e TC_AUTH_02.10 modificano direttamente nel database di test l'istante dell'ultima attività; TC_AUTH_02.07 sostituisce `fetch` con uno stub che risponde 204.
- **Intercase dependencies**: nessuna: ogni caso di test prepara il proprio stato.
