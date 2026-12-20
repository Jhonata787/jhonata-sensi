package com.hackmaster.ffpanel

import android.content.Context
import android.content.SharedPreferences

object K {
    // Aimbot (simulador)
    const val AIM_ENABLED = "aim_enabled"
    const val AIM_FOV = "aim_fov"
    const val FOV_CIRCLE = "fov_circle"
    const val FOV_SIZE = "fov_size"
    const val FOV_COLOR = "fov_color"
    const val FOV_TRANSP = "fov_transp"
    const val AIM_PRECISION = "aim_precision"
    const val AIM_SENS = "aim_sens"
    const val AIM_SPEED = "aim_speed"
    const val AIM_SMOOTH = "aim_smooth"
    const val HEAD_VIZ = "head_viz"
    const val AIM_RANGE = "aim_range"

    // ESP (simulador)
    const val ESP_ENABLED = "esp_enabled"
    const val ESP_BOX = "esp_box"
    const val ESP_LINE = "esp_line"
    const val ESP_NAME = "esp_name"
    const val ESP_DIST = "esp_dist"
    const val ESP_HEALTH = "esp_health"
    const val ESP_SKEL = "esp_skel"
    const val ESP_RADAR = "esp_radar"
    const val ESP_COLOR = "esp_color"
    const val ESP_THICK = "esp_thick"

    // Visual
    const val CROSS_ENABLED = "cross_enabled"
    const val CROSS_SIZE = "cross_size"
    const val CROSS_COLOR = "cross_color"
    const val CROSS_STYLE = "cross_style"
    const val CUSTOM_OVERLAY = "custom_overlay"
    const val PANEL_OPACITY = "panel_opacity"

    // Misc / interface
    const val QUICK_START = "quick_start"
    const val ACCENT = "accent"
    const val PANEL_W = "panel_w"
    const val FOLLOW_GAME = "follow_game"

    // Estado da janela flutuante
    const val WIN_X = "win_x"
    const val WIN_Y = "win_y"
    const val COLLAPSED = "collapsed"
}

object Prefs {
    private const val FILE = "ffpanel_prefs"

    lateinit var sp: SharedPreferences
        private set
    private var ready = false

    private val RED = Pal.SWATCHES[0]
    private val YELLOW = Pal.SWATCHES[2]
    private val GREEN = Pal.SWATCHES[3]
    private val CYAN = Pal.SWATCHES[4]

    val DEFAULTS: Map<String, Any> = mapOf(
        K.AIM_ENABLED to true,
        K.AIM_FOV to true,
        K.FOV_CIRCLE to true,
        K.FOV_SIZE to 110,
        K.FOV_COLOR to YELLOW,
        K.FOV_TRANSP to 45,
        K.AIM_PRECISION to 85,
        K.AIM_SENS to 50,
        K.AIM_SPEED to 60,
        K.AIM_SMOOTH to 40,
        K.HEAD_VIZ to true,
        K.AIM_RANGE to 120,

        K.ESP_ENABLED to true,
        K.ESP_BOX to true,
        K.ESP_LINE to false,
        K.ESP_NAME to true,
        K.ESP_DIST to true,
        K.ESP_HEALTH to true,
        K.ESP_SKEL to false,
        K.ESP_RADAR to true,
        K.ESP_COLOR to GREEN,
        K.ESP_THICK to 2,

        K.CROSS_ENABLED to true,
        K.CROSS_SIZE to 12,
        K.CROSS_COLOR to RED,
        K.CROSS_STYLE to 0,
        K.CUSTOM_OVERLAY to true,
        K.PANEL_OPACITY to 95,

        K.QUICK_START to false,
        K.ACCENT to CYAN,
        K.PANEL_W to 1,
        K.FOLLOW_GAME to false,

        K.WIN_X to 40,
        K.WIN_Y to 200,
        K.COLLAPSED to false
    )

    private val KEEP = setOf(K.WIN_X, K.WIN_Y, K.COLLAPSED)

    fun init(ctx: Context) {
        if (ready) return
        sp = ctx.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        ready = true
    }

    fun bool(k: String): Boolean = sp.getBoolean(k, DEFAULTS[k] as Boolean)
    fun int(k: String): Int = sp.getInt(k, DEFAULTS[k] as Int)
    fun setBool(k: String, v: Boolean) { sp.edit().putBoolean(k, v).apply() }
    fun setInt(k: String, v: Int) { sp.edit().putInt(k, v).apply() }

    /** Restaura tudo menos a posição/estado da janela flutuante. */
    fun resetAll() {
        val e = sp.edit()
        for ((k, v) in DEFAULTS) {
            if (k in KEEP) continue
            when (v) {
                is Boolean -> e.putBoolean(k, v)
                is Int -> e.putInt(k, v)
            }
        }
        e.apply()
    }
}
