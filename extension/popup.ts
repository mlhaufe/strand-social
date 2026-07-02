/**
 * Popup script — initializes the UI and handles tab navigation.
 */

import './components/strand-editor.js';
import './components/strand-timeline.js';
import './components/strand-publish.js';
import './components/strand-settings.js';

// Tab navigation
const buttons = document.querySelectorAll('nav button');
const panels = document.querySelectorAll('.panel');

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    const targetPanel = button.getAttribute('data-panel');

    // Update active button
    buttons.forEach((b) => b.classList.remove('active'));
    button.classList.add('active');

    // Update active panel
    panels.forEach((panel) => panel.classList.remove('active'));
    document.getElementById(`panel-${targetPanel}`)?.classList.add('active');
  });
});

// Notify components when they become visible
const observer = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.attributeName === 'class') {
      const panel = mutation.target as HTMLElement;
      if (panel.classList.contains('active')) {
        const component = panel.firstElementChild as HTMLElement;
        component?.dispatchEvent(new CustomEvent('strand:visible', { bubbles: true }));
      }
    }
  });
});

panels.forEach((panel) => observer.observe(panel, { attributes: true }));