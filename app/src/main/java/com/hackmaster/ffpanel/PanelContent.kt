package com.hackmaster.ffpanel

import android.content.Context
import android.content.SharedPreferences
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Simulador + abas (AIMBOT / ESP / VISUAL / MISC). Usado pela tela do app e pelo painel flutuante. */
class PanelContent(
    private val ctx: Context,
    private val actions: Actions,
    private val scrollHeightPx: Int,
    private val simHeightPx: Int,
    private val compact: Boolean
) {
    interface Actions {
        fun openFreeFire()
        fun minimizePanel()
        fun setPanelRunning(on: Boolean)
        fun requestAccessibility()
    }

    private val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
    private val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

    val root = LinearLayout(ctx)
    private val binder = Binder()
    private val sim = SimulatorView(ctx)
    private val tabViews = ArrayList<TextView>()
    private var pageHost: LinearLayout? = null
    private var tab = 0
    private var accent = 0

    private val prefListener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
        if (key == K.ACCENT) build() else binder.refresh()
    }
    private val stateListener: () -> Unit = { binder.refresh() }

    init {
        root.orientation = LinearLayout.VERTICAL
        build()
        Prefs.sp.registerOnSharedPreferenceChangeListener(prefListener)
        OverlayService.listeners.add(stateListener)
        GameWatchService.listeners.add(stateListener)
    }

    fun release() {
        Prefs.sp.unregisterOnSharedPreferenceChangeListener(prefListener)
        OverlayService.listeners.remove(stateListener)
        GameWatchService.listeners.remove(stateListener)
    }

    private fun build() {
        accent = Prefs.int(K.ACCENT)
        binder.clear()
        tabViews.clear()
        root.removeAllViews()

        val m = ctx.dp(8)
        val simLp = LinearLayout.LayoutParams(MATCH, simHeightPx)
        simLp.setMargins(m, m, m, ctx.dp(4))
        root.addView(sim, simLp)

        val bar = LinearLayout(ctx)
        bar.orientation = LinearLayout.HORIZONTAL
        bar.setPadding(m, ctx.dp(2), m, ctx.dp(2))
        val names = arrayOf("AIMBOT", "ESP", "VISUAL", "MISC")
        for (i in names.indices) {
            val t = Ui.tv(ctx, names[i], 12f, Pal.TEXT, true)
            t.gravity = Gravity.CENTER
            t.setPadding(0, ctx.dp(9), 0, ctx.dp(9))
            t.setOnClickListener { tab = i; showPage() }
            val lp = LinearLayout.LayoutParams(0, WRAP, 1f)
            lp.setMargins(ctx.dp(2), 0, ctx.dp(2), 0)
            bar.addView(t, lp)
            tabViews.add(t)
        }
        root.addView(bar, MATCH, WRAP)

        val scroll = ScrollView(ctx)
        scroll.isVerticalScrollBarEnabled = false
        scroll.overScrollMode = View.OVER_SCROLL_NEVER
        val host = LinearLayout(ctx)
        host.orientation = LinearLayout.VERTICAL
        host.setPadding(0, 0, 0, ctx.dp(8))
        scroll.addView(host, MATCH, WRAP)
        pageHost = host
        val slp = if (scrollHeightPx > 0) LinearLayout.LayoutParams(MATCH, scrollHeightPx)
        else LinearLayout.LayoutParams(MATCH, 0, 1f)
        root.addView(scroll, slp)

        showPage()
    }

    private fun showPage() {
        val host = pageHost ?: return
        binder.clear()
        host.removeAllViews()
        for (i in tabViews.indices) {
            val sel = i == tab
            tabViews[i].setTextColor(if (sel) accent else Pal.SUB)
            tabViews[i].background = if (sel) Ui.roundBg(Pal.CARD2, ctx.dpf(10f)) else null
        }
        sim.visibility = if (compact && tab == 3) View.GONE else View.VISIBLE
        val items: List<View> = when (tab) {
            0 -> aimPage()
            1 -> espPage()
            2 -> visualPage()
            else -> miscPage()
        }
        for (v in items) host.addView(v)
    }

    // --- atalhos de linhas ---
    private fun sw(label: String, key: String): View =
        Ui.switchRow(ctx, binder, label, accent, { Prefs.bool(key) }, { Prefs.setBool(key, it) })

    private fun sl(label: String, key: String, min: Int, max: Int, unit: String): View =
        Ui.sliderRow(ctx, binder, label, accent, min, max, unit, { Prefs.int(key) }, { Prefs.setInt(key, it) })

    private fun col(label: String, key: String): View =
        Ui.colorRow(ctx, binder, label, { Prefs.int(key) }, { Prefs.setInt(key, it) })

    private fun ch(label: String, key: String, opts: List<String>): View =
        Ui.choiceRow(ctx, binder, label, accent, opts, { Prefs.int(key) }, { Prefs.setInt(key, it) })

    private fun sec(text: String): View = Ui.section(ctx, text, accent)

    private fun btn(text: String, filled: Boolean, onClick: () -> Unit): View =
        Ui.button(ctx, text, accent, filled, onClick)

    // --- páginas ---
    private fun aimPage(): List<View> = listOf(
        sec("Mira · simulador"),
        sw("Aimbot (ativar)", K.AIM_ENABLED),
        sw("Aim FOV (limitar ao círculo)", K.AIM_FOV),
        sw("FOV Circle", K.FOV_CIRCLE),
        sl("FOV Size", K.FOV_SIZE, 30, 240, "dp"),
        col("FOV Color", K.FOV_COLOR),
        sl("FOV Transparency", K.FOV_TRANSP, 0, 95, "%"),
        sl("Aim Precision", K.AIM_PRECISION, 0, 100, "%"),
        sl("Aim Sensitivity", K.AIM_SENS, 1, 100, ""),
        sl("Aim Speed", K.AIM_SPEED, 1, 100, ""),
        sl("Aim Smoothing", K.AIM_SMOOTH, 0, 100, "%"),
        sw("Head Target Visualization", K.HEAD_VIZ),
        sl("Aim Range", K.AIM_RANGE, 20, 200, "m")
    )

    private fun espPage(): List<View> = listOf(
        sec("ESP · simulador"),
        sw("ESP (ativar)", K.ESP_ENABLED),
        sw("ESP Box", K.ESP_BOX),
        sw("ESP Line", K.ESP_LINE),
        sw("ESP Name", K.ESP_NAME),
        sw("ESP Distance", K.ESP_DIST),
        sw("ESP Health", K.ESP_HEALTH),
        sw("ESP Skeleton", K.ESP_SKEL),
        sw("ESP Radar", K.ESP_RADAR),
        col("ESP Color", K.ESP_COLOR),
        sl("ESP Thickness", K.ESP_THICK, 1, 8, "")
    )

    private fun visualPage(): List<View> = listOf(
        sec("Visual"),
        sw("FOV Circle", K.FOV_CIRCLE),
        sw("Crosshair", K.CROSS_ENABLED),
        sl("Crosshair Size", K.CROSS_SIZE, 4, 40, "dp"),
        col("Crosshair Color", K.CROSS_COLOR),
        ch("Crosshair Style", K.CROSS_STYLE, listOf("Cruz", "Ponto", "Anel", "T")),
        sw("Custom Overlay (grade + HUD)", K.CUSTOM_OVERLAY),
        sl("Opacidade do painel", K.PANEL_OPACITY, 30, 100, "%")
    )

    private fun miscPage(): List<View> = listOf(
        sec("Painel"),
        Ui.switchRow(ctx, binder, "Painel flutuante", accent,
            { OverlayService.running },
            { on -> actions.setPanelRunning(on); binder.refresh() }),
        sw("Inicialização rápida (abre o painel ao iniciar o app)", K.QUICK_START),
        Ui.switchRow(ctx, binder, "Seguir o jogo (usa Acessibilidade)", accent,
            { Prefs.bool(K.FOLLOW_GAME) },
            { on ->
                Prefs.setBool(K.FOLLOW_GAME, on)
                if (on && !Perm.a11yEnabled(ctx)) actions.requestAccessibility()
            }),
        btn("Minimizar painel", false) { actions.minimizePanel() },
        btn("Abrir Free Fire", true) { actions.openFreeFire() },
        sec("Configurações salvas"),
        Ui.info(ctx, "As " + Prefs.DEFAULTS.size + " configurações são salvas na hora e voltam ao reabrir o app."),
        btn("Restaurar padrões", false) { Prefs.resetAll() },
        btn("Zerar placar do simulador", false) { sim.resetStats() },
        sec("Personalização de interface"),
        col("Cor de destaque", K.ACCENT),
        ch("Largura do painel flutuante", K.PANEL_W, listOf("Compacto", "Normal", "Largo"))
    )
}
