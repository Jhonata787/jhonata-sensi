package com.jhonata.sensi;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String HOST = "jhonata787.github.io";
    private static final String BASE = "/jhonata-sensi/";
    private static final int PEDIR_MIC = 1, ESCOLHER_ARQUIVO = 2;

    private WebView web;
    private Ponte ponte;
    private ValueCallback<Uri[]> arquivo;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        ponte = new Ponte(this, web);
        web.addJavascriptInterface(ponte, "JSNativo");
        web.setWebViewClient(new Cliente());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retorno, FileChooserParams p) {
                if (arquivo != null) arquivo.onReceiveValue(null);
                arquivo = retorno;
                try {
                    startActivityForResult(p.createIntent(), ESCOLHER_ARQUIVO);
                } catch (ActivityNotFoundException e) {
                    arquivo = null;
                    return false;
                }
                return true;
            }
        });
        if (estado == null || web.restoreState(estado) == null) web.loadUrl("https://" + HOST + BASE);
    }

    /** Serve os arquivos embutidos no endereço do site; só o app navega dentro do WebView. */
    private class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String caminho = u.getPath();
            if (!HOST.equals(u.getHost()) || caminho == null || !caminho.startsWith(BASE)) return null;
            String nome = caminho.substring(BASE.length());
            if (nome.isEmpty()) nome = "index.html";
            /* avisos e teste de conexão vêm da internet */
            if (nome.equals("ping.txt") || (nome.equals("novidades.json") && ponte.online())) return null;
            try {
                return new WebResourceResponse(tipo(nome), "UTF-8", getAssets().open("www/" + nome));
            } catch (IOException e) {
                Map<String, String> h = new HashMap<>();
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(BASE)) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (ActivityNotFoundException e) {
                /* nenhum app abre o link */
            }
            return true;
        }
    }

    private static String tipo(String n) {
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".woff")) return "font/woff";
        if (n.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    void pedirMicrofone() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            ponte.respostaPermissao(true);
        } else {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PEDIR_MIC);
        }
    }

    @Override
    public void onRequestPermissionsResult(int codigo, String[] p, int[] r) {
        if (codigo == PEDIR_MIC) ponte.respostaPermissao(r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED);
    }

    @Override
    protected void onActivityResult(int codigo, int resultado, Intent dados) {
        if (codigo != ESCOLHER_ARQUIVO || arquivo == null) return;
        arquivo.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, dados));
        arquivo = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        web.saveState(b);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onStop() {
        super.onStop();
        ponte.interromper();
    }

    @Override
    protected void onDestroy() {
        ponte.liberar();
        web.destroy();
        super.onDestroy();
    }
}
