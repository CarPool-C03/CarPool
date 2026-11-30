# UC_AUTH_01 Registrare un account — category partition e casi di test

<!-- Paragrafo 4.1 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | RegistraAccountControl: registra(dati) per i passi 3-6 e verificaLink(link) per i passi 7-8 (SD_CP_01). |
| Requisiti coperti | RF_AUTH_01, RF_AUTH_02 |
| Responsabile | Giovanni Scarico |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Dati obbligatori (nome, cognome, e-mail, password) | Completezza | completi · almeno uno mancante [error] |
| Nome e cognome | Lunghezza | da 1 a 100 caratteri · oltre 100 caratteri [error] |
| Password | Lunghezza | almeno 8 caratteri · meno di 8 caratteri [error] |
| Indirizzo e-mail | Formato | valido · non valido [error] |
| Indirizzo e-mail | Dominio | di un'organizzazione partner · di nessuna organizzazione partner [error] |
| Indirizzo e-mail (ambiente) | Associazione a un account | non associato · già associato a un account [error] |
| Invio del link di verifica (ambiente, stub del Servizio E-mail) | Esito | accettato · rifiutato [error] |
| Link di verifica | Validità | emesso, non scaduto e non usato · non emesso dal sistema [error] · scaduto, oltre 24 ore [error] · già usato [error] |

Con i vincoli [error] si ottengono 11 test frame: 10 di errore e 1 combinazione dei valori restanti. I limiti di lunghezza (100 caratteri, 8 caratteri) e la validità del link di 24 ore sono indicati al passo 4 del caso d'uso.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | dati mancanti | Errato: nessun account creato; errore sul dato mancante (4.b1); ripresa dal passo 3. |
| TF02 | e-mail in formato non valido | Errato: nessun account creato; errore sull'indirizzo e-mail (4.b1). |
| TF03 | dominio non partner | Errato: nessun account creato; errore sull'indirizzo e-mail (4.a1). |
| TF04 | e-mail già associata | Errato: nessun nuovo account; errore sull'indirizzo e-mail (4.b1). |
| TF05 | link non emesso dal sistema | Errato: account nello stato «In attesa di verifica»; Visitatore informato (8.a1); exit on failure. |
| TF06 | tutti i valori validi, link valido | Corretto: account nello stato «Attivo», associato all'organizzazione del dominio; exit on success. |
| TF07 | invio del link rifiutato | Errato: nessun Account, Membro o TokenVerifica residuo; 500 `ERRORE_INTERNO` (4.c1); exit on failure. |
| TF08 | cognome oltre 100 caratteri | Errato: nessun account creato; errore sul cognome (4.b1). |
| TF09 | password di 7 caratteri | Errato: nessun account creato; errore sulla password (4.b1). |
| TF10 | link scaduto | Errato: account nello stato «In attesa di verifica»; Visitatore informato (8.a1). |
| TF11 | link già usato | Errato: link rifiutato; lo stato dell'account non cambia e resta «Attivo» (8.a1). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_AUTH_01.01 | Nome «Mario», cognome vuoto, e-mail mario.rossi@studenti.unisa.it, password «Carpool1». | Nessun account creato; errore relativo al cognome; nessuna richiesta allo stub del Servizio E-mail. |
| TC_AUTH_01.02 | Nome «Mario», cognome «Rossi», e-mail «mario.rossi@@studenti.unisa.it», password «Carpool1». | Nessun account creato; errore relativo all'indirizzo e-mail; nessuna richiesta allo stub. |
| TC_AUTH_01.03 | Dati validi con e-mail mario.rossi@gmail.com. | Nessun account creato; errore relativo all'indirizzo e-mail (dominio non autorizzato); nessuna richiesta allo stub. |
| TC_AUTH_01.04 | Ambiente: account esistente per anna.bianchi@studenti.unisa.it. Input: dati validi con la stessa e-mail. | Numero di account invariato; errore relativo all'indirizzo e-mail; nessuna richiesta allo stub. |
| TC_AUTH_01.05 | Dati validi con e-mail mario.rossi@studenti.unisa.it; poi apertura di un link con codice non emesso dal sistema. | Dopo la registrazione: account «In attesa di verifica» e una richiesta di invio allo stub. Dopo il link: account ancora «In attesa di verifica»; Visitatore informato. |
| TC_AUTH_01.06 | Nome di 100 caratteri, cognome «Rossi», e-mail mario.rossi@studenti.unisa.it, password «Carpool1» (esattamente 8 caratteri); poi apertura del link registrato dallo stub. | Dopo la registrazione: account «In attesa di verifica», una richiesta di invio del link a mario.rossi@studenti.unisa.it. Dopo il link: account «Attivo», associato a «Università degli Studi di Salerno»; attivazione confermata. |
| TC_AUTH_01.07 | Dati validi con e-mail mario.rossi@studenti.unisa.it; lo stub fa restituire `false` a `NotificaService.inviaLinkVerifica(email, link)`. | 500 `ERRORE_INTERNO`; Account, Membro e TokenVerifica creati vengono annullati e non restano nel database. |
| TC_AUTH_01.08 | Dati validi con cognome di 101 caratteri. | Nessun account creato; errore relativo al cognome; nessuna richiesta allo stub. |
| TC_AUTH_01.09 | Dati validi con password «Carpool» (7 caratteri). | Nessun account creato; errore relativo alla password; nessuna richiesta allo stub. |
| TC_AUTH_01.10 | Registrazione valida il 30/11/2026 alle 09:00 (orologio di test); apertura del link registrato dallo stub il 01/12/2026 alle 10:00, cioè dopo 25 ore. | Account ancora «In attesa di verifica»; Visitatore informato che il link non è valido. |
| TC_AUTH_01.11 | Come TC_AUTH_01.06; poi seconda apertura dello stesso link. | Seconda apertura rifiutata; account «Attivo»; nessuna nuova richiesta allo stub. |

## Ambiente, procedure speciali e dipendenze

**Environmental needs**: ambiente comune (`docs/test/ambiente.md`); per TC_AUTH_01.04 un account preesistente con l'e-mail indicata.

**Special procedural requirements**: lo stub del Servizio E-mail fornisce il link generato al passo 4, che il test usa al passo 7. In TC_AUTH_01.10 l'orologio di test è spostato prima della registrazione e riportato a 01/12/2026 ore 10:00 prima dell'apertura del link. RNF_USA_2 (errori entro 1 secondo) si verifica nei test di sistema, non qui.

**Intercase dependencies**: nessuna: ogni caso di test prepara il proprio stato.
