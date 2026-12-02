const CriterioRicerca = require('./CriterioRicerca');

const DIMENSIONE_PAGINA = 10;

class RicercaDisponibili extends CriterioRicerca {
  constructor({ organizzazioneId, pagina }) {
    super();
    this.filtri = { organizzazioneId, pagina };
  }

  costruisciFiltro() {
    const { pagina } = this.filtri;
    return {
      tipo: 'disponibili',
      organizzazioneId: this.filtri.organizzazioneId,
      pagina: pagina === undefined
        ? 1
        : (typeof pagina === 'string' && /^\d+$/.test(pagina) ? Number(pagina) : pagina),
      dimensionePagina: DIMENSIONE_PAGINA,
    };
  }
}

module.exports = RicercaDisponibili;
module.exports.DIMENSIONE_PAGINA = DIMENSIONE_PAGINA;
