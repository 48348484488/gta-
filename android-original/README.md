# Vice Pixel original — Android compatibility build

This is the complete existing TypeScript/React game packaged offline with Android WebView. Original gameplay and graphics are retained, with a mobile joystick and action buttons. It is NOT the native C++ port. The latter remains on android-native. No art replacement, no network permission, separate package ID so both can be installed.

Controls: joystick = WASD, Correr = Shift, Atacar = Space (handbrake in vehicle), Carro = F, Usar = E, Recarga = R. Touch canvas to aim/fire. Existing HUD selects weapons. Back = pause/resume.

Build: bun install --frozen-lockfile; bun run build; copy dist into android-original/app/src/main/assets/game; gradle -p android-original :app:assembleDebug. See workflow.

Native migration should port original gameplay incrementally with behavioral parity tests before replacing rendering. Maintain original Rico and city assets until parity is achieved.
