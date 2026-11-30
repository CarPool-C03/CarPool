# UC_AUTH_02 Autenticarsi e chiudere la sessione — category partition e casi di test

<!-- Copia testuale del paragrafo 4.7 del TCS (C03-TCS-ver0.2.0). Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR.
     Il RAD non contiene la descrizione testuale di UC_AUTH_02: categorie ed esiti derivano dai requisiti
     RF_AUTH_03–06, RF_ADM_05, RNF_LEG_2 e dalla specifica delle API (docs/api/account.md). -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | AccountService: accedi(email, password) (`POST /api/auth/login`) ed esci(token) (`POST /api/auth/logout`); middleware di autenticazione (scadenza della sessione); voce «Esci» del menu (MenuRuolo, L5). |
| Requisiti coperti | RF_AUTH_03, RF_AUTH_04, RF_AUTH_05, RF_AUTH_06, RF_ADM_05, RNF_LEG_2 |
| Responsabile | Giovanni Scarico, Michele Vitiello |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| E-mail e password | Corrispondenza con un account | corrispondono · e-mail inesistente o password errata [error] |
| Account (ambiente) | Stato (SCD_CP_01) | «Attivo» · «In attesa di verifica» [error] · «Eliminato» [error] |
| Account (ambiente) | Tipo | Membro · Amministratore [single] |
| Sessione (ambiente) | Ultima attività | meno di 30 minuti fa · oltre 30 minuti fa [error] |
| Operazione | Tipo | accesso · disconnessione |

Con i vincoli si ottengono 8 test frame: 4 di errore, 1 singolo e 3 combinazioni dei valori restanti.

## Test frame

| Frame | Scelte | Esito atteso (dai requisiti) |
|---|---|---|
| TF01 | e-mail inesistente o password errata | Accesso negato (401 `CREDENZIALI_NON_VALIDE`) con lo stesso messaggio generico nei due casi (RF_AUTH_06). |
| TF02 | credenziali corrette, account «In attesa di verifica» | Accesso negato (403 `ACCOUNT_NON_ATTIVO`); nessuna sessione. |
| TF03 | credenziali corrette, account «Eliminato» | Accesso negato (403 `ACCOUNT_NON_ATTIVO`); nessuna sessione. |
| TF04 | Membro, account «Attivo» | Accesso consentito: utente corrente con ruolo e cookie di sessione httpOnly (RF_AUTH_03). |
| TF05 | Amministratore, account «Attivo» | Accesso con lo stesso endpoint; ruolo «Amministratore», Membro e organizzazione assenti (RF_ADM_05). |
| TF06 | disconnessione | Sessione eliminata; le API protette rispondono 401 (RF_AUTH_04). |
| TF07 | disconnessione dal menu | Dopo «Esci» compare la pagina iniziale con le voci del visitatore (RF_AUTH_05). |
| TF08 | sessione inattiva da oltre 30 minuti | Le API protette rispondono 401 (RNF_LEG_2). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_AUTH_02.01 | Account «Attivo»; login con password errata, poi con un'e-mail non registrata. | Entrambe 401 `CREDENZIALI_NON_VALIDE` con messaggio identico. |
| TC_AUTH_02.02 | Account «In attesa di verifica»; login con le credenziali corrette. | 403 `ACCOUNT_NON_ATTIVO`. |
| TC_AUTH_02.03 | Account «Eliminato»; login con le credenziali corrette. | 403 `ACCOUNT_NON_ATTIVO`; nessun cookie di sessione. |
| TC_AUTH_02.04 | Membro «Attivo»; login con le credenziali corrette. | 200 con id, e-mail, ruolo «Membro» e dati del Membro; cookie `carpool_sessione` httpOnly. |
| TC_AUTH_02.05 | Amministratore «Attivo»; login con le credenziali corrette. | 200 con ruolo «Amministratore», `membro` e `organizzazione` nulli; cookie httpOnly. |
| TC_AUTH_02.06 | Membro autenticato; `POST /api/auth/logout`, poi `GET /api/auth/me` con lo stesso cookie. | Logout 204; la richiesta successiva risponde 401. |
| TC_AUTH_02.07 | Membro sulla pagina «Home» del frontend; clic su «Esci» (test del frontend). | Chiamata a `POST /api/auth/logout`; compare la pagina iniziale con il link «Accedi». |
| TC_AUTH_02.08 | Membro autenticato; ultima attività della sessione portata a 31 minuti fa; `GET /api/auth/me`. | 401: la sessione non è più valida. |

Il nome di ogni test automatico contiene l'identificativo del caso di test.

## Ambiente, procedure speciali e dipendenze

- **Environmental needs**: ambiente comune (`docs/test/ambiente.md`); per TC_AUTH_02.02 e TC_AUTH_02.03 un account nello stato indicato; per TC_AUTH_02.05 un account Amministratore di prova.
- **Special procedural requirements**: TC_AUTH_02.08 modifica direttamente nel database di test l'istante dell'ultima attività; TC_AUTH_02.07 sostituisce `fetch` con uno stub che risponde 204.
- **Intercase dependencies**: nessuna: ogni caso di test prepara il proprio stato.
