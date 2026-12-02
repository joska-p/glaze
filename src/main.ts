import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ConwayScenario as Experiment } from './scenario/ConwayScenario.tsx';

import './style.css';

const appElement = document.querySelector<HTMLDivElement>('#app');
if (appElement) {
    createRoot(appElement).render(createElement(StrictMode, null, createElement(Experiment)));
}
