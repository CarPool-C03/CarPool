# UC_ADM_01 Registrare un'organizzazione partner — category partition e casi di test

<!-- Paragrafo 4.12 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | OrganizzazioneService: registraOrganizzazione(dati) per i passi 3-5 (`POST /api/organizzazioni`) e riconosciDominio(email) per l'exit condition on success (dominio riconosciuto in UC_AUTH_01, DG_13). Nessun sequence diagram: l'ordine delle chiamate è nel piano del task. |
| Requisiti coperti | RF_ADM_01, RNF_SUP_2 |
| Responsabile | Gennaro Garone, Roberto Rega |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| denominazione | Presenza e lunghezza | da 1 a 200 caratteri · mancante [error] · oltre 200 caratteri [error] |
| sedi | Numero | una · più di una [single] · nessuna [error] |
| sedi[i] | Completezza | nome e indirizzo presenti · nome mancante [error] · indirizzo mancante [error] |
| sedi[i] | Lunghezza | nome fino a 200 e indirizzo fino a 300 caratteri · nome oltre 200 caratteri [error] · indirizzo oltre 300 caratteri [error] |
| domini | Numero | uno · più di uno [single] · nessuno [error] |
| domini[i] | Forma | `nome.dominio` · contiene `@` [error] · ripetuto nella stessa richiesta [error] |
| domini[i] (ambiente) | Uso da parte di altre organizzazioni | libero · già usato da un'altra organizzazione [error] |

Con i vincoli si ottengono 13 test frame: 11 di errore, 1 singolo (più sedi e più domini, con un dominio
scritto in maiuscolo) e 1 combinazione dei valori restanti. Per la combinazione valida ci sono due casi di test:
TC_ADM_01.09 con valori tipici e TC_ADM_01.14 con i valori limite superiori (200 e 300 caratteri).

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | denominazione mancante | Errato: nulla registrato; errore sulla denominazione (4.a1); ripresa dal passo 3. |
| TF02 | denominazione oltre 200 caratteri | Errato: nulla registrato; errore sulla denominazione (4.a1). |
| TF03 | nessuna sede | Errato: nulla registrato; errore sulle sedi (4.a1). |
| TF04 | una sede senza indirizzo | Errato: nulla registrato; errore sull'indirizzo di quella sede (4.a1). |
| TF05 | nessun dominio | Errato: nulla registrato; errore sui domini (4.a1). |
| TF06 | dominio che contiene `@` | Errato: nulla registrato; errore su quel dominio (4.a1). |
| TF07 | dominio ripetuto nella stessa richiesta | Errato: nulla registrato; errore sul dominio ripetuto (4.a1). |
| TF08 | dominio già usato da un'altra organizzazione | Errato: nessuna organizzazione, sede o dominio registrati; errore su quel dominio (4.b1). |
| TF09 | una sede, un dominio libero | Corretto: organizzazione attiva registrata con la sede e il dominio; dominio riconosciuto subito nelle registrazioni; exit on success. |
| TF10 | più sedi, più domini, uno in maiuscolo | Corretto: organizzazione attiva con tutte le sedi e tutti i domini, salvati in minuscolo; exit on success. |
| TF11 | una sede senza nome | Errato: nulla registrato; errore sul nome di quella sede (4.a1). |
| TF12 | nome della sede oltre 200 caratteri | Errato: nulla registrato; errore sul nome di quella sede (4.a1). |
| TF13 | indirizzo della sede oltre 300 caratteri | Errato: nulla registrato; errore sull'indirizzo di quella sede (4.a1). |

## Specifica dei casi di test

Dati comuni: denominazione «Tecnopolo Demo S.r.l.», sede «Sede centrale», «Via delle Prove, 1»,
dominio `tecnopolo.example` (dati fittizi).

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_ADM_01.01 | Dati comuni senza denominazione. | Errore sul campo `denominazione`; numero di organizzazioni, sedi e domini invariato. |
| TC_ADM_01.02 | Dati comuni con denominazione di 201 caratteri. | Errore sul campo `denominazione`; nulla registrato. |
| TC_ADM_01.03 | Dati comuni con `sedi` vuoto. | Errore sul campo `sedi`; nulla registrato. |
| TC_ADM_01.04 | Dati comuni con la sede senza indirizzo. | Errore sul campo `sedi[0].indirizzo`; nulla registrato. |
| TC_ADM_01.05 | Dati comuni con `domini` vuoto. | Errore sul campo `domini`; nulla registrato. |
| TC_ADM_01.06 | Dati comuni con dominio `info@tecnopolo.example`. | Errore sul campo `domini[0]`; nulla registrato. |
| TC_ADM_01.07 | Dati comuni con domini `tecnopolo.example`, `tecnopolo.example`. | Errore sul campo `domini[1]`; nulla registrato. |
| TC_ADM_01.08 | Dati comuni con domini `tecnopolo.example`, `studenti.unisa.it` (già dell'organizzazione di prova). | Errore sul campo `domini[1]` «dominio già usato da un'altra organizzazione»; nessuna nuova organizzazione, sede o dominio; `tecnopolo.example` non riconosciuto. |
| TC_ADM_01.09 | Dati comuni; poi riconoscimento dell'indirizzo mario.rossi@tecnopolo.example. | Organizzazione registrata, attiva, con 1 sede e il dominio `tecnopolo.example`; il riconoscimento restituisce «Tecnopolo Demo S.r.l.» senza riavvio del servizio. |
| TC_ADM_01.10 | Dati comuni con le sedi «Sede centrale» e «Laboratori», «Via dei Test, 2», e i domini `tecnopolo.example`, `Lab.Tecnopolo.Example`. | Organizzazione attiva con 2 sedi e i domini `tecnopolo.example`, `lab.tecnopolo.example`. |
| TC_ADM_01.11 | Dati comuni con la sede senza nome. | Errore sul campo `sedi[0].nome`; nulla registrato. |
| TC_ADM_01.12 | Dati comuni con nome della sede di 201 caratteri. | Errore sul campo `sedi[0].nome`; nulla registrato. |
| TC_ADM_01.13 | Dati comuni con indirizzo della sede di 301 caratteri. | Errore sul campo `sedi[0].indirizzo`; nulla registrato. |
| TC_ADM_01.14 | Dati comuni con denominazione di 200 caratteri, nome della sede di 200 e indirizzo di 300 caratteri (frame TF09, valori limite). | Organizzazione attiva registrata con i valori inviati per intero. |

## Ambiente, procedure speciali e dipendenze

**Environmental needs**: ambiente comune (`docs/test/ambiente.md`), più un account Amministratore di prova
(amministratore@carpool.example, «Attivo», senza Membro) autenticato in ogni caso di test.

**Special procedural requirements**: «nulla registrato» si verifica contando organizzazioni, sedi e domini
prima e dopo l'operazione (unica transazione). In TC_ADM_01.09 il riconoscimento del dominio si chiama
subito dopo la registrazione, senza riavviare il backend (DG_13, RNF_SUP_2). L'accesso negato a un Membro
(403) è un test dell'issue, non di questo TCS. RNF_USA_2 si verifica nei test di sistema.

**Intercase dependencies**: nessuna: ogni caso di test prepara il proprio stato.
