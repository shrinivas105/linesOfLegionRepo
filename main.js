// main.js - Application Entry Point

/**
 * Global instance of the app to allow 
 * access from HTML onclick handlers.
 */
let app;

document.addEventListener('DOMContentLoaded', () => {
  console.log('🏛️ Lines of the Legion: Initializing Command...');
  
  // Create the main application instance
  // This triggers the constructor in game-logic.js
  app = new ChessTheoryApp();
  
  // Attach to window for global access (required by ui-renderer button handlers)
  window.app = app;
});

/**
 * Error handling for critical failures
 */
window.onerror = function(message, source, lineno, colno, error) {
  console.error('⚔️ A tactical failure has occurred:', message, 'at', source, ':', lineno);
  return false;
};