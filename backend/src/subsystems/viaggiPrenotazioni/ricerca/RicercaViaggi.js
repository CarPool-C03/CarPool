const PersistenzaService = require('../../persistenza/PersistenzaService');

class RicercaViaggi {
  static async cerca(criterio, membroId) {
    const filtro = criterio.costruisciFiltro();
    if (filtro.tipo === 'disponibili') {
      return PersistenzaService.elencaViaggiDisponibili(filtro, membroId);
    }
    return PersistenzaService.cercaViaggi(filtro, membroId);
  }
}

module.exports = RicercaViaggi;
