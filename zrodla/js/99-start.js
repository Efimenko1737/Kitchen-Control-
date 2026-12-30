
loadLocal();draftsLoad();syncUI();setRole('manager');setTab('panel');initShared();
/* start bez internetu i powiadomienia: sw.js trzyma w telefonie ostatnią wersję strony */
if('serviceWorker'in navigator&&window.isSecureContext&&/^http/.test(location.protocol))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
