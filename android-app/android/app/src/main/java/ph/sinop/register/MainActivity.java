package ph.sinop.register;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BarsPlugin.class);
        registerPlugin(FingerprintPlugin.class);
        super.onCreate(savedInstanceState);
        // Sinop's dark background until the page says otherwise, so the bars are never Android grey.
        int night = Color.parseColor("#0c1116");
        BarsPlugin.paint(getWindow(), (View) getBridge().getWebView().getParent(), night, night);
    }
}
