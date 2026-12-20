package com.hackmaster.ffpanel

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/** Painel flutuante (janela de sobreposição) mantido por um serviço em primeiro plano. */
class OverlayService : Service() {

    companion object {
        const val ACTION_STOP = "com.hackmaster.ffpanel.STOP"
        private const val CH = "ffpanel_overlay"
        private const val NID = 7

        @Volatile var instance: OverlayService? = null
        @Volatile var running = false
        val listeners = CopyOnWriteArrayList<() -> Unit>()
        private val main = Handler(Looper.getMainLooper())

        fun notifyState() {
            main.post { for (l in listeners) l() }
        }

        fun start(ctx: Context) {
            running = true
            val i = Intent(ctx, OverlayService::class.java)
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
        }

        fun stop(ctx: Context) {
            ctx.stopService(Intent(ctx, OverlayService::class.java))
            running = false
            notifyState()
        }
    }

    private var wm: WindowManager? = null
    private var rootView: FrameLayout? = null
    private var panel: LinearLayout? = null
    private var bubble: TextView? = null
    private var titleTv: TextView? = null
    private var content: PanelContent? = null
    private var lp: WindowManager.LayoutParams? = null
    private var attached = false
    private var collapsed = false

    private val actions = object : PanelContent.Actions {
        override fun openFreeFire() { Launcher.openFreeFire(this@OverlayService) }
        override fun minimizePanel() { setCollapsed(true) }
        override fun setPanelRunning(on: Boolean) { if (!on) stopSelf() }
        override fun requestAccessibility() {
            try { startActivity(Perm.a11yIntent()) } catch (_: Exception) {}
            Toast.makeText(this@OverlayService, "Ative \"FF Panel\" em Acessibilidade", Toast.LENGTH_LONG).show()
        }
    }

    private val prefListener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
        when (key) {
            K.ACCENT -> applyTheme()
            K.PANEL_W -> applyWidth()
            K.PANEL_OPACITY -> applyOpacity()
            K.FOLLOW_GAME -> applyFollow()
        }
    }
    private val gameListener: () -> Unit = { main.post { applyFollow() } }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        Prefs.init(this)
        startAsForeground()
        if (!Perm.canOverlay(this)) {
            Toast.makeText(this, "Permita \"Exibir sobre outros apps\" para abrir o painel", Toast.LENGTH_LONG).show()
            stopSelf()
            return
        }
        instance = this
        running = true
        wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        buildOverlay()
        Prefs.sp.registerOnSharedPreferenceChangeListener(prefListener)
        GameWatchService.listeners.add(gameListener)
        applyFollow()
        notifyState()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent != null && ACTION_STOP == intent.action) stopSelf()
        return START_NOT_STICKY
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        rootView?.post { clampAndUpdate() }
    }

    override fun onDestroy() {
        instance = null
        running = false
        try { Prefs.sp.unregisterOnSharedPreferenceChangeListener(prefListener) } catch (_: Exception) {}
        GameWatchService.listeners.remove(gameListener)
        content?.release()
        val v = rootView
        if (attached && v != null) {
            try { wm?.removeView(v) } catch (_: Exception) {}
        }
        attached = false
        notifyState()
        super.onDestroy()
    }

    // ---------- notificação / primeiro plano ----------
    private fun startAsForeground() {
        val imm = if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0
        val stopPi = PendingIntent.getService(
            this, 0, Intent(this, OverlayService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT or imm
        )
        val openPi = PendingIntent.getActivity(
            this, 1, Intent(this, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or imm
        )
        val b: Notification.Builder
        if (Build.VERSION.SDK_INT >= 26) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(
                NotificationChannel(CH, "Painel flutuante", NotificationManager.IMPORTANCE_LOW)
            )
            b = Notification.Builder(this, CH)
        } else {
            b = Notification.Builder(this)
        }
        b.setSmallIcon(android.R.drawable.ic_menu_manage)
            .setContentTitle("FF Panel ativo")
            .setContentText("Painel flutuante aberto")
            .setContentIntent(openPi)
            .setOngoing(true)
        b.addAction(0, "Fechar painel", stopPi)
        val n = b.build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NID, n)
        }
    }

    // ---------- janela ----------
    private fun panelWidthPx(): Int {
        val dm = resources.displayMetrics
        val dps = intArrayOf(300, 340, 400)[Prefs.int(K.PANEL_W).coerceIn(0, 2)]
        return min(dp(dps), dm.widthPixels - dp(16))
    }

    private fun buildOverlay() {
        val dm = resources.displayMetrics
        val simH = min(dp(150), (dm.heightPixels * 0.22f).toInt())
        val scrollH = min(dp(280), (dm.heightPixels * 0.38f).toInt())
        val accent = Prefs.int(K.ACCENT)

        val rootV = FrameLayout(this)

        // painel expandido
        val pnl = LinearLayout(this)
        pnl.orientation = LinearLayout.VERTICAL
        pnl.background = Ui.roundBg(Pal.APPBG, dpf(16f), accent, dp(1))

        val header = LinearLayout(this)
        header.orientation = LinearLayout.HORIZONTAL
        header.gravity = Gravity.CENTER_VERTICAL
        header.setPadding(dp(14), dp(4), dp(4), dp(0))
        val title = Ui.tv(this, "FF PANEL", 14f, accent, true)
        titleTv = title
        header.addView(title, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val minB = Ui.tv(this, "—", 18f, Pal.TEXT, true)
        minB.setPadding(dp(14), dp(8), dp(14), dp(8))
        minB.setOnClickListener { setCollapsed(true) }
        header.addView(minB)
        val closeB = Ui.tv(this, "X", 16f, Pal.TEXT, true)
        closeB.setPadding(dp(14), dp(8), dp(14), dp(8))
        closeB.setOnClickListener { stopSelf() }
        header.addView(closeB)
        pnl.addView(header, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)

        val pc = PanelContent(this, actions, scrollH, simH, true)
        content = pc
        pnl.addView(pc.root, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        rootV.addView(pnl, FrameLayout.LayoutParams(panelWidthPx(), ViewGroup.LayoutParams.WRAP_CONTENT))

        // bolha minimizada
        val bub = Ui.tv(this, "FF", 14f, Color.BLACK, true)
        bub.gravity = Gravity.CENTER
        bub.background = Ui.roundBg(accent, dpf(24f))
        rootV.addView(bub, FrameLayout.LayoutParams(dp(48), dp(48)))

        panel = pnl
        bubble = bub
        rootView = rootV

        val type = if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        else WindowManager.LayoutParams.TYPE_PHONE
        val params = WindowManager.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        )
        params.gravity = Gravity.TOP or Gravity.START
        params.x = Prefs.int(K.WIN_X)
        params.y = Prefs.int(K.WIN_Y)
        lp = params

        attachDrag(header, null)
        attachDrag(bub) { setCollapsed(false) }

        collapsed = Prefs.bool(K.COLLAPSED)
        pnl.visibility = if (collapsed) View.GONE else View.VISIBLE
        bub.visibility = if (collapsed) View.VISIBLE else View.GONE
        rootV.alpha = Prefs.int(K.PANEL_OPACITY) / 100f

        try {
            wm?.addView(rootV, params)
            attached = true
            rootV.post { clampAndUpdate() }
        } catch (e: Exception) {
            Toast.makeText(this, "Não foi possível abrir o painel", Toast.LENGTH_LONG).show()
            stopSelf()
        }
    }

    private fun attachDrag(v: View, onTap: (() -> Unit)?) {
        var sx = 0f
        var sy = 0f
        var ox = 0
        var oy = 0
        var moved = false
        val slop = dp(8)
        v.setOnTouchListener { _, e ->
            val params = lp
            if (params != null) {
                when (e.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        sx = e.rawX; sy = e.rawY; ox = params.x; oy = params.y; moved = false
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val dx = e.rawX - sx
                        val dy = e.rawY - sy
                        if (!moved && (abs(dx) > slop || abs(dy) > slop)) moved = true
                        if (moved) {
                            params.x = (ox + dx).toInt()
                            params.y = (oy + dy).toInt()
                            clampAndUpdate()
                        }
                    }
                    MotionEvent.ACTION_UP -> {
                        if (moved) {
                            Prefs.setInt(K.WIN_X, params.x)
                            Prefs.setInt(K.WIN_Y, params.y)
                        } else {
                            onTap?.invoke()
                        }
                    }
                }
            }
            true
        }
    }

    private fun clampAndUpdate() {
        val params = lp ?: return
        val v = rootView ?: return
        val dm = resources.displayMetrics
        params.x = params.x.coerceIn(0, max(0, dm.widthPixels - v.width))
        params.y = params.y.coerceIn(0, max(0, dm.heightPixels - v.height))
        if (attached) {
            try { wm?.updateViewLayout(v, params) } catch (_: Exception) {}
        }
    }

    fun setCollapsed(c: Boolean) {
        collapsed = c
        Prefs.setBool(K.COLLAPSED, c)
        panel?.visibility = if (c) View.GONE else View.VISIBLE
        bubble?.visibility = if (c) View.VISIBLE else View.GONE
        rootView?.post { clampAndUpdate() }
    }

    // ---------- reações às configurações ----------
    private fun applyTheme() {
        val a = Prefs.int(K.ACCENT)
        titleTv?.setTextColor(a)
        panel?.background = Ui.roundBg(Pal.APPBG, dpf(16f), a, dp(1))
        bubble?.background = Ui.roundBg(a, dpf(24f))
    }

    private fun applyWidth() {
        val p = panel ?: return
        val l = p.layoutParams
        l.width = panelWidthPx()
        p.layoutParams = l
        rootView?.post { clampAndUpdate() }
    }

    private fun applyOpacity() {
        rootView?.alpha = Prefs.int(K.PANEL_OPACITY) / 100f
    }

    /** Com "Seguir o jogo": o painel só aparece com o Free Fire (ou este app) em primeiro plano. */
    private fun applyFollow() {
        val v = rootView ?: return
        if (!Prefs.bool(K.FOLLOW_GAME) || !GameWatchService.connected) {
            v.visibility = View.VISIBLE
            return
        }
        val fg = GameWatchService.foreground
        val show = fg.isEmpty() || Launcher.isGame(fg) || fg == packageName
        v.visibility = if (show) View.VISIBLE else View.GONE
    }
}
