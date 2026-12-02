import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { FractalScenario as Experiment } from './scenario/FractalScenario.tsx';

import './style.css';

const appElement = document.querySelector<HTMLDivElement>('#app');
if (appElement) {
    createRoot(appElement).render(createElement(StrictMode, null, createElement(Experiment)));
}
