function creaOperazioniViaggiDisponibili({ query }) {
  async function elencaViaggiDisponibili(filtro, membroId) {
    const scostamento = (filtro.pagina - 1) * filtro.dimensionePagina;
    const righe = await query(
      `SELECT v.id, v."dataOraPartenza", v."puntoPartenza",
              json_build_object('id', s.id, 'nome', s.nome) AS sede,
              v."postiOfferti",
              (v."postiOfferti" - COUNT(r.id) FILTER (WHERE r.stato = 'Accettata')::integer)
                AS "postiDisponibili",
              v."contributoIndicativoEuro"::float8 AS "contributoIndicativoEuro",
              v.stato,
              json_build_object('id', c.id, 'nome', c.nome, 'cognome', c.cognome) AS conducente,
              COUNT(*) OVER()::integer AS totale
       FROM "Viaggio" v
       JOIN "Sede" s ON s.id = v."sedeId"
       JOIN "Membro" c ON c.id = v."conducenteId"
       LEFT JOIN "RichiestaPrenotazione" r
         ON r."viaggioId" = v.id AND r.stato = 'Accettata'
       WHERE v.stato = 'Attivo'
         AND v."dataOraPartenza" > $2::timestamptz
         AND v."conducenteId" <> $3
         AND s."organizzazioneId" = $1
       GROUP BY v.id, s.id, c.id
       HAVING v."postiOfferti" - COUNT(r.id) FILTER (WHERE r.stato = 'Accettata')::integer > 0
       ORDER BY v."dataOraPartenza", v.id
       LIMIT $4 OFFSET $5`,
      [
        filtro.organizzazioneId,
        new Date(),
        membroId,
        filtro.dimensionePagina,
        scostamento,
      ],
    );
    return {
      viaggi: righe.map(({ totale: _totale, ...viaggio }) => viaggio),
      totale: righe[0]?.totale ?? 0,
    };
  }

  return { elencaViaggiDisponibili };
}

module.exports = creaOperazioniViaggiDisponibili;
