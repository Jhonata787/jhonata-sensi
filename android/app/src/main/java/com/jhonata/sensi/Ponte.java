package com.jhonata.sensi;

import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Locale;

/**
 * window.JSNativo (contrato em js/ia/voz.js). Os métodos chegam na thread do
 * JavascriptInterface; SpeechRecognizer e TTS só são tocados na thread principal.
 */
public class Ponte {
    private static final Locale PT_BR = new Locale("pt", "BR");

    private final MainActivity tela;
    private final WebView web;
    private final Handler principal = new Handler(Looper.getMainLooper());
    private final AudioManager audio;

    private SpeechRecognizer ouvido;
    private TextToSpeech voz;
    private boolean vozPronta, vozFalhou;
    private String falaPendente, idPendente;
    private AudioFocusRequest foco;
    private boolean comFoco;

    Ponte(MainActivity tela, WebView web) {
        this.tela = tela;
        this.web = web;
        this.audio = (AudioManager) tela.getSystemService(Context.AUDIO_SERVICE);
    }

    boolean online() {
        ConnectivityManager c = (ConnectivityManager) tela.getSystemService(Context.CONNECTIVITY_SERVICE);
        return c.getActiveNetwork() != null;
    }

    private void evento(String tipo, String chave, String valor, String id) {
        JSONObject d = new JSONObject();
        try {
            if (chave != null) d.put(chave, valor);
            if (id != null) d.put("id", id);
        } catch (JSONException e) {
            return;
        }
        final String js = "window.__vozEvento&&window.__vozEvento(" + JSONObject.quote(tipo) + "," + d + ")";
        principal.post(() -> web.evaluateJavascript(js, null));
    }

    @JavascriptInterface
    public void permissao() {
        principal.post(() -> {
            if (!SpeechRecognizer.isRecognitionAvailable(tela)) evento("permissao", "status", "indisponivel", null);
            else {
                prepararVoz();
                tela.pedirMicrofone();
            }
        });
    }

    void respostaPermissao(boolean ok) {
        evento("permissao", "status", ok ? "ok" : "negado", null);
    }

    @JavascriptInterface
    public void ouvir() {
        principal.post(() -> {
            soltarOuvido();
            pegarFoco();
            try {
                ouvido = SpeechRecognizer.createSpeechRecognizer(tela);
                ouvido.setRecognitionListener(new Escuta());
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR")
                        .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                        .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, tela.getPackageName());
                ouvido.startListening(i);
            } catch (RuntimeException e) {
                evento("erroOuvir", "erro", "outro", null);
            }
        });
    }

    private class Escuta implements RecognitionListener {
        private final SpeechRecognizer dono = ouvido;

        private String primeiro(Bundle b) {
            ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            return l == null || l.isEmpty() ? "" : l.get(0);
        }

        @Override public void onResults(Bundle b) {
            if (dono == ouvido) evento("resultado", "texto", primeiro(b), null);
        }

        @Override public void onPartialResults(Bundle b) {
            if (dono == ouvido) evento("parcial", "texto", primeiro(b), null);
        }

        @Override public void onError(int erro) {
            if (dono != ouvido) return;
            String e;
            if (erro == SpeechRecognizer.ERROR_NO_MATCH || erro == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) e = "nada";
            else if (erro == SpeechRecognizer.ERROR_NETWORK || erro == SpeechRecognizer.ERROR_NETWORK_TIMEOUT
                    || erro == SpeechRecognizer.ERROR_SERVER) e = "rede";
            else if (erro == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) e = "negado";
            else e = "outro";
            evento("erroOuvir", "erro", e, null);
        }

        @Override public void onReadyForSpeech(Bundle b) { }
        @Override public void onBeginningOfSpeech() { }
        @Override public void onRmsChanged(float v) { }
        @Override public void onBufferReceived(byte[] b) { }
        @Override public void onEndOfSpeech() { }
        @Override public void onEvent(int t, Bundle b) { }
    }

    private void soltarOuvido() {
        if (ouvido == null) return;
        SpeechRecognizer r = ouvido;
        ouvido = null;
        try {
            r.cancel();
            r.destroy();
        } catch (RuntimeException e) {
            /* serviço de voz já desconectado */
        }
    }

    @JavascriptInterface
    public void pararEscuta() {
        principal.post(this::soltarOuvido);
    }

    private void prepararVoz() {
        if (voz != null && !vozFalhou) return;
        vozPronta = vozFalhou = false;
        voz = new TextToSpeech(tela, status -> principal.post(() -> {
            if (status != TextToSpeech.SUCCESS) vozFalhou = true;
            else {
                vozPronta = true;
                voz.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { evento("falou", null, null, id); }
                    @Override public void onError(String id) { evento("falou", "erro", "outro", id); }
                });
            }
            if (falaPendente != null) dizer(falaPendente, idPendente);
            falaPendente = idPendente = null;
        }));
    }

    private void dizer(String texto, String id) {
        if (vozFalhou || voz.isLanguageAvailable(PT_BR) < TextToSpeech.LANG_AVAILABLE) {
            evento("falou", "erro", "sem_voz", id);
            return;
        }
        voz.setLanguage(PT_BR);
        pegarFoco();
        if (voz.speak(texto, TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) {
            evento("falou", "erro", "outro", id);
        }
    }

    @JavascriptInterface
    public void falar(String texto, String id) {
        principal.post(() -> {
            soltarOuvido();
            prepararVoz();
            if (vozPronta) dizer(texto, id);
            else {
                falaPendente = texto;
                idPendente = id;
            }
        });
    }

    @JavascriptInterface
    public void pararFala() {
        principal.post(() -> {
            falaPendente = idPendente = null;
            if (voz != null) voz.stop();
        });
    }

    @JavascriptInterface
    public void vivaVoz(boolean ligado) {
        principal.post(() -> {
            audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
            if (voz != null) voz.setAudioAttributes(atributos(AudioAttributes.USAGE_VOICE_COMMUNICATION));
            if (Build.VERSION.SDK_INT >= 31) {
                int tipo = ligado ? AudioDeviceInfo.TYPE_BUILTIN_SPEAKER : AudioDeviceInfo.TYPE_BUILTIN_EARPIECE;
                for (AudioDeviceInfo d : audio.getAvailableCommunicationDevices()) {
                    if (d.getType() == tipo) {
                        audio.setCommunicationDevice(d);
                        break;
                    }
                }
            } else {
                audio.setSpeakerphoneOn(ligado);
            }
        });
    }

    private static AudioAttributes atributos(int uso) {
        return new AudioAttributes.Builder().setUsage(uso).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }

    /* Só encerra a conversa em perda definitiva do foco ou ligação: o próprio reconhecedor
       pede foco temporário a cada escuta. */
    private final AudioManager.OnAudioFocusChangeListener aoMudarFoco = mudanca -> {
        int modo = ((AudioManager) tela().getSystemService(Context.AUDIO_SERVICE)).getMode();
        if (mudanca == AudioManager.AUDIOFOCUS_LOSS || modo == AudioManager.MODE_RINGTONE || modo == AudioManager.MODE_IN_CALL) {
            interromper();
        }
    };

    private Context tela() {
        return tela;
    }

    @SuppressWarnings("deprecation")
    private void pegarFoco() {
        if (comFoco) return;
        if (Build.VERSION.SDK_INT >= 26) {
            foco = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                    .setAudioAttributes(atributos(AudioAttributes.USAGE_ASSISTANT))
                    .setOnAudioFocusChangeListener(aoMudarFoco, principal)
                    .build();
            comFoco = audio.requestAudioFocus(foco) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        } else {
            comFoco = audio.requestAudioFocus(aoMudarFoco, AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        }
    }

    @SuppressWarnings("deprecation")
    private void encerrarAgora() {
        falaPendente = idPendente = null;
        soltarOuvido();
        if (voz != null) {
            voz.stop();
            voz.setAudioAttributes(atributos(AudioAttributes.USAGE_MEDIA));
        }
        if (comFoco) {
            if (Build.VERSION.SDK_INT >= 26) audio.abandonAudioFocusRequest(foco);
            else audio.abandonAudioFocus(aoMudarFoco);
            comFoco = false;
        }
        if (audio.getMode() == AudioManager.MODE_IN_COMMUNICATION) {
            if (Build.VERSION.SDK_INT >= 31) audio.clearCommunicationDevice();
            else audio.setSpeakerphoneOn(false);
            audio.setMode(AudioManager.MODE_NORMAL);
        }
    }

    @JavascriptInterface
    public void encerrar() {
        principal.post(this::encerrarAgora);
    }

    /** App saiu da tela ou chegou ligação: avisa a página e solta microfone e voz. */
    void interromper() {
        if (ouvido == null && !comFoco) return;
        evento("interrompido", null, null, null);
        encerrarAgora();
    }

    void liberar() {
        encerrarAgora();
        if (voz != null) voz.shutdown();
    }

    @JavascriptInterface
    public void salvarArquivo(String nome, String mime, String base64) {
        String limpo = nome.replaceAll("[^\\p{L}\\p{N} ._-]", "_");
        String aviso;
        try {
            byte[] dados = Base64.decode(base64, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, limpo);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = tela.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = tela.getContentResolver().openOutputStream(u)) {
                    o.write(dados);
                }
                aviso = "Salvo em Downloads: " + limpo;
            } else {
                File f = new File(tela.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), limpo);
                try (OutputStream o = new FileOutputStream(f)) {
                    o.write(dados);
                }
                aviso = "Salvo em " + f.getAbsolutePath();
            }
        } catch (Exception e) {
            aviso = "Não consegui salvar o arquivo";
        }
        final String texto = aviso;
        principal.post(() -> Toast.makeText(tela, texto, Toast.LENGTH_LONG).show());
    }
}
