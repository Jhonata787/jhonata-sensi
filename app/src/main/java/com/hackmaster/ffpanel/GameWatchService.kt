package com.hackmaster.ffpanel

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent
import java.util.concurrent.CopyOnWriteArrayList

/**
 * Serviço de acessibilidade mínimo: só observa qual app está em primeiro plano
 * (TYPE_WINDOW_STATE_CHANGED). Não lê conteúdo de tela, não toca, não faz gestos.
 * Com ele o painel pode "seguir o jogo": aparece quando o Free Fire está aberto.
 */
class GameWatchService : AccessibilityService() {

    companion object {
        @Volatile var connected = false
        @Volatile var foreground: String = ""
        val listeners = CopyOnWriteArrayList<() -> Unit>()
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        connected = true
        for (l in listeners) l()
    }

    override fun onAccessibilityEvent(e: AccessibilityEvent?) {
        if (e == null || e.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkg = e.packageName?.toString() ?: return
        // ignora janelas transitórias do sistema (barra de status, teclado)
        if (pkg.contains("systemui") || pkg.contains("inputmethod") || pkg.contains("keyboard")) return
        if (pkg != foreground) {
            foreground = pkg
            for (l in listeners) l()
        }
    }

    override fun onInterrupt() {}

    override fun onUnbind(intent: Intent?): Boolean {
        connected = false
        foreground = ""
        for (l in listeners) l()
        return super.onUnbind(intent)
    }
}
