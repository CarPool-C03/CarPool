import { Button } from '@fluentui/react-components';

function IconaIndietro() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M8 3 3 8l5 5M3 8h10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BottoneIndietro({ onClick }) {
  return (
    <Button appearance="subtle" icon={<IconaIndietro />} onClick={onClick}>
      Indietro
    </Button>
  );
}
