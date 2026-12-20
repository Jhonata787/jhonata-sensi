package com.hackmaster.ffpanel

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast

object Launcher {
    val PKGS = arrayOf("com.dts.freefireth", "com.dts.freefiremax")

    fun isGame(pkg: String): Boolean = PKGS.contains(pkg)

    fun openFreeFire(ctx: Context) {
        val pm = ctx.packageManager
        for (p in PKGS) {
            val i = pm.getLaunchIntentForPackage(p) ?: continue
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            try {
                ctx.startActivity(i)
                return
            } catch (_: Exception) {
            }
        }
        Toast.makeText(ctx, "Free Fire não encontrado neste aparelho", Toast.LENGTH_SHORT).show()
        try {
            val m = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + PKGS[0]))
            m.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            ctx.startActivity(m)
        } catch (_: Exception) {
        }
    }
}
