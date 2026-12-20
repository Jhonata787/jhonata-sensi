package com.hackmaster.ffpanel

import android.content.Context
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.view.MotionEvent
import android.view.View
import java.util.Random
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Campo de treino do próprio app. Todas as opções de Aimbot / ESP / Visual agem
 * apenas aqui: bots virtuais + mira virtual controlada pelo dedo.
 */
class SimulatorView(ctx: Context) : View(ctx) {

    private class Bot(val name: String) {
        var x = 0.5f
        var vx = 0.08f
        var dist = 80f
        var dd = 10f
        var hp = 100f
    }

    private class Geo {
        var fx = 0f; var fy = 0f; var bh = 0f; var bw = 0f
        var hx = 0f; var hy = 0f; var hr = 0f
    }

    private val bots = Array(3) { Bot("Bot" + (it + 1)) }
    private val geo = Array(3) { Geo() }
    private val rnd = Random()
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val tp = Paint(Paint.ANTI_ALIAS_FLAG)

    private var ready = false
    private var last = 0L
    private var t = 0f
    private var fps = 60f
    private var rx = 0.5f
    private var ry = 0.45f
    private var lockIdx = -1
    private var jx = 0f
    private var jy = 0f
    private var jt = 0f
    private var hold = 0f
    private var flash = 0f
    private var headshots = 0

    init {
        val bg = Ui.roundBg(0xFF0B0E14.toInt(), ctx.dpf(12f))
        background = bg
        clipToOutline = true
        tp.typeface = android.graphics.Typeface.DEFAULT_BOLD
    }

    fun resetStats() {
        headshots = 0
        hold = 0f
        for (b in bots) respawn(b)
    }

    private fun respawn(b: Bot) {
        b.x = 0.15f + rnd.nextFloat() * 0.7f
        b.vx = (if (rnd.nextBoolean()) 1f else -1f) * (0.04f + rnd.nextFloat() * 0.09f)
        b.dist = 25f + rnd.nextFloat() * 160f
        b.dd = (if (rnd.nextBoolean()) 1f else -1f) * (6f + rnd.nextFloat() * 14f)
        b.hp = 100f
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        last = 0L
    }

    override fun onTouchEvent(e: MotionEvent): Boolean {
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                parent?.requestDisallowInterceptTouchEvent(true)
                setReticle(e.x, e.y)
            }
            MotionEvent.ACTION_MOVE -> setReticle(e.x, e.y)
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL ->
                parent?.requestDisallowInterceptTouchEvent(false)
        }
        return true
    }

    private fun setReticle(x: Float, y: Float) {
        if (width > 0 && height > 0) {
            rx = (x / width).coerceIn(0f, 1f)
            ry = (y / height).coerceIn(0f, 1f)
        }
    }

    private fun computeGeo(i: Int, w: Float, h: Float) {
        val b = bots[i]
        val g = geo[i]
        val frac = 0.55f * 25f / (b.dist + 15f)
        g.bh = max(h * frac, context.dpf(26f))
        g.bw = g.bh * 0.42f
        g.fx = b.x * w
        g.fy = (0.55f + 0.38f * (1f - b.dist / 230f)).coerceIn(0.5f, 0.95f) * h
        g.hr = max(g.bh * 0.085f, context.dpf(3f))
        g.hx = g.fx
        g.hy = g.fy - g.bh + g.hr
    }

    private fun step(dt: Float, w: Float, h: Float) {
        for (i in bots.indices) {
            val b = bots[i]
            b.x += b.vx * dt
            if (b.x < 0.1f) { b.x = 0.1f; b.vx = abs(b.vx) }
            else if (b.x > 0.9f) { b.x = 0.9f; b.vx = -abs(b.vx) }
            b.dist += b.dd * dt
            if (b.dist < 20f) { b.dist = 20f; b.dd = abs(b.dd) }
            else if (b.dist > 200f) { b.dist = 200f; b.dd = -abs(b.dd) }
            b.hp = 55f + 45f * sin(t * 0.7f + i * 2.1f)
            computeGeo(i, w, h)
        }

        val aimOn = Prefs.bool(K.AIM_ENABLED)
        val useFov = Prefs.bool(K.AIM_FOV)
        val fovR = context.dpf(Prefs.int(K.FOV_SIZE).toFloat())
        val range = Prefs.int(K.AIM_RANGE)
        var rpx = rx * w
        var rpy = ry * h

        lockIdx = -1
        if (aimOn) {
            var best = Float.MAX_VALUE
            for (i in bots.indices) {
                if (bots[i].dist > range) continue
                val d = hypot(geo[i].hx - rpx, geo[i].hy - rpy)
                if (useFov && d > fovR) continue
                if (d < best) { best = d; lockIdx = i }
            }
        }

        if (lockIdx >= 0) {
            val g = geo[lockIdx]
            jt -= dt
            if (jt <= 0f) {
                jt = 0.3f
                val prec = Prefs.int(K.AIM_PRECISION) / 100f
                val rad = (1f - prec) * g.bh * 0.4f * sqrt(rnd.nextFloat())
                val ang = rnd.nextFloat() * 6.2832f
                jx = cos(ang) * rad
                jy = sin(ang) * rad
            }
            val speed = Prefs.int(K.AIM_SPEED) / 100f
            val sens = Prefs.int(K.AIM_SENS) / 100f
            val smooth = Prefs.int(K.AIM_SMOOTH) / 100f
            val k = speed * (0.3f + 1.7f * sens) * 18f * (1f - 0.9f * smooth)
            val a = 1f - exp(-k * dt)
            rpx += (g.hx + jx - rpx) * a
            rpy += (g.hy + jy - rpy) * a
        }
        rpx = rpx.coerceIn(0f, w)
        rpy = rpy.coerceIn(0f, h)
        rx = rpx / w
        ry = rpy / h

        var hit = -1
        for (i in bots.indices) {
            val g = geo[i]
            if (hypot(g.hx - rpx, g.hy - rpy) <= g.hr * 1.8f + context.dpf(2f)) hit = i
        }
        if (hit >= 0) {
            hold += dt
            if (hold >= 0.35f) {
                headshots++
                respawn(bots[hit])
                hold = 0f
                flash = 0.6f
            }
        } else {
            hold = 0f
        }
        if (flash > 0f) flash -= dt
    }

    private fun figure(c: Canvas, g: Geo, color: Int, sw: Float, joints: Boolean) {
        p.style = Paint.Style.STROKE
        p.color = color
        p.strokeWidth = sw
        p.strokeCap = Paint.Cap.ROUND
        p.pathEffect = null
        val neckY = g.fy - g.bh + g.hr * 2f
        val shY = g.fy - g.bh * 0.82f
        val hipY = g.fy - g.bh * 0.48f
        val handY = g.fy - g.bh * 0.52f
        val l = g.fx - g.bw * 0.5f
        val r = g.fx + g.bw * 0.5f
        c.drawCircle(g.hx, g.hy, g.hr, p)
        c.drawLine(g.fx, neckY, g.fx, hipY, p)
        c.drawLine(l, shY, r, shY, p)
        c.drawLine(l, shY, g.fx - g.bw * 0.58f, handY, p)
        c.drawLine(r, shY, g.fx + g.bw * 0.58f, handY, p)
        c.drawLine(g.fx, hipY, g.fx - g.bw * 0.3f, g.fy, p)
        c.drawLine(g.fx, hipY, g.fx + g.bw * 0.3f, g.fy, p)
        if (joints) {
            p.style = Paint.Style.FILL
            val jr = sw * 0.9f
            c.drawCircle(l, shY, jr, p); c.drawCircle(r, shY, jr, p)
            c.drawCircle(g.fx, hipY, jr, p); c.drawCircle(g.fx, neckY, jr, p)
            c.drawCircle(g.fx - g.bw * 0.58f, handY, jr, p)
            c.drawCircle(g.fx + g.bw * 0.58f, handY, jr, p)
            c.drawCircle(g.fx - g.bw * 0.3f, g.fy, jr, p)
            c.drawCircle(g.fx + g.bw * 0.3f, g.fy, jr, p)
        }
    }

    private fun crosshair(c: Canvas, cx: Float, cy: Float) {
        val s = context.dpf(Prefs.int(K.CROSS_SIZE).toFloat())
        val gap = s * 0.3f
        p.style = Paint.Style.STROKE
        p.color = Prefs.int(K.CROSS_COLOR)
        p.strokeWidth = context.dpf(2f)
        p.strokeCap = Paint.Cap.ROUND
        p.pathEffect = null
        when (Prefs.int(K.CROSS_STYLE)) {
            0 -> {
                c.drawLine(cx - s, cy, cx - gap, cy, p)
                c.drawLine(cx + gap, cy, cx + s, cy, p)
                c.drawLine(cx, cy - s, cx, cy - gap, p)
                c.drawLine(cx, cy + gap, cx, cy + s, p)
            }
            1 -> {
                p.style = Paint.Style.FILL
                c.drawCircle(cx, cy, max(s * 0.25f, context.dpf(2f)), p)
            }
            2 -> {
                c.drawCircle(cx, cy, s * 0.7f, p)
                p.style = Paint.Style.FILL
                c.drawCircle(cx, cy, context.dpf(1.5f), p)
            }
            else -> {
                c.drawLine(cx - s, cy, cx + s, cy, p)
                c.drawLine(cx, cy, cx, cy + s, p)
            }
        }
    }

    override fun onDraw(c: Canvas) {
        super.onDraw(c)
        val w = width.toFloat()
        val h = height.toFloat()
        if (w < 10f || h < 10f) {
            postInvalidateOnAnimation()
            return
        }
        val now = System.nanoTime()
        var dt = if (last == 0L) 0.016f else (now - last) / 1e9f
        last = now
        if (dt > 0.05f) dt = 0.05f
        if (dt < 0.001f) dt = 0.001f
        if (!ready) {
            for (b in bots) respawn(b)
            ready = true
        }
        fps = fps * 0.9f + (1f / dt) * 0.1f
        t += dt
        step(dt, w, h)

        val ctx = context
        val rpx = rx * w
        val rpy = ry * h

        // chão
        p.style = Paint.Style.FILL
        p.pathEffect = null
        p.color = 0xFF111723.toInt()
        c.drawRect(0f, h * 0.5f, w, h, p)
        p.style = Paint.Style.STROKE
        p.strokeWidth = 1f
        p.color = 0x22FFFFFF
        c.drawLine(0f, h * 0.5f, w, h * 0.5f, p)

        val overlay = Prefs.bool(K.CUSTOM_OVERLAY)
        if (overlay) {
            p.color = 0x14FFFFFF
            for (i in 1 until 8) c.drawLine(w * i / 8f, 0f, w * i / 8f, h, p)
            for (i in 1 until 5) c.drawLine(0f, h * i / 5f, w, h * i / 5f, p)
        }

        val espOn = Prefs.bool(K.ESP_ENABLED)
        val esp = Prefs.int(K.ESP_COLOR)
        val th = ctx.dpf(Prefs.int(K.ESP_THICK).toFloat())
        val headViz = Prefs.bool(K.HEAD_VIZ)
        val range = Prefs.int(K.AIM_RANGE)
        tp.textSize = ctx.dpf(9f)
        tp.textAlign = Paint.Align.CENTER

        // bots do mais longe para o mais perto
        val order = bots.indices.sortedByDescending { bots[it].dist }
        for (i in order) {
            val b = bots[i]
            val g = geo[i]
            figure(c, g, 0xFF6B7A99.toInt(), ctx.dpf(2f), false)
            if (!espOn) continue
            val top = g.fy - g.bh
            if (Prefs.bool(K.ESP_SKEL)) figure(c, g, esp, th, true)
            if (Prefs.bool(K.ESP_BOX)) {
                p.style = Paint.Style.STROKE
                p.color = esp
                p.strokeWidth = th
                p.pathEffect = null
                c.drawRect(g.fx - g.bw * 0.7f, top, g.fx + g.bw * 0.7f, g.fy, p)
            }
            if (Prefs.bool(K.ESP_LINE)) {
                p.style = Paint.Style.STROKE
                p.color = esp
                p.strokeWidth = th
                p.pathEffect = null
                c.drawLine(w / 2f, h, g.fx, g.fy, p)
            }
            tp.color = esp
            if (Prefs.bool(K.ESP_NAME)) c.drawText(b.name, g.fx, top - ctx.dpf(4f), tp)
            if (Prefs.bool(K.ESP_DIST)) {
                c.drawText(b.dist.toInt().toString() + "m", g.fx, g.fy + ctx.dpf(11f), tp)
            }
            if (Prefs.bool(K.ESP_HEALTH)) {
                val bx = g.fx - g.bw * 0.7f - ctx.dpf(4f)
                val bw = max(ctx.dpf(3f), th)
                p.style = Paint.Style.FILL
                p.color = 0x99000000.toInt()
                c.drawRect(bx - bw, top, bx, g.fy, p)
                val f = (b.hp / 100f).coerceIn(0f, 1f)
                p.color = android.graphics.Color.rgb((255 * (1f - f)).toInt(), (255 * f).toInt(), 60)
                c.drawRect(bx - bw, g.fy - (g.fy - top) * f, bx, g.fy, p)
            }
        }

        // visualização das cabeças
        if (headViz) {
            for (i in bots.indices) {
                if (bots[i].dist > range) continue
                val g = geo[i]
                p.style = Paint.Style.FILL
                p.pathEffect = null
                p.color = 0xFFFF3B30.toInt()
                c.drawCircle(g.hx, g.hy, max(ctx.dpf(2f), g.hr * 0.5f), p)
            }
            if (lockIdx >= 0) {
                val g = geo[lockIdx]
                p.style = Paint.Style.STROKE
                p.strokeWidth = ctx.dpf(2f)
                p.color = 0xFFFF3B30.toInt()
                c.drawCircle(g.hx, g.hy, g.hr * 2.4f, p)
                p.strokeWidth = ctx.dpf(1f)
                p.pathEffect = DashPathEffect(floatArrayOf(ctx.dpf(4f), ctx.dpf(4f)), 0f)
                c.drawLine(rpx, rpy, g.hx, g.hy, p)
                p.pathEffect = null
                tp.color = 0xFFFF3B30.toInt()
                c.drawText("HEAD", g.hx, g.hy - g.hr * 3f, tp)
            }
        }

        // círculo de FOV (centrado na mira)
        if (Prefs.bool(K.FOV_CIRCLE)) {
            val r = ctx.dpf(Prefs.int(K.FOV_SIZE).toFloat())
            val a = (255f * (100 - Prefs.int(K.FOV_TRANSP)) / 100f).toInt().coerceIn(0, 255)
            val col = Prefs.int(K.FOV_COLOR) and 0x00FFFFFF
            p.style = Paint.Style.FILL
            p.pathEffect = null
            p.color = col or ((a / 4) shl 24)
            c.drawCircle(rpx, rpy, r, p)
            p.style = Paint.Style.STROKE
            p.strokeWidth = ctx.dpf(1.5f)
            p.color = col or (a shl 24)
            c.drawCircle(rpx, rpy, r, p)
        }

        if (Prefs.bool(K.CROSS_ENABLED)) crosshair(c, rpx, rpy)

        // radar
        if (espOn && Prefs.bool(K.ESP_RADAR)) {
            val rr = min(ctx.dpf(38f), min(w, h) * 0.2f)
            val cx = w - rr - ctx.dpf(8f)
            val cy = rr + ctx.dpf(8f)
            p.style = Paint.Style.FILL
            p.color = 0x88000000.toInt()
            c.drawCircle(cx, cy, rr, p)
            p.style = Paint.Style.STROKE
            p.strokeWidth = 1f
            p.color = 0x55FFFFFF
            c.drawCircle(cx, cy, rr, p)
            c.drawLine(cx - rr, cy, cx + rr, cy, p)
            c.drawLine(cx, cy - rr, cx, cy + rr, p)
            p.style = Paint.Style.FILL
            p.color = esp
            for (b in bots) {
                val bearing = (b.x - 0.5f) * PI.toFloat()
                val d = (b.dist / 220f) * rr
                c.drawCircle(cx + sin(bearing) * d, cy - cos(bearing) * d, ctx.dpf(2.5f), p)
            }
        }

        // HUD (Custom Overlay)
        tp.textAlign = Paint.Align.LEFT
        tp.textSize = ctx.dpf(9f)
        if (overlay) {
            tp.color = 0xCCFFFFFF.toInt()
            val lh = ctx.dpf(11f)
            var y = ctx.dpf(13f)
            val x = ctx.dpf(8f)
            c.drawText("FPS " + fps.toInt(), x, y, tp); y += lh
            c.drawText("Headshots: $headshots", x, y, tp); y += lh
            val lt = if (lockIdx >= 0) bots[lockIdx].name + " · " + bots[lockIdx].dist.toInt() + "m" else "—"
            c.drawText("Alvo: $lt", x, y, tp); y += lh
            c.drawText("Range " + range + "m · FOV " + Prefs.int(K.FOV_SIZE), x, y, tp)
        }
        tp.color = 0x66FFFFFF
        c.drawText("arraste para mirar", ctx.dpf(8f), h - ctx.dpf(8f), tp)

        if (flash > 0f) {
            tp.textAlign = Paint.Align.CENTER
            tp.textSize = ctx.dpf(16f)
            tp.color = (0xFFFF3B30.toInt() and 0x00FFFFFF) or ((255 * (flash / 0.6f)).toInt().coerceIn(0, 255) shl 24)
            c.drawText("HEADSHOT", w / 2f, h * 0.18f, tp)
        }

        postInvalidateOnAnimation()
    }
}
