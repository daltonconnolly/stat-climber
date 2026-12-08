package app.statclimber;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.content.ContextCompat;
import androidx.core.util.Consumer;
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter;
import androidx.window.layout.DisplayFeature;
import androidx.window.layout.FoldingFeature;
import androidx.window.layout.WindowInfoTracker;
import androidx.window.layout.WindowLayoutInfo;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private WindowInfoTrackerCallbackAdapter windowInfo;

    // Tells the web app where the hinge is when a Galaxy Flip is half-folded (Flex mode),
    // so it can put stats on the top half and the checklist on the bottom half.
    private final Consumer<WindowLayoutInfo> foldListener = info -> {
        Integer hingeY = null;
        for (DisplayFeature f : info.getDisplayFeatures()) {
            if (f instanceof FoldingFeature) {
                FoldingFeature fold = (FoldingFeature) f;
                if (fold.getState() == FoldingFeature.State.HALF_OPENED
                        && fold.getOrientation() == FoldingFeature.Orientation.HORIZONTAL) {
                    float density = getResources().getDisplayMetrics().density;
                    hingeY = Math.round(fold.getBounds().centerY() / density);
                }
            }
        }
        if (bridge == null || bridge.getWebView() == null) return;
        String js = "window.__fold && window.__fold(" + (hingeY == null ? "null" : hingeY) + ")";
        bridge.getWebView().post(() -> bridge.getWebView().evaluateJavascript(js, null));
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        windowInfo = new WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(this));
    }

    @Override
    public void onStart() {
        super.onStart();
        windowInfo.addWindowLayoutInfoListener(this, ContextCompat.getMainExecutor(this), foldListener);
    }

    @Override
    public void onStop() {
        super.onStop();
        windowInfo.removeWindowLayoutInfoListener(foldListener);
    }
}
