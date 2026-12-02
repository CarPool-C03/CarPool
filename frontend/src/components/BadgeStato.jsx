import { Badge } from '@fluentui/react-components';
import {
  coloreRichiesta,
  coloreViaggio,
  etichettaRichiesta,
  etichettaViaggio,
} from '../comune/stati.js';

export default function BadgeStato({
  tipo = 'richiesta',
  stato,
  appearance = 'filled',
  ...props
}) {
  const viaggio = tipo === 'viaggio';
  return (
    <Badge
      appearance={appearance}
      color={viaggio ? coloreViaggio(stato) : coloreRichiesta(stato)}
      {...props}
    >
      {viaggio ? etichettaViaggio(stato) : etichettaRichiesta(stato)}
    </Badge>
  );
}
