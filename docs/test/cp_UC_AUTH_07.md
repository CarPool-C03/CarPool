# UC_AUTH_07 Eliminare un account — category partition e casi di test

<!-- Paragrafo 4.9 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | AccountService.eliminaAccount(accountId, password) e `DELETE /api/account`; PersistenzaService.eliminaAccount(accountId) per il passo 5. |
| Requisiti coperti | RF_AUTH_07 |
| Responsabile | Roberto Rega |

L'entry condition del caso d'uso (Membro autenticato con Account «Attivo») vale per tutti i frame e non è una categoria.

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Password di conferma | Validità | corretta · errata [error] |
| Dati associati al Membro (ambiente) | Presenza | nessuno · veicolo, messaggi e valutazioni scritte e ricevute |
| Viaggi e richieste del Membro (ambiente) | Stato | nessuno · viaggio «Attivo» con richieste «In attesa» e «Accettata» · viaggio «Concluso» con richieste «Completata» |
| Sessioni dell'Account (ambiente) | Numero | solo la sessione corrente · più sessioni [single] |
| Ruolo del Membro (ambiente) | Mobility Manager | no · sì [single] |
| Transazione di cancellazione (ambiente) | Esito | commit · errore dopo una scrittura [error] |
| Report PSCL di un periodo passato (ambiente) | Presenza | assente · già generato [single] |

Con i vincoli si ottengono 8 test frame: 2 di errore, 3 singoli e 3 combinazioni (una per ciascuno stato di viaggi e richieste, con i dati associati presenti).

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | password errata | Errato: cancellazione rifiutata con errore sul campo `password` (4.a1); dati non cancellati e sessioni ancora valide. |
| TF02 | password corretta; Mobility Manager | Corretto: Account «Eliminato» e anonimizzato; Membro anonimizzato e ruolo Mobility Manager rimosso (5). |
| TF03 | password corretta; veicolo, messaggi e valutazioni presenti; nessun viaggio | Corretto: veicolo, messaggi e valutazioni associati al Membro eliminati (5). |
| TF04 | password corretta; viaggio «Attivo» con richieste non concluse | Corretto: viaggio «Cancellato» e richieste «Annullata» (5). |
| TF05 | password corretta; viaggio «Concluso» con richieste «Completata» | Corretto: viaggio e richieste conservati, collegati al Membro anonimizzato (5). |
| TF06 | password corretta; più sessioni | Corretto: tutte le sessioni chiuse (5); risposta 204 e cookie cancellato (6). |
| TF07 | password corretta; report PSCL già generato | Corretto: il report dello stesso periodo mantiene gli stessi conteggi dopo la cancellazione. |
| TF08 | password corretta; errore dopo una scrittura | Errato: rollback integrale; Account, Membro, dati associati, viaggi e richieste restano allo stato iniziale e le sessioni restano valide; errore 500 (5.a1). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_AUTH_07.01 - password errata, rifiutata | Luca Verdi autenticato, con veicolo, un viaggio «Attivo» e due sessioni; invio di una password errata. | 400 con errore sul campo `password`; Account, Membro e dati associati non cancellati; le sessioni restano valide. |
| TC_AUTH_07.02 - Account e Membro anonimizzati | Paolo Neri (Mobility Manager); invio della password corretta. | 204; Account «Eliminato» con e-mail `eliminato+<Account.id>@anonimo.invalid`; Membro con nome «Utente», cognome «Eliminato» e `ruoloMobilityManager` falso. |
| TC_AUTH_07.03 - veicolo, messaggi e valutazioni eliminati | Luca Verdi con veicolo, un messaggio scritto, una valutazione scritta e una ricevuta; nessun viaggio; invio della password corretta. | 204; nessun veicolo, messaggio o valutazione collegato al Membro. |
| TC_AUTH_07.04 - viaggi attivi Cancellati e richieste Annullate | Luca Verdi conducente di V1 «Attivo» con richiesta di Anna Bianchi «In attesa» e di Marco Russo «Accettata»; invio della password corretta. | 204; V1 «Cancellato»; entrambe le richieste «Annullata». |
| TC_AUTH_07.05 - viaggi conclusi conservati | Luca Verdi conducente di V2 «Concluso» con richiesta di Anna Bianchi «Completata»; invio della password corretta. | 204; V2 «Concluso» e richiesta «Completata» conservati, collegati al Membro anonimizzato; nessun nome o e-mail di Luca Verdi nel database. |
| TC_AUTH_07.06 - sessioni chiuse e login rifiutato | Account di Luca Verdi con due sessioni; cancellazione con password corretta; poi login con l'e-mail originale e con l'e-mail anonimizzata, entrambe con la password precedente. | Cancellazione 204; entrambe le sessioni non valide; login con l'e-mail originale 401 `CREDENZIALI_NON_VALIDE`; login con l'e-mail anonimizzata 403 `ACCOUNT_NON_ATTIVO`. |
| TC_AUTH_07.07 - report PSCL di un periodo passato invariato | Viaggi «Concluso» di Luca Verdi verso Campus di Fisciano in ottobre 2026 (dataset D di UC_ORG_01); report generato da Paolo Neri per 01/10/2026–31/10/2026; cancellazione dell'account di Luca Verdi; nuovo report per lo stesso periodo. | I conteggi dei due report sono identici (viaggi condivisi 3, posti offerti 9, passeggeri trasportati 3). |
| TC_AUTH_07.08 - un errore a metà non lascia modifiche | Luca Verdi con tutti i dati associati; errore provocato dopo la prima scrittura della transazione. | 500; nessuna modifica parziale; sessioni valide; lo stato di Account, Membro, dati associati, viaggi e richieste coincide con quello iniziale. |

## Ambiente, procedure speciali e dipendenze

- **Environmental needs**: ambiente comune (`docs/test/ambiente.md`); preparare dati associati e stati di viaggio e richiesta per ciascun caso.
- **Special procedural requirements**: in TC_AUTH_07.08 l'errore si provoca con uno stub di PersistenzaService che fallisce dopo la prima scrittura; si confronta lo stato completo prima e dopo. Oracolo di TC_AUTH_07.06: dopo la cancellazione l'e-mail originale non identifica più l'account, per questo il login risponde 401 e non 403; il 403 si osserva solo con l'e-mail anonimizzata.
- **Intercase dependencies**: TC_AUTH_07.07 richiede che la generazione del report PSCL (UC_ORG_01) sia disponibile; non dipende dall'esito dei casi di test di UC_ORG_01. Gli altri casi di test non hanno dipendenze.
