package dev.valepaz.game;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.TextView;

/** Lightweight landscape overlay. Independent pointer IDs keep looking and walking simultaneous. */
public final class ObserverHud extends FrameLayout {
    public interface Input {
        void move(float strafe, float forward);
        /** Finger deltas in dp, positive right and down. */
        void look(float dx, float dy);
        void spot();
        void sound();
        void climate(int mode);
        void interact();
        String interactionLabel();
    }

    private static final int NONE = -1;
    private static final int IVORY = 0xfff2ead6;
    private final Input input;
    private final float density;
    private final TextView spotButton,climateButton,actionButton;
    private final Runnable updateAction=new Runnable(){
        @Override public void run(){refreshAction();postDelayed(this,120);}
    };
    private int climateMode;
    private final IconButton soundButton;
    private final IconButton hideButton;
    private final GesturePad gesturePad;
    private boolean hidden, muted;

    public ObserverHud(Context context, Input input) {
        super(context);
        this.input = input;
        density = getResources().getDisplayMetrics().density;
        setClipChildren(false);
        setClipToPadding(false);

        gesturePad = new GesturePad(context);
        addView(gesturePad, new FrameLayout.LayoutParams(-1, -1));

        spotButton = new TextView(context) {
            @Override public CharSequence getAccessibilityClassName() { return "android.widget.Button"; }
        };
        spotButton.setFocusable(true);
        spotButton.setText("Mirante   ›");
        spotButton.setContentDescription("Próximo mirante");
        spotButton.setGravity(Gravity.CENTER);
        spotButton.setTextColor(IVORY);
        spotButton.setTextSize(13);
        spotButton.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        spotButton.setBackground(buttonBackground());
        addView(spotButton, topRight(94, 116));
        spotButton.setOnClickListener(v -> input.spot());

        climateButton=new TextView(context);
        climateButton.setText("Clima: auto");climateButton.setTextColor(IVORY);climateButton.setTextSize(12);climateButton.setGravity(Gravity.CENTER);climateButton.setBackground(buttonBackground());climateButton.setFocusable(true);
        addView(climateButton,topRight(100,218));
        climateButton.setOnClickListener(v->{climateMode=(climateMode+1)%5;climateButton.setText(new String[]{"Clima: auto","Meio-dia","Entardecer","Noite","Chuva"}[climateMode]);input.climate(climateMode);});
        soundButton = new IconButton(context, true);
        soundButton.setBackground(buttonBackground());
        soundButton.setContentDescription("Silenciar o ambiente");
        addView(soundButton, topRight(44, 64));
        soundButton.setOnClickListener(v -> {
            muted = !muted;
            soundButton.setContentDescription(muted ? "Ativar o som ambiente" : "Silenciar o ambiente");
            soundButton.invalidate();
            input.sound();
        });

        hideButton = new IconButton(context, false);
        hideButton.setBackground(buttonBackground());
        hideButton.setContentDescription("Ocultar os controles");
        addView(hideButton, topRight(44, 12));
        hideButton.setOnClickListener(v -> toggleOverlay());
        actionButton=new TextView(context){
            @Override public CharSequence getAccessibilityClassName(){return "android.widget.Button";}
        };
        actionButton.setGravity(Gravity.CENTER);actionButton.setTextColor(IVORY);actionButton.setTextSize(14);
        actionButton.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        actionButton.setBackground(buttonBackground());actionButton.setFocusable(true);
        FrameLayout.LayoutParams action=new FrameLayout.LayoutParams(dp(144),dp(44),Gravity.BOTTOM|Gravity.RIGHT);
        action.rightMargin=dp(16);action.bottomMargin=dp(24);
        addView(actionButton,action);actionButton.setVisibility(INVISIBLE);
        actionButton.setOnClickListener(v->input.interact());
        setMotionEventSplittingEnabled(true);
    }

    private void refreshAction(){
        String label=input.interactionLabel();
        boolean show=!label.isEmpty()&&(!hidden||"Levantar".equals(label));
        actionButton.setVisibility(show?VISIBLE:INVISIBLE);
        if(show&&!label.contentEquals(actionButton.getText())){
            actionButton.setText(label);actionButton.setContentDescription(label);
        }
    }
    @Override protected void onAttachedToWindow(){
        super.onAttachedToWindow();removeCallbacks(updateAction);post(updateAction);
    }
    private void toggleOverlay() {
        hidden = !hidden;
        refreshAction();
        spotButton.setVisibility(hidden ? INVISIBLE : VISIBLE);
        climateButton.setVisibility(hidden ? INVISIBLE : VISIBLE);
        soundButton.setVisibility(hidden ? INVISIBLE : VISIBLE);
        hideButton.getBackground().setAlpha(hidden ? 116 : 255);
        hideButton.setContentDescription(hidden ? "Mostrar os controles" : "Ocultar os controles");
        hideButton.invalidate();
        gesturePad.invalidate();
    }

    public void resetInput() { gesturePad.reset(); }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) resetInput();
    }

    @Override protected void onDetachedFromWindow() {
        removeCallbacks(updateAction);
        resetInput();
        super.onDetachedFromWindow();
    }

    private int dp(float value) { return Math.round(density * value); }

    private FrameLayout.LayoutParams topRight(int width, int right) {
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(width), dp(44), Gravity.TOP | Gravity.RIGHT);
        p.rightMargin = dp(right);
        p.topMargin = dp(12);
        return p;
    }

    private RippleDrawable buttonBackground() {
        GradientDrawable panel = new GradientDrawable();
        panel.setColor(0x8e192725);
        panel.setCornerRadius(dp(14));
        panel.setStroke(dp(1), 0x58f2ead6);
        GradientDrawable mask = new GradientDrawable();
        mask.setColor(Color.WHITE);
        mask.setCornerRadius(dp(14));
        return new RippleDrawable(ColorStateList.valueOf(0x3ff2ead6), panel, mask);
    }

    private final class IconButton extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path path = new Path();
        private final RectF arc = new RectF();
        private final boolean sound;

        IconButton(Context context, boolean sound) {
            super(context);
            this.sound = sound;
            setFocusable(true);
            setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_YES);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setStrokeJoin(Paint.Join.ROUND);
        }

        @Override public CharSequence getAccessibilityClassName() { return "android.widget.Button"; }

        @Override protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            canvas.save();
            canvas.translate(getWidth() * .5f, getHeight() * .5f);
            canvas.scale(density, density);
            paint.setColor(IVORY);
            paint.setAlpha(hidden ? 150 : 255);
            paint.setStrokeWidth(1.45f);
            paint.setStyle(Paint.Style.STROKE);
            if (sound) {
                path.reset();
                path.moveTo(-9, -3);
                path.lineTo(-5.5f, -3);
                path.lineTo(-1, -7);
                path.lineTo(-1, 7);
                path.lineTo(-5.5f, 3);
                path.lineTo(-9, 3);
                path.close();
                canvas.drawPath(path, paint);
                if (muted) {
                    canvas.drawLine(3, -3, 9, 3, paint);
                    canvas.drawLine(3, 3, 9, -3, paint);
                } else {
                    arc.set(-6, -5, 6, 5);
                    canvas.drawArc(arc, -52, 104, false, paint);
                    arc.set(-7, -8, 10, 8);
                    canvas.drawArc(arc, -48, 96, false, paint);
                }
            } else {
                canvas.drawRoundRect(-9, -6.5f, 9, 6.5f, 2, 2, paint);
                if (hidden) {
                    canvas.drawLine(-5, 2.5f, 5, 2.5f, paint);
                    canvas.drawLine(-5, -2.5f, 5, -2.5f, paint);
                } else {
                    canvas.drawLine(-4, 0, 4, 0, paint);
                }
            }
            canvas.restore();
        }
    }

    private final class GesturePad extends View {
        private static final float CURVE = .13f;
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final float radius = dp(34);
        private int moveId = NONE, lookId = NONE;
        private float baseX, baseY, knobX, knobY;
        private float lastX, lastY;

        GesturePad(Context context) { super(context); }

        @Override protected void onDraw(Canvas canvas) {
            if (hidden) return;
            boolean active = moveId != NONE;
            float x = active ? baseX : dp(62);
            float y = active ? baseY : getHeight() - dp(57);
            paint.setStyle(Paint.Style.FILL);
            paint.setColor(active ? 0x3113211e : 0x1c13211e);
            canvas.drawCircle(x, y, radius, paint);
            paint.setColor(active ? 0x85f2ead6 : 0x52f2ead6);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeWidth(dp(1));
            canvas.drawCircle(x, y, radius, paint);
            paint.setStyle(Paint.Style.FILL);
            paint.setColor(active ? 0xb2f2ead6 : 0x68f2ead6);
            canvas.drawCircle(active ? knobX : x, active ? knobY : y, dp(active ? 8 : 5), paint);
        }

        @Override public boolean onTouchEvent(MotionEvent event) {
            int index = event.getActionIndex();
            switch (event.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    reset();
                    // fall through
                case MotionEvent.ACTION_POINTER_DOWN: {
                    int id = event.getPointerId(index);
                    float x = event.getX(index), y = event.getY(index);
                    // The movement zone is anchored to the lower-left, not a tiny thumb target.
                    if (x < getWidth() * .40f && y >= getHeight() * .48f && moveId == NONE) {
                        moveId = id;
                        baseX = knobX = x;
                        baseY = knobY = y;
                        invalidate();
                    } else if (lookId == NONE) {
                        lookId = id;
                        lastX = x;
                        lastY = y;
                    }
                    break;
                }
                case MotionEvent.ACTION_MOVE: {
                    int movement = event.findPointerIndex(moveId);
                    if (moveId != NONE && movement >= 0) {
                        float x = event.getX(movement) - baseX;
                        float y = event.getY(movement) - baseY;
                        float length = (float) Math.hypot(x, y);
                        float travel = Math.min(radius, length);
                        if (length > 0) {
                            knobX = baseX + x * travel / length;
                            knobY = baseY + y * travel / length;
                        } else {
                            knobX = baseX;
                            knobY = baseY;
                        }
                        float level = Math.max(0, (travel / radius - CURVE) / (1 - CURVE));
                        input.move(length > 0 ? x * level / length : 0, length > 0 ? -y * level / length : 0);
                        if (!hidden) invalidate();
                    }
                    int look = event.findPointerIndex(lookId);
                    if (lookId != NONE && look >= 0) {
                        float x = event.getX(look), y = event.getY(look);
                        if (x != lastX || y != lastY) input.look((x - lastX) / density, (y - lastY) / density);
                        lastX = x;
                        lastY = y;
                    }
                    break;
                }
                case MotionEvent.ACTION_POINTER_UP:
                case MotionEvent.ACTION_UP: {
                    int id = event.getPointerId(index);
                    if (id == moveId) stopMovement();
                    if (id == lookId) lookId = NONE;
                    if (event.getActionMasked() == MotionEvent.ACTION_UP) reset();
                    break;
                }
                case MotionEvent.ACTION_CANCEL:
                    reset();
                    break;
            }
            return true;
        }

        private void stopMovement() {
            if (moveId == NONE) return;
            moveId = NONE;
            input.move(0, 0);
            invalidate();
        }

        void reset() {
            stopMovement();
            lookId = NONE;
        }
    }
}
