# UC_AUTH_03 Consultare il profilo e registrare il veicolo — category partition e casi di test

<!-- Paragrafo 4.8 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | GestioneProfiloControl: profilo(membroId) per i passi 1-3 e registraVeicolo(membroId, dati) per i passi 4-6 (SD_CP_07); ComunitaService.calcolaValutazioneMedia(membroId) per la valutazione media del passo 2. |
| Requisiti coperti | RF_AUTH_08, RF_AUTH_12 |
| Responsabile | Gennaro Garone |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Veicolo del Membro (ambiente) | Presenza | assente [property SenzaVeicolo] · già registrato |
| Valutazioni ricevute dal Membro (ambiente) | Numero | nessuna · almeno una |
| Operazione | Tipo | sola consultazione · inserimento del veicolo [if SenzaVeicolo] [property Inserimento] · secondo inserimento con veicolo già registrato [error] |
| Modello | Lunghezza | da 1 a 100 caratteri [if Inserimento] · mancante [if Inserimento] [error] · oltre 100 caratteri [if Inserimento] [error] |
| Colore | Lunghezza | da 1 a 50 caratteri [if Inserimento] · mancante [if Inserimento] [error] · oltre 50 caratteri [if Inserimento] [error] |
| Posti passeggeri | Valore | 1 [if Inserimento] · 2 o più [if Inserimento] · 0 [if Inserimento] [error] · non intero [if Inserimento] [error] |

Con i vincoli si ottengono 13 test frame: 6 di errore e 7 combinazioni (consultazione con e senza veicolo e valutazioni, inserimento con 1 posto e con più posti). I limiti di 100 e 50 caratteri sono indicati nel flusso 5.a1 del caso d'uso.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | consultazione, veicolo già registrato, almeno una valutazione | Corretto: profilo con dati personali, organizzazione, veicolo in sola lettura e valutazione media (passi 2-3); exit on success. |
| TF02 | consultazione, veicolo assente, nessuna valutazione | Corretto: profilo con `veicolo: null` e valutazione media assente; il Membro può inserire il veicolo (passo 3); se non lo inserisce, exit on success (4.a1). |
| TF03 | inserimento, 4 posti, modello e colore validi | Corretto: veicolo registrato e mostrato nel profilo in sola lettura (passi 5-6). |
| TF04 | secondo inserimento con veicolo già registrato | Errato: secondo veicolo non registrato; conflitto segnalato (5.b1). |
| TF05 | inserimento, 0 posti | Errato: veicolo non registrato; errore sul campo dei posti (5.a1). |
| TF06 | inserimento, modello oltre 100 caratteri | Errato: veicolo non registrato; errore sul modello (5.a1). |
| TF07 | inserimento, 1 posto | Corretto: veicolo registrato con 1 posto passeggeri (valore limite inferiore). |
| TF08 | inserimento, modello mancante | Errato: veicolo non registrato; errore sul modello (5.a1). |
| TF09 | inserimento, colore oltre 50 caratteri | Errato: veicolo non registrato; errore sul colore (5.a1). |
| TF10 | inserimento, posti non interi | Errato: veicolo non registrato; errore sul campo dei posti (5.a1). |
| TF11 | consultazione, veicolo già registrato, nessuna valutazione | Corretto: profilo con veicolo e valutazione media assente. |
| TF12 | consultazione, veicolo assente, almeno una valutazione | Corretto: profilo con `veicolo: null` e valutazione media. |
| TF13 | inserimento, modello di 100 e colore di 50 caratteri | Corretto: veicolo registrato con i valori inseriti (valori limite superiori). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_AUTH_03.01 | Luca Verdi con veicolo «Fiat Panda», «Bianco», 4 posti, e valutazioni ricevute 4 e 5. Consultazione del profilo. | Nome, cognome, e-mail, organizzazione «Università degli Studi di Salerno» e veicolo corretti, in sola lettura; valutazione media 4,50. |
| TC_AUTH_03.02 | Anna Bianchi senza veicolo; invio di modello «Fiat Panda», colore «Bianco», 4 posti. | 201 con il veicolo; una successiva consultazione del profilo riporta gli stessi dati. |
| TC_AUTH_03.03 | Luca Verdi con veicolo già registrato; invio di un secondo veicolo valido. | 409 `VEICOLO_GIA_PRESENTE`; il veicolo originale resta invariato. |
| TC_AUTH_03.04 | Anna Bianchi senza veicolo; invio con 0 posti, modello e colore validi. | 400 con errore sul campo `numeroPostiPasseggeri`; nessun veicolo registrato. |
| TC_AUTH_03.05 | Anna Bianchi senza veicolo; invio con modello di 101 caratteri, colore e posti validi. | 400 con errore sul campo `modello`; nessun veicolo registrato. |
| TC_AUTH_03.06 | Anna Bianchi senza veicolo e senza valutazioni. Consultazione del profilo. | Dati del Membro e organizzazione; `veicolo: null`; valutazione media assente (`null`). |
| TC_AUTH_03.07 | Anna Bianchi senza veicolo; invio con 1 posto, modello e colore validi. | 201 con il veicolo da 1 posto. |
| TC_AUTH_03.08 | Anna Bianchi senza veicolo; invio con modello vuoto. | 400 con errore sul campo `modello`; nessun veicolo registrato. |
| TC_AUTH_03.09 | Anna Bianchi senza veicolo; invio con colore di 51 caratteri. | 400 con errore sul campo `colore`; nessun veicolo registrato. |
| TC_AUTH_03.10 | Anna Bianchi senza veicolo; invio con 2,5 posti. | 400 con errore sul campo `numeroPostiPasseggeri`; nessun veicolo registrato. |
| TC_AUTH_03.11 | Luca Verdi con veicolo e senza valutazioni. Consultazione del profilo. | Profilo con il veicolo; valutazione media assente (`null`). |
| TC_AUTH_03.12 | Anna Bianchi senza veicolo, con valutazioni ricevute 3, 4 e 4. Consultazione del profilo. | `veicolo: null`; valutazione media 3,67. |
| TC_AUTH_03.13 | Anna Bianchi senza veicolo; invio con modello di 100 e colore di 50 caratteri, 4 posti. | 201 con il veicolo e i valori inviati. |

## Ambiente, procedure speciali e dipendenze

- **Environmental needs**: ambiente comune (`docs/test/ambiente.md`); preparare un Membro con e senza veicolo e le valutazioni ricevute indicate.
- **Special procedural requirements**: la valutazione media nel profilo la chiede l'interfaccia a ComunitaService (SDD, Sez. 3.2); nei test del backend si verificano le due chiamate separatamente. Le medie sono confrontate con due cifre decimali.
- **Intercase dependencies**: nessuna; ogni test prepara il proprio stato e crea le valutazioni direttamente nel database di test.
