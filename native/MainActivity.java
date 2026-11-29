package it.gymflow.app;

import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;
import java.util.Set;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GymVoicePlugin.class); // voce del coach
        super.onCreate(savedInstanceState);
        // Schermo sempre acceso mentre l'app è aperta: il timer non si ferma
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /** Sintesi vocale italiana di Android, usata dal coach durante il timer. */
    @CapacitorPlugin(name = "GymVoice")
    public static class GymVoicePlugin extends Plugin implements TextToSpeech.OnInitListener {
        private TextToSpeech tts;
        private boolean ready = false;
        private Voice best = null;

        @Override
        public void load() {
            tts = new TextToSpeech(getContext(), this);
        }

        @Override
        public void onInit(int status) {
            if (status != TextToSpeech.SUCCESS) return;
            tts.setLanguage(Locale.ITALY);
            try {
                tts.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            } catch (Throwable ignored) { }
            try {
                Set<Voice> all = tts.getVoices();
                if (all != null) {
                    for (Voice v : all) {
                        if (!"it".equals(v.getLocale().getLanguage())) continue;
                        if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue;
                        if (best == null || v.getQuality() > best.getQuality()
                                || (v.getQuality() == best.getQuality() && v.isNetworkConnectionRequired() && !best.isNetworkConnectionRequired())) {
                            best = v;
                        }
                    }
                }
                if (best != null) tts.setVoice(best);
            } catch (Throwable ignored) { }
            ready = true;
        }

        @PluginMethod
        public void speak(PluginCall call) {
            if (!ready || tts == null) { call.reject("voce non pronta"); return; }
            String text = call.getString("text", "");
            Float rate = call.getFloat("rate", 1.0f);
            Float pitch = call.getFloat("pitch", 1.0f);
            String name = call.getString("voice", "");
            try {
                Voice chosen = best;
                if (name != null && !name.isEmpty() && tts.getVoices() != null) {
                    for (Voice v : tts.getVoices()) if (v.getName().equals(name)) { chosen = v; break; }
                }
                if (chosen != null) tts.setVoice(chosen);
            } catch (Throwable ignored) { }
            tts.setSpeechRate(rate == null ? 1.0f : rate);
            tts.setPitch(pitch == null ? 1.0f : pitch);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "gym" + System.currentTimeMillis());
            call.resolve();
        }

        @PluginMethod
        public void stop(PluginCall call) {
            if (tts != null) tts.stop();
            call.resolve();
        }

        @PluginMethod
        public void voices(PluginCall call) {
            JSArray arr = new JSArray();
            try {
                if (tts != null && tts.getVoices() != null) {
                    int n = 0;
                    for (Voice v : tts.getVoices()) {
                        if (!"it".equals(v.getLocale().getLanguage())) continue;
                        if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue;
                        n++;
                        JSObject o = new JSObject();
                        o.put("name", v.getName());
                        String q = v.getQuality() >= Voice.QUALITY_VERY_HIGH ? "qualità altissima"
                                : v.getQuality() >= Voice.QUALITY_HIGH ? "qualità alta" : "qualità normale";
                        o.put("label", "Voce " + n + " · " + q + (v.isNetworkConnectionRequired() ? " · online" : ""));
                        arr.put(o);
                    }
                }
            } catch (Throwable ignored) { }
            JSObject res = new JSObject();
            res.put("voices", arr);
            call.resolve(res);
        }

        @Override
        protected void handleOnDestroy() {
            if (tts != null) { tts.stop(); tts.shutdown(); }
        }
    }
}
