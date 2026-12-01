# TC_SYS.15 — periodo del report nel primo giorno del mese

Correzione proposta per la issue #84, da approvare dai Project Manager e
riportare nella TCS su Drive, §5.2, prima della riesecuzione ufficiale.
Riferimenti: TCS v0.3.0 TC_SYS.15; RAD v1.2.0 UC_ORG_01, passi 4 e 4.b1;
`docs/api/report-valutazioni.md`.

## Motivo

La TCS richiede il report «dal primo giorno del mese a oggi». Il primo del
mese le date coincidono e il periodo è invalido secondo il RAD e l'API.
Il KO osservato il 01/12/2026 resta nel TSR come esito storico; non si
cambia retroattivamente il suo oracolo e non si modifica il prodotto.

## Input e passi corretti

Mobility Manager: generare il report della sede del viaggio concluso in
TC_SYS.12, dal primo giorno del mese a oggi. **Se oggi è il primo giorno
del mese, usare come inizio il giorno precedente**, mantenendo oggi come
fine. Le date del report sono incluse e riferite al fuso Europe/Rome.

- Il 01/12/2026: dal 30/11/2026 al 01/12/2026.
- Il 02/12/2026: dal 01/12/2026 al 02/12/2026.
- Il 01/01/2027: dal 31/12/2026 al 01/01/2027.

Confrontare i conteggi prima e dopo la conclusione di TC_SYS.12 usando
lo stesso periodo e la stessa sede. Eventuali altri viaggi compresi nel
periodo vanno inclusi nei valori attesi: il confronto deve isolare
l'incremento dovuto al viaggio di prova, anche al cambio di mese o anno.

## Oracolo e dipendenza

Invariati: il viaggio di TC_SYS.12 è contato con i propri posti offerti
e il passeggero trasportato; nessun nome, cognome o e-mail nei risultati.
TC_SYS.15 si esegue dopo TC_SYS.12, senza alterare orologio o database.

Nel registro del TSR indicare sempre il periodo effettivamente usato.
Il controllo del 30/11–01/12 svolto durante T[78] è diagnostico: non
costituisce una riesecuzione ufficiale della specifica ancora da approvare.

## Verifica della correzione

1. Approvazione dei PM e aggiornamento della riga TC_SYS.15 nella TCS su Drive.
2. Controllo dell'intervallo in un giorno ordinario, al primo del mese
   e al primo dell'anno, secondo gli esempi sopra.
3. Riesecuzione sulla beta con un viaggio concluso e registrazione nel TSR
   di periodo, data, tester, esito, conteggi, anonimato e durata.

Nessuna variazione al RAD, all'API o alla validazione `dal < al`.
