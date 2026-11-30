# UC_ORG_01 Generare un report PSCL — category partition e casi di test

<!-- Paragrafo 4.6 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | GeneraReportControl: generaReport(sede, inizio, fine) per il passo 4 (SD_CP_06). |
| Requisiti coperti | RF_ORG_01 |
| Responsabile | Vladyslav Maslov |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Periodo | Ordine delle date | inizio precede la fine · inizio uguale alla fine [error] · inizio successivo alla fine [error] |
| Periodo | Fine rispetto alla data corrente | anteriore · uguale [if PiuViaggi] · successiva [error] |
| Sede | Organizzazione | del Mobility Manager · di un'altra organizzazione [error] |
| Viaggi della sede nel periodo (ambiente) | Numero | nessuno [single] · uno · più di uno [property PiuViaggi] |
| Periodo | Ampiezza | fino a un mese · esattamente 12 mesi [single] · oltre 12 mesi [error] |

Con i vincoli si ottengono 10 test frame: 5 di errore, 2 singoli e 3 combinazioni. Il frame di 12 mesi resta [single] perché serve alla misura di RNF_PERF_2; il limite dei 12 mesi è provato anche da TF08. Il periodo più lungo di 12 mesi (DG_9) corrisponde al flusso 4.b1, la sede di un'altra organizzazione al flusso 4.c1.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | inizio uguale alla fine | Errato: nessun report; errore sulle date (4.b1); ripresa dal passo 3. |
| TF02 | inizio successivo alla fine | Errato: nessun report; errore sulle date (4.b1). |
| TF03 | periodo successivo alla data corrente | Errato: nessun report; errore sulle date (4.b1). |
| TF04 | nessun viaggio della sede nel periodo | Corretto: Mobility Manager informato; report con valori nulli (4.a1); exit on success. |
| TF05 | un viaggio, periodo di un mese | Corretto: report con i conteggi di quel viaggio; nessun dato identificativo. |
| TF06 | più viaggi, periodo di un mese | Corretto: report con i conteggi dei soli viaggi della sede nel periodo; nessun dato identificativo. |
| TF07 | periodo di 12 mesi | Corretto: report presentato in meno di 10 secondi (RNF_PERF_2). |
| TF08 | periodo di 12 mesi e un giorno | Errato: nessun report; errore sulle date (4.b1). |
| TF09 | sede di un'altra organizzazione | Errato: nessun report; 403 `NON_AUTORIZZATO` (4.c1). |
| TF10 | più viaggi, fine del periodo uguale alla data corrente | Corretto: report con i conteggi dei viaggi conclusi fino a oggi compreso. |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_ORG_01.01 | Mobility Manager Paolo Neri; sede Campus di Fisciano; periodo 15/10/2026 - 15/10/2026. | Nessun report; errore relativo alle date. |
| TC_ORG_01.02 | Come TC_ORG_01.01 con periodo 31/10/2026 - 01/10/2026. | Nessun report; errore relativo alle date. |
| TC_ORG_01.03 | Come TC_ORG_01.01 con periodo 01/01/2027 - 31/01/2027. | Nessun report; errore relativo alle date. |
| TC_ORG_01.04 | Ambiente: dataset D (sotto). Input: Campus di Fisciano, 01/08/2026 - 31/08/2026. | Messaggio di nessun viaggio; report con viaggi condivisi 0, posti offerti 0, passeggeri trasportati 0. |
| TC_ORG_01.05 | Ambiente: solo il viaggio Va del dataset D. Input: Campus di Fisciano, 01/10/2026 - 31/10/2026. | Report: viaggi condivisi 1, posti offerti 4, passeggeri trasportati 2; nessun nome, cognome o e-mail. |
| TC_ORG_01.06 | Ambiente: dataset D. Input: Campus di Fisciano, 01/10/2026 - 31/10/2026. | Report: viaggi condivisi 3 (Va, Vb, Vc, viaggi conclusi della sede nel periodo), posti offerti 9, passeggeri trasportati 3; esclusi Vd e Ve; nessun dato identificativo. |
| TC_ORG_01.07 | Ambiente: dataset di carico di 500 viaggi «Concluso» verso Campus di Fisciano distribuiti sui 12 mesi, con 2 richieste «Completata» ciascuno (lo stesso volume di RNF_PERF_3). Input: Campus di Fisciano, 01/12/2025 - 30/11/2026. | Report presentato in meno di 10 secondi; nessun dato identificativo. |
| TC_ORG_01.08 | Come TC_ORG_01.01 con periodo 30/11/2025 - 30/11/2026. | Nessun report; errore relativo alle date. |
| TC_ORG_01.09 | Ambiente: organizzazione «Azienda Demo» con sede «Sede di Napoli». Input: Paolo Neri, Sede di Napoli, 01/10/2026 - 31/10/2026. | 403 `NON_AUTORIZZATO`; nessun report. |
| TC_ORG_01.10 | Ambiente: dataset D. Input: Campus di Fisciano, 01/10/2026 - 01/12/2026. | Report: viaggi condivisi 4 (Va, Vb, Vc, Vf), posti offerti 12, passeggeri trasportati 4; esclusi Vd e Ve. |

## Ambiente, procedure speciali e dipendenze

**Environmental needs**: ambiente comune (`docs/test/ambiente.md`). Dataset D, tutti viaggi «Concluso» di Luca Verdi: Va verso Fisciano il 05/10/2026, 4 posti, 2 completate; Vb verso Fisciano il 12/10/2026, 3 posti, 1 completata; Vc verso Fisciano il 19/10/2026, 2 posti, nessuna completata; Vd verso Fisciano il 15/09/2026 (fuori periodo); Ve verso Baronissi il 10/10/2026 (altra sede); Vf verso Fisciano il 01/12/2026 alle 07:00, 3 posti, 1 completata (concluso il giorno corrente).

**Special procedural requirements**: per l'anonimato (RNF_LEG_01) il test controlla che il report non contenga nomi, cognomi o indirizzi e-mail dei Membri di prova. TC_ORG_01.07 misura il tempo dalla richiesta alla presentazione del report.

**Intercase dependencies**: nessuna: i viaggi sono creati direttamente nel database di test.
