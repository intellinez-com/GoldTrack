import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { App } from '@capacitor/app';

/**
 * Initialize Capacitor plugins and mobile-specific behavior.
 * This should be called once when the app starts.
 */
export const initCapacitor = async () => {
    const platform = Capacitor.getPlatform();

    // Add platform class to body for CSS targeting
    document.body.classList.add(`platform-${platform}`);

    if (Capacitor.isNativePlatform()) {
        // --- Status Bar ---
        try {
            await StatusBar.setStyle({ style: Style.Dark });
            await StatusBar.setBackgroundColor({ color: '#0b1222' });
        } catch (e) {
            console.warn('StatusBar plugin not available:', e);
        }

        // --- Keyboard ---
        try {
            Keyboard.addListener('keyboardWillShow', (info) => {
                document.body.style.setProperty('--keyboard-height', `${info.keyboardHeight}px`);
                document.body.classList.add('keyboard-open');
            });

            Keyboard.addListener('keyboardWillHide', () => {
                document.body.style.setProperty('--keyboard-height', '0px');
                document.body.classList.remove('keyboard-open');
            });
        } catch (e) {
            console.warn('Keyboard plugin not available:', e);
        }

        // --- Back Button (Android) ---
        try {
            App.addListener('backButton', ({ canGoBack }) => {
                if (canGoBack) {
                    window.history.back();
                } else {
                    App.exitApp();
                }
            });
        } catch (e) {
            console.warn('App plugin not available:', e);
        }
    }
};

/**
 * Check if running on a native mobile platform.
 */
export const isNative = () => Capacitor.isNativePlatform();

/**
 * Get the current platform: 'web', 'android', or 'ios'.
 */
export const getPlatform = () => Capacitor.getPlatform();
