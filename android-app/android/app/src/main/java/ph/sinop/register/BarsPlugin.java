package ph.sinop.register;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Paints the areas behind the phone's status and navigation bars to match the page. */
@CapacitorPlugin(name = "SinopBars")
public class BarsPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        final int top;
        final int bottom;
        try {
            top = Color.parseColor(call.getString("top", ""));
            bottom = Color.parseColor(call.getString("bottom", ""));
        } catch (IllegalArgumentException e) {
            call.reject("Colours must look like #0c1116");
            return;
        }
        getActivity().runOnUiThread(() -> {
            paint(getActivity().getWindow(), (View) getBridge().getWebView().getParent(), top, bottom);
            call.resolve();
        });
    }

    @SuppressWarnings("deprecation") // the two colour setters only matter before Android 15
    static void paint(Window window, View behindWebView, int top, int bottom) {
        window.setBackgroundDrawable(new Halves(top, bottom));
        behindWebView.setBackground(new Halves(top, bottom));
        window.setStatusBarColor(top);
        window.setNavigationBarColor(bottom);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setAppearanceLightStatusBars(isLight(top));
        bars.setAppearanceLightNavigationBars(isLight(bottom));
    }

    private static boolean isLight(int c) {
        return 0.299 * Color.red(c) + 0.587 * Color.green(c) + 0.114 * Color.blue(c) > 150;
    }

    /** Top half one colour, bottom half another; the web page covers everything in between. */
    private static final class Halves extends Drawable {
        private final Paint top = new Paint();
        private final Paint bottom = new Paint();

        Halves(int topColor, int bottomColor) {
            top.setColor(topColor);
            bottom.setColor(bottomColor);
        }

        @Override
        public void draw(Canvas canvas) {
            int middle = getBounds().centerY();
            canvas.drawRect(getBounds().left, getBounds().top, getBounds().right, middle, top);
            canvas.drawRect(getBounds().left, middle, getBounds().right, getBounds().bottom, bottom);
        }

        @Override
        public void setAlpha(int alpha) {}

        @Override
        public void setColorFilter(ColorFilter filter) {}

        @Override
        public int getOpacity() {
            return PixelFormat.OPAQUE;
        }
    }
}
