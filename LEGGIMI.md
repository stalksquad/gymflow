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

- **Senza configurare niente** funziona il *coach integrato*, offline. Sceglie i muscoli riposati da più tempo, riparte dai tuoi ultimi pesi e aggiunge un solo piccolo step (2,5 kg, 5 kg su leg press e calf) quando chiudi tutte le serie per due volte di fila senza segnarle come "Dura". Lo fa al massimo su 2 esercizi per seduta.
- **Con una chiave API di Anthropic** (Impostazioni, ingranaggio in alto) si attiva Claude. Riconosce l'attrezzo dalla foto e crea piani più su misura, con le stesse regole di prudenza: l'app blocca comunque gli aumenti di peso troppo grandi. La chiave la crei su https://console.anthropic.com e l'uso si paga a consumo (pochi centesimi a piano). Resta salvata solo sul telefono.

## Dati

Tutto è salvato sul telefono. In Impostazioni trovi **Copia backup** e **Incolla backup** per spostare i dati su un altro telefono.
