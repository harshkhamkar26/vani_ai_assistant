import React from 'react';
import { createRoot } from 'react-dom/client';
import tokensCss from '../../../packages/design-system/tokens.css';
import componentsCss from '../../../packages/design-system/components.css';
import { PopupApp } from './PopupApp';

const style = document.createElement('style');
style.textContent = `body { margin: 0; }\n${tokensCss}\n${componentsCss}`;
document.head.appendChild(style);

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PopupApp />
  </React.StrictMode>
);
