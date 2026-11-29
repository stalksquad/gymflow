# GymFlow: come ottenere l'APK

L'app è tutta in `www/index.html`. Questo progetto la trasforma in un'app Android (Capacitor).
Ci sono due strade. La prima non richiede di installare niente.

## Strada 1: GitHub crea l'APK per te (gratis, circa 5 minuti)

1. Crea un account su https://github.com (se non ce l'hai).
2. In alto a destra premi **+** e poi **New repository**. Dagli un nome, per esempio `gymflow`, e premi **Create repository**.
3. Nella pagina del repository premi **uploading an existing file**, poi trascina **tutto il contenuto** di questa cartella (le cartelle `www`, `assets`, `native`, `.github` e i file `package.json`, `capacitor.config.json`). Premi **Commit changes**.
   - Se la cartella `.github` non viene caricata (su alcuni computer le cartelle che iniziano con il punto sono nascoste), fai così: **Add file** e poi **Create new file**, scrivi come nome `.github/workflows/build-apk.yml`, incolla il contenuto del file `build-apk.yml` e premi **Commit changes**.
4. Apri la scheda **Actions**: parte da sola la build "Crea APK GymFlow". Aspetta la spunta verde (4-6 minuti).
5. Dal telefono apri la pagina del repository, poi **Releases** (colonna di destra). Scarica `GymFlow.apk`.
6. Apri il file sul telefono. Android ti chiederà di consentire l'installazione da questa fonte: accetta e installa.

Ogni volta che modifichi un file su GitHub parte una nuova build con un nuovo APK.

## Strada 2: con Android Studio sul tuo computer

Serve Node.js 20 o più recente e Android Studio.

```
npm install
npx cap add android
cp native/MainActivity.java android/app/src/main/java/it/gymflow/app/MainActivity.java
npx cap sync android
npx cap open android
```

In Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
Aggiungi in `android/app/src/main/AndroidManifest.xml`, prima di `</manifest>`:

```
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.VIBRATE" />
```

## L'IA dentro l'app

- **Senza configurare niente** funziona il *coach integrato*, che va anche offline. Sceglie i muscoli riposati da più tempo, mette un riscaldamento cardio all'inizio e riparte dai tuoi ultimi pesi. Aggiunge un solo piccolo step quando chiudi tutte le serie per due volte di fila senza fatica.
- **Con Claude o Gemini** (Impostazioni, ingranaggio in alto: scegli il servizio, incolla la chiave, premi "Prova la connessione") l'app riconosce l'attrezzo dalla foto e crea piani più su misura. L'app blocca comunque gli aumenti di peso troppo grandi.
  - Chiave Gemini: https://aistudio.google.com, poi "Get API key". Il modello lo sceglie l'app da sola (il "flash" più recente), oppure lo scrivi tu.
  - Chiave Claude: https://console.anthropic.com
- **I miei attrezzi** (in Impostazioni): aggiungi le macchine della tua palestra con nome, gruppo muscolare, simbolo e carico di partenza. Gli attrezzi cardio usano velocità o livello e i minuti. Tapis roulant, cyclette, ellittica, vogatore e stair climber ci sono già.

## Dati

Tutto è salvato sul telefono. In Impostazioni trovi **Copia backup** e **Incolla backup** per spostare i dati su un altro telefono.
