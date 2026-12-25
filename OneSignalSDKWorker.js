importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
/* Modo offline (Bíblia sem internet) no mesmo worker do push:
   um único service worker por escopo, então o cache mora aqui junto
   com o OneSignal, sem um substituir o outro. */
importScripts("/sw.js?v=20261224d");
