// update-system.js - AJOUTEZ CES FONCTIONS À VOTRE CLASSE

async function checkSWUpdate() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      
      if (registration) {
        // Force la vérification
        await registration.update();
        
        // Vérifier si un nouveau SW est en attente
        if (registration.waiting) {
          console.log('🔄 Nouveau Service Worker en attente!');
          return {
            hasUpdate: true,
            waiting: registration.waiting,
            current: registration.active
          };
        }
      }
      
      return { hasUpdate: false };
      
    } catch (error) {
      console.error('❌ Erreur vérification SW:', error);
      return { hasUpdate: false };
    }
  }
  return { hasUpdate: false };
}

async function forceSWUpdate() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      
      if (registration && registration.waiting) {
        // Envoyer le message pour activer le nouveau SW
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        
        // Rediriger TOUS les onglets
        const clients = await registration.active.clients.matchAll();
        clients.forEach(client => {
          client.postMessage({ type: 'RELOAD_PAGE' });
        });
        
        // Redémarrer cet onglet
        setTimeout(() => {
          window.location.reload();
        }, 1000);
        
        return true;
      }
    } catch (error) {
      console.error('❌ Erreur force update:', error);
    }
  }
  return false;
}

// MODIFIEZ la fonction applyUpdate
async function applyUpdate() {
  console.log('🔄 Forçage de la mise à jour...');
  
  this.showToast('Application de la mise à jour...', 'info');
  
  // 1. Vider le cache du navigateur
  if ('caches' in window) {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
  }
  
  // 2. Vider le cache de l'application
  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map(r => r.unregister()));
  }
  
  // 3. Forcer le rechargement avec un cache-busting
  setTimeout(() => {
    window.location.href = window.location.href.split('?')[0] + '?forceUpdate=' + Date.now();
  }, 500);
}