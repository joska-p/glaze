import { Fps } from '../../react/Fps.tsx';
import { useView } from '../../react/hooks.ts';

export function Controls() {
    const view = useView();

    function handleResetView(): void {
        view.reset();
    }

    return (
        <div
            style={{
                position: 'absolute',
                top: 12,
                left: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 10px',
                borderRadius: 6,
                background: 'rgba(16, 17, 22, 0.72)',
                color: '#f3f4f6',
                fontFamily: 'system-ui, sans-serif',
                fontSize: 13,
            }}
        >
            <button type="button" onClick={handleResetView}>
                Réinitialiser la vue
            </button>
            <span style={{ opacity: 0.8 }}>Molette : zoom · Bouton du milieu : déplacer</span>
            <Fps style={{ alignSelf: 'center', opacity: 0.85 }} />
        </div>
    );
}
