// Viaggi conclusi del seed di sviluppo: rendono visibile il report PSCL.
// Le date e i valori riprendono il dataset D di docs/test/cp_UC_ORG_01.md.

async function creaViaggioConcluso(tx, {
  conducenteId,
  sedeId,
  partenza,
  postiOfferti,
  passeggeriIds,
}) {
  const esistenti = await tx.query(
    `SELECT "id" FROM "Viaggio"
     WHERE "conducenteId" = $1 AND "sedeId" = $2 AND "dataOraPartenza" = $3`,
    [conducenteId, sedeId, partenza],
  );
  let viaggioId = esistenti[0]?.id;
  if (!viaggioId) {
    const inseriti = await tx.query(
      `INSERT INTO "Viaggio"
         ("dataOraPartenza", "puntoPartenza", "postiOfferti", "stato", "conducenteId", "sedeId")
       VALUES ($1, 'Piazza della Libertà, Salerno', $2, 'Concluso', $3, $4)
       RETURNING "id"`,
      [partenza, postiOfferti, conducenteId, sedeId],
    );
    viaggioId = inseriti[0].id;
  }

  for (const passeggeroId of passeggeriIds) {
    await tx.query(
      `INSERT INTO "RichiestaPrenotazione" (stato, "passeggeroId", "viaggioId")
       SELECT 'Completata', $1, $2
       WHERE NOT EXISTS (
         SELECT 1 FROM "RichiestaPrenotazione"
         WHERE "passeggeroId" = $1 AND "viaggioId" = $2
       )`,
      [passeggeroId, viaggioId],
    );
  }
  return viaggioId;
}

async function creaViaggiConclusi(tx, { conducenteId, sedi, passeggeri }) {
  await creaViaggioConcluso(tx, {
    conducenteId,
    sedeId: sedi.fiscianoId,
    partenza: '2026-10-05T08:00:00+02:00',
    postiOfferti: 4,
    passeggeriIds: [passeggeri.anna, passeggeri.marco],
  });
  await creaViaggioConcluso(tx, {
    conducenteId,
    sedeId: sedi.fiscianoId,
    partenza: '2026-10-12T08:00:00+02:00',
    postiOfferti: 3,
    passeggeriIds: [passeggeri.sara],
  });
  await creaViaggioConcluso(tx, {
    conducenteId,
    sedeId: sedi.baronissiId,
    partenza: '2026-10-10T08:00:00+02:00',
    postiOfferti: 5,
    passeggeriIds: [passeggeri.anna, passeggeri.sara],
  });
  await creaViaggioConcluso(tx, {
    conducenteId,
    sedeId: sedi.fiscianoId,
    partenza: '2026-11-16T08:00:00+01:00',
    postiOfferti: 3,
    passeggeriIds: [passeggeri.marco],
  });
}

module.exports = { creaViaggiConclusi };
