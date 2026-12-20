package com.hackmaster.ffpanel

import android.Manifest
import android.app.Activity
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity(), PanelContent.Actions {

    private var content: PanelContent? = null
    private var btnPanel: TextView? = null
    private val permRows = ArrayList<Triple<View, () -> Boolean, TextView>>()
    private val stateListener: () -> Unit = { updateTop() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Prefs.init(this)
        window.statusBarColor = Pal.APPBG
        window.navigationBarColor = Pal.APPBG
        buildUi()
        OverlayService.listeners.add(stateListener)
        GameWatchService.listeners.add(stateListener)

        if (savedInstanceState == null && Prefs.bool(K.QUICK_START) &&
            Perm.canOverlay(this) && !OverlayService.running
        ) {
            OverlayService.start(this)
        }
    }

    override fun onResume() {
        super.onResume()
        updateTop()
    }

    override fun onDestroy() {
        OverlayService.listeners.remove(stateListener)
        GameWatchService.listeners.remove(stateListener)
        content?.release()
        super.onDestroy()
    }

    private fun buildUi() {
        val root = LinearLayout(this)
        root.orientation = LinearLayout.VERTICAL
        root.setBackgroundColor(Pal.APPBG)
        root.setPadding(dp(12), dp(12), dp(12), dp(8))
        val accent = Prefs.int(K.ACCENT)

        root.addView(Ui.tv(this, "FF PANEL", 22f, Pal.TEXT, true))
        root.addView(Ui.tv(this, "Painel externo · simulador de mira e ESP", 12f, Pal.SUB))

        // permissões
        val perms = LinearLayout(this)
        perms.orientation = LinearLayout.VERTICAL
        perms.background = Ui.roundBg(Pal.CARD, dpf(14f))
        perms.setPadding(dp(12), dp(8), dp(12), dp(8))
        addPerm(perms, "Exibir sobre outros apps", { Perm.canOverlay(this) }) {
            startActivity(Perm.overlayIntent(this))
        }
        addPerm(perms, "Notificações", { Perm.notificationsOk(this) }) {
            if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            } else {
                startActivity(Perm.notificationIntent(this))
            }
        }
        addPerm(perms, "Acessibilidade (mantém o painel no jogo)", { Perm.a11yEnabled(this) }) {
            startActivity(Perm.a11yIntent())
            Toast.makeText(this, "Ative \"FF Panel\" na lista", Toast.LENGTH_LONG).show()
        }
        val plp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        plp.topMargin = dp(10)
        root.addView(perms, plp)

        // botões principais
        val row = LinearLayout(this)
        row.orientation = LinearLayout.HORIZONTAL
        val bp = Ui.tv(this, "", 13f, Color.BLACK, true)
        bp.gravity = Gravity.CENTER
        bp.setPadding(0, dp(13), 0, dp(13))
        bp.background = Ui.roundBg(accent, dpf(12f))
        bp.setOnClickListener {
            if (OverlayService.running) OverlayService.stop(this) else setPanelRunning(true)
            updateTop()
        }
        btnPanel = bp
        val bf = Ui.tv(this, "Abrir Free Fire", 13f, Pal.TEXT, true)
        bf.gravity = Gravity.CENTER
        bf.setPadding(0, dp(13), 0, dp(13))
        bf.background = Ui.roundBg(Pal.CARD2, dpf(12f))
        bf.setOnClickListener { openFreeFire() }
        val l1 = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        l1.rightMargin = dp(6)
        val l2 = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        l2.leftMargin = dp(6)
        row.addView(bp, l1)
        row.addView(bf, l2)
        val rlp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        rlp.topMargin = dp(10)
        root.addView(row, rlp)

        // simulador + abas
        val pc = PanelContent(this, this, 0, dp(210), false)
        pc.root.background = Ui.roundBg(Pal.CARD, dpf(16f))
        content = pc
        val clp = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f)
        clp.topMargin = dp(10)
        root.addView(pc.root, clp)

        setContentView(root)
    }

    private fun addPerm(parent: LinearLayout, name: String, ok: () -> Boolean, onGrant: () -> Unit) {
        val r = LinearLayout(this)
        r.orientation = LinearLayout.HORIZONTAL
        r.gravity = Gravity.CENTER_VERTICAL
        r.setPadding(0, dp(4), 0, dp(4))
        val label = Ui.tv(this, name, 13f)
        r.addView(label, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val b = Ui.tv(this, "", 12f, Color.BLACK, true)
        b.gravity = Gravity.CENTER
        b.setPadding(dp(14), dp(7), dp(14), dp(7))
        b.setOnClickListener { onGrant() }
        r.addView(b, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        parent.addView(r)
        permRows.add(Triple(r, ok, b))
    }

    private fun updateTop() {
        val accent = Prefs.int(K.ACCENT)
        for ((_, ok, btn) in permRows) {
            if (ok()) {
                btn.text = "OK"
                btn.setTextColor(Color.BLACK)
                btn.background = Ui.roundBg(Pal.SWATCHES[3], dpf(10f))
                btn.isClickable = false
            } else {
                btn.text = "Permitir"
                btn.setTextColor(Color.BLACK)
                btn.background = Ui.roundBg(accent, dpf(10f))
                btn.isClickable = true
            }
        }
        btnPanel?.text = if (OverlayService.running) "Fechar painel" else "Abrir painel"
    }

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, res: IntArray) {
        super.onRequestPermissionsResult(code, perms, res)
        updateTop()
    }

    // ---------- PanelContent.Actions ----------
    override fun openFreeFire() {
        Launcher.openFreeFire(this)
    }

    override fun minimizePanel() {
        val s = OverlayService.instance
        if (s != null) {
            s.setCollapsed(true)
            Toast.makeText(this, "Painel minimizado", Toast.LENGTH_SHORT).show()
        } else {
            Toast.makeText(this, "Abra o painel flutuante primeiro", Toast.LENGTH_SHORT).show()
        }
    }

    override fun setPanelRunning(on: Boolean) {
        if (!on) {
            OverlayService.stop(this)
            return
        }
        if (!Perm.canOverlay(this)) {
            Toast.makeText(this, "Permita \"Exibir sobre outros apps\"", Toast.LENGTH_LONG).show()
            startActivity(Perm.overlayIntent(this))
            return
        }
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        }
        OverlayService.start(this)
    }

    override fun requestAccessibility() {
        startActivity(Perm.a11yIntent())
        Toast.makeText(this, "Ative \"FF Panel\" na lista", Toast.LENGTH_LONG).show()
    }
}
