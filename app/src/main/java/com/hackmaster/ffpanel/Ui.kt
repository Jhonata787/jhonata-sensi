package com.hackmaster.ffpanel

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.Switch
import android.widget.TextView

fun Context.dp(v: Int): Int = (v * resources.displayMetrics.density + 0.5f).toInt()
fun Context.dpf(v: Float): Float = v * resources.displayMetrics.density

object Pal {
    val APPBG = 0xFF0B0D12.toInt()
    val CARD = 0xFF14171F.toInt()
    val CARD2 = 0xFF1C2029.toInt()
    val TEXT = 0xFFE8EAF0.toInt()
    val SUB = 0xFF8A90A0.toInt()
    val SWATCHES = intArrayOf(
        0xFFFF3B30.toInt(), 0xFFFF9500.toInt(), 0xFFFFD60A.toInt(), 0xFF30D158.toInt(),
        0xFF00E5FF.toInt(), 0xFF0A84FF.toInt(), 0xFFBF5AF2.toInt(), 0xFFFFFFFF.toInt()
    )
}

/** Lista de atualizadores: cada linha registra como ler seu valor atual das prefs. */
class Binder {
    private val list = ArrayList<() -> Unit>()
    fun add(f: () -> Unit) { list.add(f); f() }
    fun refresh() { for (f in ArrayList(list)) f() }
    fun clear() { list.clear() }
}

object Ui {
    private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
    private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

    fun roundBg(color: Int, r: Float, stroke: Int = 0, strokeW: Int = 0): GradientDrawable {
        val g = GradientDrawable()
        g.setColor(color)
        g.cornerRadius = r
        if (strokeW > 0) g.setStroke(strokeW, stroke)
        return g
    }

    fun tv(ctx: Context, text: String, sp: Float = 14f, color: Int = Pal.TEXT, bold: Boolean = false): TextView {
        val t = TextView(ctx)
        t.text = text
        t.textSize = sp
        t.setTextColor(color)
        if (bold) t.setTypeface(t.typeface, Typeface.BOLD)
        return t
    }

    private fun box(ctx: Context): LinearLayout {
        val c = LinearLayout(ctx)
        c.orientation = LinearLayout.VERTICAL
        c.setPadding(ctx.dp(12), ctx.dp(8), ctx.dp(12), ctx.dp(8))
        return c
    }

    fun section(ctx: Context, text: String, accent: Int): View {
        val t = tv(ctx, text.uppercase(), 11f, accent, true)
        t.setPadding(ctx.dp(12), ctx.dp(12), ctx.dp(12), ctx.dp(2))
        return t
    }

    fun info(ctx: Context, text: String): View {
        val t = tv(ctx, text, 12f, Pal.SUB)
        t.setPadding(ctx.dp(12), ctx.dp(4), ctx.dp(12), ctx.dp(4))
        return t
    }

    fun switchRow(
        ctx: Context, b: Binder, label: String, accent: Int,
        get: () -> Boolean, set: (Boolean) -> Unit
    ): View {
        val row = LinearLayout(ctx)
        row.orientation = LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER_VERTICAL
        row.minimumHeight = ctx.dp(44)
        row.setPadding(ctx.dp(12), ctx.dp(4), ctx.dp(12), ctx.dp(4))
        val name = tv(ctx, label)
        row.addView(name, LinearLayout.LayoutParams(0, WRAP, 1f))
        val sw = Switch(ctx)
        if (Build.VERSION.SDK_INT >= 23) {
            val states = arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf())
            sw.thumbTintList = ColorStateList(states, intArrayOf(accent, Pal.SUB))
            sw.trackTintList = ColorStateList(
                states, intArrayOf((accent and 0x00FFFFFF) or 0x66000000, 0x33FFFFFF)
            )
        }
        var busy = false
        sw.setOnCheckedChangeListener { _, v -> if (!busy) set(v) }
        row.addView(sw, LinearLayout.LayoutParams(WRAP, WRAP))
        row.setOnClickListener { sw.toggle() }
        b.add {
            val v = get()
            if (sw.isChecked != v) {
                busy = true
                sw.isChecked = v
                busy = false
            }
        }
        return row
    }

    fun sliderRow(
        ctx: Context, b: Binder, label: String, accent: Int, min: Int, max: Int, unit: String,
        get: () -> Int, set: (Int) -> Unit
    ): View {
        val col = box(ctx)
        val top = LinearLayout(ctx)
        top.orientation = LinearLayout.HORIZONTAL
        top.addView(tv(ctx, label), LinearLayout.LayoutParams(0, WRAP, 1f))
        val value = tv(ctx, "", 13f, accent, true)
        top.addView(value, LinearLayout.LayoutParams(WRAP, WRAP))
        col.addView(top, MATCH, WRAP)
        val sb = SeekBar(ctx)
        sb.max = max - min
        sb.progressTintList = ColorStateList.valueOf(accent)
        sb.thumbTintList = ColorStateList.valueOf(accent)
        sb.progressBackgroundTintList = ColorStateList.valueOf(0x33FFFFFF)
        sb.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(s: SeekBar?, p: Int, fromUser: Boolean) {
                value.text = (p + min).toString() + unit
                if (fromUser) set(p + min)
            }
            override fun onStartTrackingTouch(s: SeekBar?) {
                s?.parent?.requestDisallowInterceptTouchEvent(true)
            }
            override fun onStopTrackingTouch(s: SeekBar?) {}
        })
        col.addView(sb, MATCH, WRAP)
        b.add {
            val v = get().coerceIn(min, max)
            if (sb.progress != v - min) sb.progress = v - min
            value.text = v.toString() + unit
        }
        return col
    }

    fun colorRow(
        ctx: Context, b: Binder, label: String, get: () -> Int, set: (Int) -> Unit
    ): View {
        val col = box(ctx)
        col.addView(tv(ctx, label), MATCH, WRAP)
        val row = LinearLayout(ctx)
        row.orientation = LinearLayout.HORIZONTAL
        val dots = ArrayList<View>()
        for (c in Pal.SWATCHES) {
            val d = View(ctx)
            val lp = LinearLayout.LayoutParams(0, ctx.dp(28), 1f)
            lp.setMargins(ctx.dp(3), ctx.dp(8), ctx.dp(3), 0)
            d.setOnClickListener { set(c) }
            row.addView(d, lp)
            dots.add(d)
        }
        col.addView(row, MATCH, WRAP)
        b.add {
            val cur = get()
            for (i in Pal.SWATCHES.indices) {
                val c = Pal.SWATCHES[i]
                val sel = c == cur
                dots[i].background = roundBg(
                    c, ctx.dpf(8f), if (sel) Color.WHITE else 0, if (sel) ctx.dp(2) else 0
                )
            }
        }
        return col
    }

    fun choiceRow(
        ctx: Context, b: Binder, label: String, accent: Int, options: List<String>,
        get: () -> Int, set: (Int) -> Unit
    ): View {
        val col = box(ctx)
        col.addView(tv(ctx, label), MATCH, WRAP)
        val row = LinearLayout(ctx)
        row.orientation = LinearLayout.HORIZONTAL
        val items = ArrayList<TextView>()
        for (i in options.indices) {
            val t = tv(ctx, options[i], 12f)
            t.gravity = Gravity.CENTER
            t.setPadding(0, ctx.dp(9), 0, ctx.dp(9))
            t.setOnClickListener { set(i) }
            val lp = LinearLayout.LayoutParams(0, WRAP, 1f)
            lp.setMargins(ctx.dp(2), ctx.dp(6), ctx.dp(2), 0)
            row.addView(t, lp)
            items.add(t)
        }
        col.addView(row, MATCH, WRAP)
        b.add {
            val cur = get()
            for (i in items.indices) {
                val sel = i == cur
                items[i].background = roundBg(if (sel) accent else Pal.CARD2, ctx.dpf(8f))
                items[i].setTextColor(if (sel) Color.BLACK else Pal.TEXT)
            }
        }
        return col
    }

    fun button(ctx: Context, text: String, accent: Int, filled: Boolean, onClick: () -> Unit): View {
        val t = tv(ctx, text, 14f, if (filled) Color.BLACK else Pal.TEXT, true)
        t.gravity = Gravity.CENTER
        t.setPadding(0, ctx.dp(12), 0, ctx.dp(12))
        t.background = if (filled) roundBg(accent, ctx.dpf(10f)) else roundBg(Pal.CARD2, ctx.dpf(10f))
        t.setOnClickListener { onClick() }
        val f = LinearLayout(ctx)
        f.setPadding(ctx.dp(12), ctx.dp(4), ctx.dp(12), ctx.dp(4))
        f.addView(t, MATCH, WRAP)
        return f
    }
}
